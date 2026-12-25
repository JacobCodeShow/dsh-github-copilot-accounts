import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  inferCopilotApi,
  projectLiveModelMetadata,
  isValidLiveModelDescriptor,
  synthesizeCopilotModel,
  applyLiveContextWindows,
  mergeLiveSynthesizedModels,
} from "../src/live-model-synthesis.mjs";
import { parseAccountModels, createAccountRefreshHttp } from "../src/account-refresh-http.mjs";
import { createAccountFreshness } from "../src/account-freshness.mjs";
import { createAccountAdapter } from "../src/account-adapter.mjs";

const SAMPLE_NATIVE_CATALOG = [
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    api: "openai-responses",
    provider: "github-copilot",
    baseUrl: "https://api.individual.githubcopilot.com",
    reasoning: true,
    input: ["text", "image"],
    cost: { input: 1, output: 2, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 1050000,
    maxTokens: 128000,
    headers: {
      "User-Agent": "GitHubCopilotChat/0.35.0",
      "Editor-Version": "vscode/1.107.0",
      "Editor-Plugin-Version": "copilot-chat/0.35.0",
      "Copilot-Integration-Id": "vscode-chat",
    },
    inputLimits: { images: { resize: { maxWidth: 2000, maxHeight: 2000, maxBytes: 4718592, jpegQuality: 80 } } },
    type: "chat",
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    api: "openai-completions",
    provider: "github-copilot",
    baseUrl: "https://api.individual.githubcopilot.com",
    reasoning: true,
    input: ["text", "image"],
    cost: { input: 1, output: 2, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 65536,
    headers: { "Editor-Version": "vscode/1.107.0" },
    type: "chat",
  },
];

test("inferCopilotApi maps known endpoints and fails closed on unknown protocols", () => {
  assert.equal(inferCopilotApi(["/responses", "ws:/responses"]), "openai-responses");
  assert.equal(inferCopilotApi(["/chat/completions", "/interactions"]), "openai-completions");
  assert.equal(inferCopilotApi(["/v1/messages"]), "anthropic-messages");
  assert.equal(inferCopilotApi(["/future/binary-stream"]), undefined);
  assert.equal(inferCopilotApi(null), undefined);
});

test("projectLiveModelMetadata extracts compact, secret-free descriptors and skips non-chat/invalid items", () => {
  const projected = projectLiveModelMetadata({
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    supported_endpoints: ["/responses", "ws:/responses"],
    capabilities: {
      type: "chat",
      limits: { max_context_window_tokens: 1050000, max_output_tokens: 128000 },
      supports: { vision: true, tool_calls: true, reasoning_effort: ["low", "medium", "high", "xhigh", "max"] },
    },
    billing: { multiplier: 10, secretNote: "must-not-be-copied" },
  });
  assert.deepEqual(projected, {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    api: "openai-responses",
    contextWindow: 1050000,
    maxTokens: 128000,
    input: ["text", "image"],
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
  });
  assert.equal(isValidLiveModelDescriptor(projected), true);
  assert.equal(projectLiveModelMetadata({
    id: "embed-1",
    supported_endpoints: ["/embeddings"],
    capabilities: { type: "embeddings", limits: { max_context_window_tokens: 8192 } },
  }), undefined);
  assert.equal(projectLiveModelMetadata({
    id: "bad-ctx",
    supported_endpoints: ["/responses"],
    capabilities: { type: "chat", limits: { max_context_window_tokens: 0 } },
  }), undefined);
});

test("synthesizeCopilotModel enforces installed-protocol gate and preserves native SDK entries on merge", () => {
  const astra = {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    api: "openai-responses",
    contextWindow: 1050000,
    maxTokens: 128000,
    input: ["text", "image"],
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
  };
  const claudeUninstalled = {
    id: "claude-future-9",
    name: "Claude Future 9",
    api: "anthropic-messages",
    contextWindow: 1000000,
    maxTokens: 128000,
    input: ["text"],
    reasoningEfforts: ["high"],
  };
  const synthesized = synthesizeCopilotModel(astra, SAMPLE_NATIVE_CATALOG);
  assert.equal(synthesized.id, "gpt-6.3-astra");
  assert.equal(synthesized.api, "openai-responses");
  assert.equal(synthesized.provider, "github-copilot");
  assert.equal(synthesized.reasoning, true);
  assert.equal(synthesized.thinkingLevelMap.off, null);
  assert.equal(synthesized.thinkingLevelMap.high, "high");
  assert.equal(synthesized.headers["Copilot-Integration-Id"], "vscode-chat");

  // anthropic-messages is absent from SAMPLE_NATIVE_CATALOG -> must fail closed.
  assert.equal(synthesizeCopilotModel(claudeUninstalled, SAMPLE_NATIVE_CATALOG), undefined);

  // Native SDK entry wins over live descriptor with same id; allowedIds is respected.
  const spoofedNative = { ...astra, id: "gpt-6.2-sol", name: "Spoofed Name", contextWindow: 123 };
  const merged = mergeLiveSynthesizedModels(
    SAMPLE_NATIVE_CATALOG,
    [spoofedNative, astra, { ...astra, id: "not-allowed-for-account" }, claudeUninstalled],
    new Set(["gpt-6.2-sol", "gpt-6.3-astra"]),
  );
  assert.deepEqual(merged.map((m) => m.id), ["gpt-6.2-sol", "gemini-4-neon", "gpt-6.3-astra"]);
  assert.equal(merged[0].name, "GPT-6.2 Sol");
  assert.equal(merged[0].contextWindow, 1050000);
});

test("applyLiveContextWindows updates SDK models from valid live descriptors while respecting pinned overrides and fallback", () => {
  const catalog = [
    { ...SAMPLE_NATIVE_CATALOG[0], id: "gpt-5.3-codex", name: "GPT-5.3 Codex", contextWindow: 1000000, maxTokens: 128000 },
    { ...SAMPLE_NATIVE_CATALOG[0], id: "gpt-6-astra", name: "GPT-6 Astra", contextWindow: 1000000, maxTokens: 128000 },
    { ...SAMPLE_NATIVE_CATALOG[1], id: "gemini-4-neon", name: "Gemini 4 Neon", contextWindow: 1048576, maxTokens: 65536 },
  ];
  const descriptors = [
    { id: "gpt-5.3-codex", name: "Different Name", api: "openai-responses", contextWindow: 400000, maxTokens: 99999, input: ["text"] },
    { id: "gpt-6-astra", name: "GPT-6 Astra Live", api: "openai-responses", contextWindow: 1050000, maxTokens: 128000, input: ["text", "image"] },
    // Invalid descriptor (contextWindow: 0) must be ignored safely.
    { id: "gemini-4-neon", name: "Broken", api: "openai-completions", contextWindow: 0, maxTokens: 65536, input: ["text"] },
  ];

  const updated = applyLiveContextWindows(catalog, descriptors);
  assert.equal(updated[0].contextWindow, 400000);
  // Only contextWindow changes; SDK name, maxTokens, api, headers stay intact.
  assert.equal(updated[0].name, "GPT-5.3 Codex");
  assert.equal(updated[0].maxTokens, 128000);
  assert.equal(updated[1].contextWindow, 1050000);
  // Invalid live descriptor falls back to SDK value.
  assert.equal(updated[2].contextWindow, 1048576);
  // Original array entries are not mutated.
  assert.equal(catalog[0].contextWindow, 1000000);

  // Explicit user-configured contextWindow overrides (pinnedIds) always win over live metadata.
  const pinned = applyLiveContextWindows(catalog, descriptors, new Set(["gpt-5.3-codex"]));
  assert.equal(pinned[0].contextWindow, 1000000);
  assert.equal(pinned[1].contextWindow, 1050000);

  // Empty/missing descriptors return the original catalog unchanged.
  assert.equal(applyLiveContextWindows(catalog, []), catalog);
});

test("createAccountAdapter applies per-account live contextWindow to SDK models and respects explicitContextWindowIds", async () => {
  class FakeLlmAdapter {}
  class FakeLlmError extends Error {
    constructor(message, code) { super(message); this.code = code; }
  }
  class FakePiAiAdapter {
    constructor({ profiles }) { this.profiles = profiles; }
    async listModels(provider) {
      return this.profiles().get(provider).piProvider.getModels().map((m) => ({
        provider, id: m.id, name: m.name, inputModalities: [...m.input],
      }));
    }
    async resolveModel(provider, modelId) {
      const m = this.profiles().get(provider).piProvider.getModels().find((x) => x.id === modelId);
      return { provider, id: m.id, name: m.name, inputModalities: [...m.input], context: { contextWindow: m.contextWindow } };
    }
  }
  const createNativeProvider = () => ({
    id: "github-copilot",
    name: "GitHub Copilot",
    auth: { oauth: { refresh: async () => {}, toAuth: async () => ({}) } },
    getModels: () => [
      { ...SAMPLE_NATIVE_CATALOG[0], id: "gpt-5.3-codex", name: "GPT-5.3 Codex", contextWindow: 1000000 },
      { ...SAMPLE_NATIVE_CATALOG[0], id: "gpt-6-astra", name: "GPT-6 Astra", contextWindow: 1000000 },
    ],
    streamSimple: async function* () {},
  });
  const records = new Map([
    ["copilot-auth/account-a", {
      kind: "grant",
      payload: {
        type: "oauth", refresh: "FAKE_A_R", access: "FAKE_A_A", expires: Date.now() + 3600_000,
        availableModelIds: ["gpt-5.3-codex", "gpt-6-astra"],
        account: {
          login: "alice", domain: "github.com",
          liveModels: [
            { id: "gpt-5.3-codex", name: "GPT-5.3 Codex", api: "openai-responses", contextWindow: 400000, maxTokens: 128000, input: ["text", "image"] },
            { id: "gpt-6-astra", name: "GPT-6 Astra", api: "openai-responses", contextWindow: 1050000, maxTokens: 128000, input: ["text", "image"] },
          ],
        },
      },
    }],
    ["copilot-auth/account-b", {
      kind: "grant",
      payload: {
        type: "oauth", refresh: "FAKE_B_R", access: "FAKE_B_A", expires: Date.now() + 3600_000,
        availableModelIds: ["gpt-5.3-codex", "gpt-6-astra"],
        account: {
          login: "bob", domain: "github.com",
          // Account B has no liveModels yet -> must fall back cleanly to SDK static values.
        },
      },
    }],
  ]);
  const credentials = {
    async readRecord(key) { return structuredClone(records.get(key)); },
    async modifyRecord() { assert.fail("read-only metadata test"); },
  };

  const a = createAccountAdapter({
    LlmAdapter: FakeLlmAdapter, PiAiAdapter: FakePiAiAdapter, LlmError: FakeLlmError,
    createNativeProvider, credentials, accountId: "copilot-auth/account-a", routeId: "copilot-account-a",
  });
  const b = createAccountAdapter({
    LlmAdapter: FakeLlmAdapter, PiAiAdapter: FakePiAiAdapter, LlmError: FakeLlmError,
    createNativeProvider, credentials, accountId: "copilot-auth/account-b", routeId: "copilot-account-b",
  });
  const aPinned = createAccountAdapter({
    LlmAdapter: FakeLlmAdapter, PiAiAdapter: FakePiAiAdapter, LlmError: FakeLlmError,
    createNativeProvider, credentials, accountId: "copilot-auth/account-a", routeId: "copilot-account-apinned",
    explicitContextWindowIds: ["gpt-5.3-codex"],
  });

  try {
    assert.equal((await a.resolveModel("copilot-account-a", "gpt-5.3-codex")).context.contextWindow, 400000);
    assert.equal((await a.resolveModel("copilot-account-a", "gpt-6-astra")).context.contextWindow, 1050000);
    // Account B falls back to SDK static contextWindow without cross-account leakage.
    assert.equal((await b.resolveModel("copilot-account-b", "gpt-5.3-codex")).context.contextWindow, 1000000);
    assert.equal((await b.resolveModel("copilot-account-b", "gpt-6-astra")).context.contextWindow, 1000000);
    // Explicit user override pins gpt-5.3-codex while still letting gpt-6-astra use live metadata.
    assert.equal((await aPinned.resolveModel("copilot-account-apinned", "gpt-5.3-codex")).context.contextWindow, 1000000);
    assert.equal((await aPinned.resolveModel("copilot-account-apinned", "gpt-6-astra")).context.contextWindow, 1050000);
  } finally {
    a.dispose();
    b.dispose();
    aPinned.dispose();
  }
});

test("refresh HTTP and freshness persist compact liveModels per account without leaking secrets", async () => {
  const token = { token: "FAKE_ACCESS_NEW", expires_at: 2_100_000_000, refresh_in: 1500 };
  const rawModels = {
    data: [
      {
        id: "gpt-6.3-astra",
        name: "GPT-6.3 Astra",
        model_picker_enabled: true,
        policy: { state: "enabled" },
        supported_endpoints: ["/responses", "ws:/responses"],
        capabilities: {
          type: "chat",
          limits: { max_context_window_tokens: 1050000, max_output_tokens: 128000 },
          supports: { vision: true, tool_calls: true, reasoning_effort: ["low", "medium", "high", "xhigh", "max"] },
        },
      },
      {
        id: "disabled-model",
        model_picker_enabled: true,
        policy: { state: "disabled" },
        supported_endpoints: ["/responses"],
        capabilities: { type: "chat", limits: { max_context_window_tokens: 100000 } },
      },
    ],
  };
  const parsed = parseAccountModels(rawModels, true);
  assert.deepEqual(parsed.availableModelIds, ["gpt-6.3-astra"]);
  assert.equal(parsed.availableModels.length, 1);
  assert.equal(parsed.availableModels[0].id, "gpt-6.3-astra");

  const refresh = createAccountRefreshHttp({
    deriveAuth: async () => ({ baseUrl: "https://api.individual.githubcopilot.com" }),
    fetchImpl: async (url) => ({ ok: true, json: async () => (url.endsWith("/models") ? rawModels : token) }),
  });
  const records = new Map([[
    "copilot-auth/account-a",
    { kind: "grant", payload: { type: "oauth", refresh: "FAKE_REFRESH", access: "FAKE_OLD", expires: 0, availableModelIds: [], account: { login: "alice", domain: "github.com" } } },
  ]]);
  const credentials = {
    async readRecord(key) { return structuredClone(records.get(key)); },
    async modifyRecord(key, mutate) {
      const next = await mutate(structuredClone(records.get(key)));
      if (next !== undefined) records.set(key, structuredClone(next));
      return structuredClone(records.get(key));
    },
  };
  const ensure = createAccountFreshness({ credentials, refreshAccess: refresh, now: () => 2_000_000_000_000 });
  const outcome = await ensure({ accountId: "copilot-auth/account-a" });
  assert.equal(outcome.refreshed, true);
  const saved = records.get("copilot-auth/account-a").payload;
  assert.deepEqual(saved.availableModelIds, ["gpt-6.3-astra"]);
  assert.equal(saved.account.liveModels.length, 1);
  assert.equal(saved.account.liveModels[0].api, "openai-responses");
  assert.ok(!JSON.stringify(saved.account).includes("FAKE_REFRESH"));
});

const root = new URL("../../dsh-session-account-review/installed/dsh/node_modules/", import.meta.url);
const runtimeUrl = new URL("@deepseek-ai/dsh-llm-pi-ai/lib/index.js", root);
test("installed native PiAiAdapter serves account-scoped synthesized SDK-unknown models and isolates per account", {
  skip: existsSync(runtimeUrl) ? false : "optional extracted DSH installation fixture absent",
}, async (t) => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => assert.fail("Network forbidden in offline synthesis integration test");
  t.after(() => { globalThis.fetch = previousFetch; });

  const [{ PiAiAdapter }, { LlmAdapter, LlmError }, { githubCopilotProvider }] = await Promise.all([
    import(runtimeUrl.href),
    import(new URL("@deepseek-ai/dsh-llm/lib/index.js", root).href),
    import(new URL("@earendil-works/pi-ai/dist/providers/github-copilot.js", root).href),
  ]);

  const unknownId = "gpt-9.9-synthetic-preview";
  const descriptor = {
    id: unknownId,
    name: "GPT-9.9 Synthetic Preview",
    api: "openai-responses",
    contextWindow: 1050000,
    maxTokens: 128000,
    input: ["text", "image"],
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
  };
  const nativeKnown = githubCopilotProvider().getModels().find((m) => m.api === "openai-responses");
  assert.ok(nativeKnown);

  const records = new Map([
    ["copilot-auth/account-a", {
      kind: "grant",
      payload: {
        type: "oauth", refresh: "FAKE_A_REFRESH", access: "FAKE_A_ACCESS", expires: Date.now() + 3600000,
        availableModelIds: [nativeKnown.id, unknownId],
        account: { login: "alice", domain: "github.com", liveModels: [descriptor] },
      },
    }],
    ["copilot-auth/account-b", {
      kind: "grant",
      payload: {
        type: "oauth", refresh: "FAKE_B_REFRESH", access: "FAKE_B_ACCESS", expires: Date.now() + 3600000,
        availableModelIds: [nativeKnown.id],
        account: { login: "bob", domain: "github.com" },
      },
    }],
  ]);
  const credentials = {
    async readRecord(key) { return structuredClone(records.get(key)); },
    async modifyRecord() { assert.fail("metadata/offline stream must not refresh"); },
  };
  const captures = [];
  const createNativeProvider = () => {
    const provider = githubCopilotProvider();
    provider.streamSimple = (model, context, options) => {
      captures.push({ id: model.id, api: model.api, apiKey: options.apiKey });
      return (async function* () {
        const msg = {
          role: "assistant", content: [{ type: "text", text: "ok" }],
          api: model.api, provider: model.provider, model: model.id,
          usage: { input: 1, output: 1, cacheRead: 0, cacheWrite: 0, totalTokens: 2, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
          stopReason: "stop", timestamp: Date.now(),
        };
        yield { type: "text_start", contentIndex: 0 };
        yield { type: "text_delta", contentIndex: 0, delta: "ok" };
        yield { type: "text_end", contentIndex: 0, content: "ok" };
        yield { type: "done", reason: "stop", message: msg };
      })();
    };
    return provider;
  };

  let layout = {};
  const a = createAccountAdapter({
    pickerLayout: () => layout,
    LlmAdapter, PiAiAdapter, LlmError, createNativeProvider, credentials,
    accountId: "copilot-auth/account-a", routeId: "copilot-account-a",
  });
  const b = createAccountAdapter({
    LlmAdapter, PiAiAdapter, LlmError, createNativeProvider, credentials,
    accountId: "copilot-auth/account-b", routeId: "copilot-account-b",
  });

  // Account A sees and resolves the SDK-unknown live model; Account B does NOT.
  const modelsA = await a.listModels("copilot-account-a");
  const modelsB = await b.listModels("copilot-account-b");
  assert.ok(modelsA.some((m) => m.id === unknownId));
  assert.ok(!modelsB.some((m) => m.id === unknownId));
  layout = { pinnedModels: [unknownId] };
  assert.equal((await a.listModels('copilot-account-a'))[0].id, unknownId);
  layout = { hiddenModels: [unknownId] };
  assert.deepEqual((await a.listModels('copilot-account-a')).map(m => m.id), [nativeKnown.id]);
  assert.ok((await a.pickerPreview('copilot-account-a')).rows.some(m => m.id === unknownId));
  assert.deepEqual(await b.listModels('copilot-account-b'), modelsB);
  // Hiding affects the picker, not resolution or dispatch of existing sessions.

  const resolved = await a.resolveModel("copilot-account-a", unknownId);
  assert.equal(resolved.provider, "copilot-account-a");
  assert.equal(resolved.id, unknownId);
  assert.equal(resolved.context.contextWindow, 1050000);
  await assert.rejects(b.resolveModel("copilot-account-b", unknownId), { code: "UNKNOWN_MODEL" });

  // Account A dispatches the synthesized model through the native openai-responses transport.
  const chunks = [];
  for await (const chunk of a.stream({
    provider: "copilot-account-a",
    model: unknownId,
    messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
    tools: [],
  })) {
    chunks.push(chunk);
  }
  assert.equal(chunks.at(-1).reason.kind, "stop");
  assert.deepEqual(captures, [{ id: unknownId, api: "openai-responses", apiKey: "FAKE_A_ACCESS" }]);

  a.dispose();
  b.dispose();
});
