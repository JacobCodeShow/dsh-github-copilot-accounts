// Pure synthesis of pi-ai Model objects from live Copilot GET /models metadata.
// Zero network, zero credential access, zero SDK installation mutation.
// Only models speaking an already-installed native Copilot wire protocol are synthesized;
// unknown endpoints or malformed entries are skipped safely.

export const NATIVE_COPILOT_PROVIDER = "github-copilot";
const DEFAULT_BASE_URL = "https://api.individual.githubcopilot.com";
const DEFAULT_MAX_TOKENS = 128000;
const ALLOWED_EFFORTS = Object.freeze(["minimal", "low", "medium", "high", "xhigh", "max"]);
const ZERO_COST = Object.freeze({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
const DEFAULT_HEADERS = Object.freeze({
  "User-Agent": "GitHubCopilotChat/0.35.0",
  "Editor-Version": "vscode/1.107.0",
  "Editor-Plugin-Version": "copilot-chat/0.35.0",
  "Copilot-Integration-Id": "vscode-chat",
});
const DEFAULT_INPUT_LIMITS = Object.freeze({
  images: Object.freeze({
    resize: Object.freeze({ maxWidth: 2000, maxHeight: 2000, maxBytes: 4718592, jpegQuality: 80 }),
  }),
});

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInt = (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const clone = (value) => structuredClone(value);

/** Map Copilot `/models` `supported_endpoints` to a native pi-ai Copilot wire protocol. */
export function inferCopilotApi(supportedEndpoints) {
  if (!Array.isArray(supportedEndpoints)) return undefined;
  const endpoints = supportedEndpoints.filter((entry) => typeof entry === "string");
  if (endpoints.includes("/v1/messages") || endpoints.includes("/messages")) return "anthropic-messages";
  if (endpoints.includes("/responses")) return "openai-responses";
  if (endpoints.includes("/chat/completions")) return "openai-completions";
  return undefined;
}

/**
 * Project a compact, JSON-serializable metadata descriptor from one raw Copilot
 * `/models` item. Only non-sensitive capability/limit fields are kept so the
 * grant payload stays small and contains zero secrets or billing metadata.
 */
export function projectLiveModelMetadata(rawItem) {
  if (!isObject(rawItem) || typeof rawItem.id !== "string" || rawItem.id === "") return undefined;
  const capabilities = isObject(rawItem.capabilities) ? rawItem.capabilities : {};
  const type = capabilities.type;
  if (type !== undefined && type !== "chat") return undefined;
  const api = inferCopilotApi(rawItem.supported_endpoints);
  if (api === undefined) return undefined;
  const limits = isObject(capabilities.limits) ? capabilities.limits : {};
  const contextWindow = limits.max_context_window_tokens;
  if (!positiveInt(contextWindow)) return undefined;
  const maxOutput = limits.max_output_tokens;
  const maxTokens = positiveInt(maxOutput) ? maxOutput : DEFAULT_MAX_TOKENS;
  const supports = isObject(capabilities.supports) ? capabilities.supports : {};
  const input = ["text"];
  if (supports.vision === true) input.push("image");
  const reasoningEfforts = Array.isArray(supports.reasoning_effort)
    ? [...new Set(supports.reasoning_effort.filter((level) => typeof level === "string" && (level === "none" || ALLOWED_EFFORTS.includes(level))))]
    : undefined;
  const name = typeof rawItem.name === "string" && rawItem.name.trim() !== "" ? rawItem.name.trim() : rawItem.id;
  return {
    id: rawItem.id,
    name,
    api,
    contextWindow,
    maxTokens,
    input,
    ...(reasoningEfforts && reasoningEfforts.length > 0 ? { reasoningEfforts } : {}),
  };
}

/** Validate a stored compact live-model metadata descriptor. */
export function isValidLiveModelDescriptor(entry) {
  if (!isObject(entry) || typeof entry.id !== "string" || entry.id === "") return false;
  if (typeof entry.name !== "string" || entry.name === "") return false;
  if (!["anthropic-messages", "openai-completions", "openai-responses"].includes(entry.api)) return false;
  if (!positiveInt(entry.contextWindow) || !positiveInt(entry.maxTokens)) return false;
  if (!Array.isArray(entry.input) || entry.input.length === 0
    || entry.input.some((mod) => mod !== "text" && mod !== "image")) return false;
  if (entry.reasoningEfforts !== undefined && (!Array.isArray(entry.reasoningEfforts)
    || entry.reasoningEfforts.some((level) => typeof level !== "string" || (level !== "none" && !ALLOWED_EFFORTS.includes(level))))) {
    return false;
  }
  return true;
}

function buildThinkingLevelMap(efforts) {
  if (!Array.isArray(efforts) || efforts.length === 0) return { reasoning: false };
  const supported = new Set(efforts);
  const hasThinking = ALLOWED_EFFORTS.some((level) => supported.has(level));
  if (!hasThinking) return { reasoning: false };
  const thinkingLevelMap = {
    off: supported.has("none") ? "none" : null,
    minimal: supported.has("minimal") ? "minimal" : null,
    low: supported.has("low") ? "low" : null,
    medium: supported.has("medium") ? "medium" : null,
    high: supported.has("high") ? "high" : null,
    xhigh: supported.has("xhigh") ? "xhigh" : null,
    max: supported.has("max") ? "max" : null,
  };
  return { reasoning: true, thinkingLevelMap };
}

function templateForApi(nativeCatalog, api) {
  if (!Array.isArray(nativeCatalog)) return undefined;
  return nativeCatalog.find((entry) => isObject(entry) && entry.api === api);
}

/**
 * Synthesize a pi-ai Model object for one SDK-unknown live Copilot model.
 * Requires `api` to be supplied by the installed `nativeCatalog` so unknown
 * wire protocols fail closed rather than dispatching to a missing transport.
 */
export function synthesizeCopilotModel(descriptor, nativeCatalog) {
  if (!isValidLiveModelDescriptor(descriptor)) return undefined;
  const exemplar = templateForApi(nativeCatalog, descriptor.api);
  // Protocol gate: only synthesize models whose wire protocol already exists
  // on the installed native Copilot provider.
  if (exemplar === undefined) return undefined;
  const headers = isObject(exemplar.headers) ? clone(exemplar.headers) : clone(DEFAULT_HEADERS);
  const baseUrl = typeof exemplar.baseUrl === "string" && exemplar.baseUrl !== "" ? exemplar.baseUrl : DEFAULT_BASE_URL;
  const inputLimits = isObject(exemplar.inputLimits) ? clone(exemplar.inputLimits) : clone(DEFAULT_INPUT_LIMITS);
  const reasoning = buildThinkingLevelMap(descriptor.reasoningEfforts);
  const model = {
    id: descriptor.id,
    name: descriptor.name,
    api: descriptor.api,
    provider: NATIVE_COPILOT_PROVIDER,
    baseUrl,
    input: [...descriptor.input],
    cost: clone(ZERO_COST),
    contextWindow: descriptor.contextWindow,
    maxTokens: descriptor.maxTokens,
    headers,
    inputLimits,
    ...reasoning,
  };
  if (typeof exemplar.type === "string") model.type = exemplar.type;
  if (descriptor.api === "openai-completions") {
    model.compat = { supportsStore: false, ...(reasoning.reasoning ? { supportsReasoningEffort: true } : {}) };
  }
  return model;
}

/**
 * Apply live account `contextWindow` values to already-known catalog models
 * whose `contextWindow` was not explicitly overridden by user settings.
 * Protocol, name, headers, maxTokens, reasoning, and all other SDK/compiled
 * fields stay untouched. Missing or invalid live descriptors leave the entry
 * unchanged.
 */
export function applyLiveContextWindows(models, descriptors, pinnedIds) {
  if (!Array.isArray(models) || models.length === 0) return Array.isArray(models) ? models : [];
  if (!Array.isArray(descriptors) || descriptors.length === 0) return models;
  const liveContextById = new Map();
  for (const descriptor of descriptors) {
    if (!isValidLiveModelDescriptor(descriptor)) continue;
    if (!liveContextById.has(descriptor.id)) liveContextById.set(descriptor.id, descriptor.contextWindow);
  }
  if (liveContextById.size === 0) return models;
  let changed = false;
  const updated = models.map((model) => {
    if (!isObject(model) || typeof model.id !== "string") return model;
    if (pinnedIds?.has(model.id)) return model;
    const liveContextWindow = liveContextById.get(model.id);
    if (liveContextWindow === undefined || liveContextWindow === model.contextWindow) return model;
    changed = true;
    return { ...model, contextWindow: liveContextWindow };
  });
  return changed ? updated : models;
}

/**
 * Merge native SDK catalog with synthesized account-scoped live models.
 * Native SDK entries ALWAYS win for any id already present in `nativeCatalog`.
 * Only models also present in `allowedIds` (when provided) are synthesized.
 */
export function mergeLiveSynthesizedModels(nativeCatalog, descriptors, allowedIds) {
  const base = Array.isArray(nativeCatalog) ? nativeCatalog : [];
  if (!Array.isArray(descriptors) || descriptors.length === 0) return base;
  const existing = new Set(base.map((entry) => entry?.id).filter((id) => typeof id === "string"));
  const added = [];
  for (const descriptor of descriptors) {
    if (!isObject(descriptor) || typeof descriptor.id !== "string") continue;
    if (existing.has(descriptor.id)) continue;
    if (allowedIds !== undefined && !allowedIds.has(descriptor.id)) continue;
    const synthesized = synthesizeCopilotModel(descriptor, base);
    if (synthesized === undefined) continue;
    existing.add(synthesized.id);
    added.push(synthesized);
  }
  return added.length === 0 ? base : [...base, ...added];
}
