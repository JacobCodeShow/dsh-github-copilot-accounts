// Pure, configurable model-picker sorting for Copilot account routes.
// Uses official GitHub Copilot GET /models metadata (`model_picker_category`,
// `model_picker_price_category`, `billing.token_prices`, `preview`) plus
// generic family / product-line / numeric-version parsing — zero hardcoded codenames.

export const MODEL_SORT_MODES = Object.freeze(["latest-first", "family", "category", "config"]);
export const DEFAULT_MODEL_SORT = "config";

const CATEGORY_RANK = Object.freeze({
  powerful: 0,
  versatile: 1,
  lightweight: 2,
});

const PRICE_RANK = Object.freeze({
  very_high: 0,
  high: 1,
  medium: 2,
  low: 3,
});

const FAMILY_RANK = Object.freeze({
  claude: 0,
  gpt: 1,
  gemini: 2,
  mai: 3,
  grok: 4,
  kimi: 5,
});

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const finiteNonNegative = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

export function normalizeModelSort(value, fallback = DEFAULT_MODEL_SORT) {
  return typeof value === "string" && MODEL_SORT_MODES.includes(value) ? value : fallback;
}

export function normalizePinnedModels(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && id.trim() !== "").map((id) => id.trim()))];
}

/**
 * Project non-sensitive picker classification & relative price fields from a raw
 * Copilot `/models` item. Returns undefined when none of the fields are present.
 */
export function projectModelPickerMeta(rawItem) {
  if (!isObject(rawItem) || typeof rawItem.id !== "string" || rawItem.id === "") return undefined;
  const meta = {};
  if (typeof rawItem.model_picker_category === "string" && Object.hasOwn(CATEGORY_RANK, rawItem.model_picker_category)) {
    meta.category = rawItem.model_picker_category;
  }
  if (typeof rawItem.model_picker_price_category === "string" && Object.hasOwn(PRICE_RANK, rawItem.model_picker_price_category)) {
    meta.priceCategory = rawItem.model_picker_price_category;
  }
  const inputPrice = rawItem.billing?.token_prices?.default?.input_price;
  if (finiteNonNegative(inputPrice)) {
    meta.inputPrice = inputPrice;
  }
  if (typeof rawItem.preview === "boolean") {
    meta.preview = rawItem.preview;
  }
  return Object.keys(meta).length > 0 ? meta : undefined;
}

/** Validate a stored `{ [modelId]: { category?, priceCategory?, inputPrice?, preview? } }` map. */
export function isValidModelPickerMetaMap(value) {
  if (!isObject(value)) return false;
  for (const [id, entry] of Object.entries(value)) {
    if (typeof id !== "string" || id === "" || !isObject(entry)) return false;
    if (entry.category !== undefined && (typeof entry.category !== "string" || !Object.hasOwn(CATEGORY_RANK, entry.category))) return false;
    if (entry.priceCategory !== undefined && (typeof entry.priceCategory !== "string" || !Object.hasOwn(PRICE_RANK, entry.priceCategory))) return false;
    if (entry.inputPrice !== undefined && !finiteNonNegative(entry.inputPrice)) return false;
    if (entry.preview !== undefined && typeof entry.preview !== "boolean") return false;
  }
  return true;
}

/**
 * Parse a model ID into a normalized family, product-line series key, and
 * numeric version vector:
 * - `gpt-6.3-astra`   -> `{ family: "gpt", series: "astra", version: [6, 3] }`
 * - `gpt-6-astra`     -> `{ family: "gpt", series: "astra", version: [6] }`
 * - `mai-code-2`      -> `{ family: "mai", series: "code", version: [2] }`
 * - `mai-code-2-flash`-> `{ family: "mai", series: "code-flash", version: [2] }`
 * - `claude-opus-5.5` -> `{ family: "claude", series: "opus", version: [5, 5] }`
 * - `gemini-4-neon`   -> `{ family: "gemini", series: "neon", version: [4] }`
 * - `grok-4.7`        -> `{ family: "grok", series: "", version: [4, 7] }`
 */
export function parseModelId(id) {
  const lower = String(id ?? "").toLowerCase();
  let family;
  let rest = lower;
  if (lower.startsWith("claude-")) { family = "claude"; rest = lower.slice(7); }
  else if (lower === "claude") { family = "claude"; rest = ""; }
  else if (lower.startsWith("gpt-")) { family = "gpt"; rest = lower.slice(4); }
  else if (/^o[134](?:-|$)/.test(lower)) { family = "gpt"; rest = lower; }
  else if (lower.startsWith("gemini-")) { family = "gemini"; rest = lower.slice(7); }
  else if (lower.startsWith("mai-")) { family = "mai"; rest = lower.slice(4); }
  else if (lower.startsWith("grok-")) { family = "grok"; rest = lower.slice(5); }
  else if (lower.startsWith("kimi-")) { family = "kimi"; rest = lower.slice(5); }
  else {
    const idx = lower.indexOf("-");
    family = idx >= 0 ? lower.slice(0, idx) : lower;
    rest = idx >= 0 ? lower.slice(idx + 1) : "";
  }

  const tokens = rest.split("-").filter(Boolean);
  let version = [];
  const seriesTokens = [];
  for (const token of tokens) {
    if (version.length === 0 && /^\d+(?:\.\d+)*$/.test(token)) {
      version = token.split(".").map((part) => Number.parseInt(part, 10)).filter((n) => Number.isFinite(n));
    } else if (version.length === 0 && /^[a-z]\d+(?:\.\d+)*$/.test(token)) {
      // Handle compact tokens like `k3.1` or `o3`
      seriesTokens.push(token[0]);
      version = token.slice(1).split(".").map((part) => Number.parseInt(part, 10)).filter((n) => Number.isFinite(n));
    } else {
      seriesTokens.push(token);
    }
  }
  return { family, series: seriesTokens.join("-"), version };
}

function compareVersionsDesc(left, right) {
  const maxLen = Math.max(left.length, right.length);
  if (maxLen === 0) return 0;
  if (left.length === 0) return 1;
  if (right.length === 0) return -1;
  for (let i = 0; i < maxLen; i++) {
    const a = left[i] ?? 0;
    const b = right[i] ?? 0;
    if (a !== b) return b - a;
  }
  return 0;
}

function compareFamily(left, right) {
  const rA = Object.hasOwn(FAMILY_RANK, left) ? FAMILY_RANK[left] : 99;
  const rB = Object.hasOwn(FAMILY_RANK, right) ? FAMILY_RANK[right] : 99;
  if (rA !== rB) return rA - rB;
  return left.localeCompare(right);
}

const categoryRankOf = (meta) => (meta?.category !== undefined && Object.hasOwn(CATEGORY_RANK, meta.category) ? CATEGORY_RANK[meta.category] : 99);
const priceRankOf = (meta) => (meta?.priceCategory !== undefined && Object.hasOwn(PRICE_RANK, meta.priceCategory) ? PRICE_RANK[meta.priceCategory] : 99);
const previewRankOf = (meta) => (meta?.preview === true ? 1 : 0);

function compareCostDesc(metaA, metaB) {
  const hasA = finiteNonNegative(metaA?.inputPrice);
  const hasB = finiteNonNegative(metaB?.inputPrice);
  return priceRankOf(metaA) - priceRankOf(metaB)
    || (hasB ? metaB.inputPrice : -1) - (hasA ? metaA.inputPrice : -1);
}

/**
 * Return a sorted copy of `models`:
 * - Optional `pinnedModels` always come first in exact user-specified order.
 * - `"config"`: preserve input order untouched.
 * - `"latest-first"`: promote the latest current-generation model of
 *   each `(family, series)` product line into the top tier (ordered by family,
 *   cost/tier descending, version descending), followed by superseded/older
 *   generation models (ordered by family, version descending, cost descending).
 * - `"family"`: group by family, newest version first, then cost/tier descending.
 * - `"category"`: group by official `model_picker_category`
 *   (powerful -> versatile -> lightweight), then family, version descending, cost descending.
 */
export function sortCopilotModels(models, { mode = "config", metadataById, pinnedModels } = {}) {
  if (!Array.isArray(models) || models.length <= 1) return Array.isArray(models) ? [...models] : [];
  const resolved = normalizeModelSort(mode, "config");
  const pinned = normalizePinnedModels(pinnedModels);
  if (resolved === "config" && pinned.length === 0) return [...models];

  const pinRank = new Map(pinned.map((id, idx) => [id, idx]));
  const metaMap = isObject(metadataById) ? metadataById : {};
  const decorated = models.map((model, index) => {
    const id = typeof model?.id === "string" ? model.id : "";
    const parsed = parseModelId(id);
    const meta = metaMap[id];
    const lineKey = `${parsed.family}\0${parsed.series}`;
    return { model, index, id, parsed, meta, lineKey, pin: pinRank.get(id) };
  });

  // For `latest-first`, determine each family's highest major version and each
  // `(family, series)` product line's highest version vector.
  const familyMaxMajor = new Map();
  const lineBestVersion = new Map();
  if (resolved === "latest-first") {
    for (const item of decorated) {
      const major = item.parsed.version[0];
      if (major !== undefined) {
        const prev = familyMaxMajor.get(item.parsed.family);
        if (prev === undefined || major > prev) familyMaxMajor.set(item.parsed.family, major);
      }
      const prevVer = lineBestVersion.get(item.lineKey);
      if (prevVer === undefined || compareVersionsDesc(item.parsed.version, prevVer) < 0) {
        lineBestVersion.set(item.lineKey, item.parsed.version);
      }
    }
  }
  const isCurrentLatest = (item) => {
    if (resolved !== "latest-first") return false;
    const best = lineBestVersion.get(item.lineKey);
    if (best === undefined || compareVersionsDesc(item.parsed.version, best) !== 0) return false;
    const maxMajor = familyMaxMajor.get(item.parsed.family);
    if (maxMajor !== undefined && item.parsed.version[0] !== undefined && item.parsed.version[0] < maxMajor) {
      return false;
    }
    return true;
  };

  decorated.sort((a, b) => {
    // 1. Pinned models always win in explicit user order.
    if (a.pin !== undefined || b.pin !== undefined) {
      if (a.pin === undefined) return 1;
      if (b.pin === undefined) return -1;
      return a.pin - b.pin;
    }
    if (resolved === "config") return a.index - b.index;

    if (resolved === "latest-first") {
      const latestA = isCurrentLatest(a) ? 0 : 1;
      const latestB = isCurrentLatest(b) ? 0 : 1;
      if (latestA !== latestB) return latestA - latestB;
      const fam = compareFamily(a.parsed.family, b.parsed.family);
      if (fam !== 0) return fam;
      if (latestA === 0) {
        // Within current-generation top tier: cost/tier descending
        // (e.g. Astra > Sol > Terra > Luna, Opus > Sonnet > Haiku).
        const cost = compareCostDesc(a.meta, b.meta);
        if (cost !== 0) return cost;
        const cat = categoryRankOf(a.meta) - categoryRankOf(b.meta);
        if (cat !== 0) return cat;
        const ver = compareVersionsDesc(a.parsed.version, b.parsed.version);
        if (ver !== 0) return ver;
      } else {
        // Superseded / older models: newest generation first, then cost descending.
        const ver = compareVersionsDesc(a.parsed.version, b.parsed.version);
        if (ver !== 0) return ver;
        const cost = compareCostDesc(a.meta, b.meta);
        if (cost !== 0) return cost;
        const cat = categoryRankOf(a.meta) - categoryRankOf(b.meta);
        if (cat !== 0) return cat;
      }
    } else if (resolved === "family") {
      const fam = compareFamily(a.parsed.family, b.parsed.family);
      if (fam !== 0) return fam;
      const ver = compareVersionsDesc(a.parsed.version, b.parsed.version);
      if (ver !== 0) return ver;
      const cost = compareCostDesc(a.meta, b.meta);
      if (cost !== 0) return cost;
      const cat = categoryRankOf(a.meta) - categoryRankOf(b.meta);
      if (cat !== 0) return cat;
    } else {
      // category
      const cat = categoryRankOf(a.meta) - categoryRankOf(b.meta);
      if (cat !== 0) return cat;
      const fam = compareFamily(a.parsed.family, b.parsed.family);
      if (fam !== 0) return fam;
      const ver = compareVersionsDesc(a.parsed.version, b.parsed.version);
      if (ver !== 0) return ver;
      const cost = compareCostDesc(a.meta, b.meta);
      if (cost !== 0) return cost;
    }

    const prev = previewRankOf(a.meta) - previewRankOf(b.meta);
    if (prev !== 0) return prev;
    const byId = a.id.localeCompare(b.id);
    return byId !== 0 ? byId : a.index - b.index;
  });
  return decorated.map((entry) => entry.model);
}

// Preserve a pinned model's underlying position for unpinning. The editor
// supplies an already sorted preset; dispatch never depends on these lists.
export function arrangePicker(preset, layout) {
  const base = sortCopilotModels(preset, { pinnedModels: layout?.manualOrder });
  const ordered = sortCopilotModels(base, { pinnedModels: layout?.pinnedModels });
  return { base, ordered };
}

export function pickerRows(models, layout, metadataById, admittedModel) {
  const hidden = new Set(layout?.hiddenModels ?? []);
  const preset = sortCopilotModels(models, { mode: layout?.modelSort, metadataById });
  return arrangePicker(preset, layout).ordered.filter(model => model.id === admittedModel || !hidden.has(model.id));
}

// Keep the slots of temporarily unavailable models while rearranging the visible catalog.
export function moveModel(ids, from, to, previous = []) {
  const next = [...ids];
  if (from >= 0 && to >= 0 && from < ids.length && to < ids.length) next.splice(to, 0, ...next.splice(from, 1));
  const present = new Set(ids);
  let index = 0;
  const kept = previous.map(id => present.has(id) ? next[index++] : id);
  return [...kept, ...next.slice(index)];
}
