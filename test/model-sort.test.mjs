import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MODEL_SORT,
  MODEL_SORT_MODES,
  normalizeModelSort,
  normalizePinnedModels,
  parseModelId,
  projectModelPickerMeta,
  isValidModelPickerMetaMap,
  sortCopilotModels,
  moveModel, pickerRows,
} from "../src/model-sort.mjs";
import { parseAccountModels, createAccountRefreshHttp } from "../src/account-refresh-http.mjs";
import { createAccountFreshness } from "../src/account-freshness.mjs";
import { pickerSettings } from "../src/picker-settings.mjs";

const LIVE_17_META = {
  "gemini-4-neon": { category: "versatile", priceCategory: "medium", inputPrice: 300, preview: false },
  "gpt-5.3-codex": { category: "powerful", priceCategory: "medium", inputPrice: 175, preview: false },
  "gpt-5.6-luna": { category: "lightweight", priceCategory: "low", inputPrice: 20, preview: false },
  "gpt-5.6-demo": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
  "gpt-5.6-sol": { category: "powerful", priceCategory: "high", inputPrice: 400, preview: false },
  "gpt-6.1-sol": { category: "powerful", priceCategory: "medium", inputPrice: 200, preview: false },
  "gpt-6.1-terra": { category: "versatile", priceCategory: "low", inputPrice: 100, preview: false },
  "gpt-6-astra": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
  "gpt-6-luna": { category: "lightweight", priceCategory: "low", inputPrice: 20, preview: false },
  "gpt-6-sol": { category: "powerful", priceCategory: "medium", inputPrice: 200, preview: false },
  "gpt-6.2-astra": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
  "gpt-6.2-sol": { category: "powerful", priceCategory: "medium", inputPrice: 200, preview: false },
  "gpt-6.3-astra": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
  "grok-4.7": { category: "versatile", priceCategory: "medium", inputPrice: 200, preview: false },
  "mai-demo-2-flash": { category: "lightweight", priceCategory: "low", inputPrice: 20, preview: false },
  "mai-demo-2.9": { category: "powerful", priceCategory: "low", inputPrice: 100, preview: false },
  "mai-demo-2": { category: "powerful", priceCategory: "low", inputPrice: 100, preview: false },
};

const LIVE_17_MODELS = Object.keys(LIVE_17_META).map((id) => ({ id }));

test("parseModelId extracts normalized family, product-line series, and numeric version vectors", () => {
  assert.deepEqual(parseModelId("gpt-6.3-astra"), { family: "gpt", series: "astra", version: [6, 3] });
  assert.deepEqual(parseModelId("gpt-6-astra"), { family: "gpt", series: "astra", version: [6] });
  assert.deepEqual(parseModelId("mai-demo-2.9"), { family: "mai", series: "demo", version: [2, 9] });
  assert.deepEqual(parseModelId("mai-demo-2-flash"), { family: "mai", series: "demo-flash", version: [2] });
  assert.deepEqual(parseModelId("claude-opus-5.5"), { family: "claude", series: "opus", version: [5, 5] });
  assert.deepEqual(parseModelId("gemini-4-neon"), { family: "gemini", series: "neon", version: [4] });
  assert.deepEqual(parseModelId("grok-4.7"), { family: "grok", series: "", version: [4, 7] });
  assert.deepEqual(parseModelId("kimi-k3.1-pro"), { family: "kimi", series: "k-pro", version: [3, 1] });
});

test("projectModelPickerMeta and isValidModelPickerMetaMap filter unknown fields safely", () => {
  assert.deepEqual(projectModelPickerMeta({
    id: "gpt-6.3-astra",
    model_picker_category: "powerful",
    model_picker_price_category: "very_high",
    preview: false,
    billing: { token_prices: { default: { input_price: 800 } }, secret: true },
  }), { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false });

  assert.equal(projectModelPickerMeta({ id: "plain-model" }), undefined);
  assert.equal(isValidModelPickerMetaMap(LIVE_17_META), true);
  assert.equal(isValidModelPickerMetaMap({ bad: { category: "unknown-tier" } }), false);
  assert.equal(isValidModelPickerMetaMap({ bad: { inputPrice: -5 } }), false);
  assert.equal(isValidModelPickerMetaMap(null), false);
});

test("sortCopilotModels mode=latest-first promotes latest current-generation model per product line", () => {
  const sorted = sortCopilotModels(LIVE_17_MODELS, { mode: "latest-first", metadataById: LIVE_17_META }).map((m) => m.id);
  assert.deepEqual(sorted, [
    // Current-generation latest per product line, grouped by family & cost descending
    "gpt-6.3-astra",
    "gpt-6.2-sol",
    "gpt-6.1-terra",
    "gpt-6-luna",
    "gemini-4-neon",
    "mai-demo-2.9",
    "mai-demo-2-flash",
    "grok-4.7",
    // Superseded / older-generation models, grouped by family & version descending
    "gpt-6.2-astra",
    "gpt-6.1-sol",
    "gpt-6-astra",
    "gpt-6-sol",
    "gpt-5.6-demo",
    "gpt-5.6-sol",
    "gpt-5.6-luna",
    "gpt-5.3-codex",
    "mai-demo-2",
  ]);
});

test("sortCopilotModels honors pinnedModels ahead of every mode", () => {
  const sorted = sortCopilotModels(LIVE_17_MODELS, {
    mode: "latest-first",
    metadataById: LIVE_17_META,
    pinnedModels: ["gemini-4-neon", "mai-demo-2.9", "nonexistent-id"],
  }).map((m) => m.id);
  assert.equal(sorted[0], "gemini-4-neon");
  assert.equal(sorted[1], "mai-demo-2.9");
  assert.equal(sorted[2], "gpt-6.3-astra");
  assert.equal(sorted.length, LIVE_17_MODELS.length);
  assert.deepEqual(normalizePinnedModels([" gemini-4-neon ", "", "gemini-4-neon", 123]), ["gemini-4-neon"]);
});

test("sortCopilotModels supports family, category, and config modes", () => {
  const byFamily = sortCopilotModels(LIVE_17_MODELS, { mode: "family", metadataById: LIVE_17_META }).map((m) => m.id);
  assert.equal(byFamily[0], "gpt-6.3-astra");
  assert.equal(byFamily.indexOf("gpt-6.1-sol") < byFamily.indexOf("gpt-6.1-terra"), true);
  assert.equal(byFamily.indexOf("gpt-6-astra") < byFamily.indexOf("gpt-6-sol"), true);
  assert.equal(byFamily.indexOf("gpt-6-sol") < byFamily.indexOf("gpt-6-luna"), true);

  const byCategory = sortCopilotModels(LIVE_17_MODELS, { mode: "category", metadataById: LIVE_17_META }).map((m) => m.id);
  assert.equal(byCategory[0], "gpt-6.3-astra");
  assert.equal(byCategory.indexOf("mai-demo-2") < byCategory.indexOf("gemini-4-neon"), true);
  assert.equal(byCategory.indexOf("grok-4.7") < byCategory.indexOf("gpt-6-luna"), true);

  const byConfig = sortCopilotModels(LIVE_17_MODELS, { mode: "config", metadataById: LIVE_17_META }).map((m) => m.id);
  assert.deepEqual(byConfig, LIVE_17_MODELS.map((m) => m.id));
  assert.equal(normalizeModelSort("invalid", DEFAULT_MODEL_SORT), "config");
  assert.deepEqual(MODEL_SORT_MODES, ["latest-first", "family", "category", "config"]);
});

test('manual ordering keeps new models below existing rows and restores absent slots', () => {
  const rows = ids => ids.map(id => ({ id }));
  const all = rows(['x-3', 'x-1', 'x-2', 'x-4']);
  const layout = { pinnedModels: ['x-2', 'x-1'], hiddenModels: [], modelSort: 'latest-first' };
  assert.deepEqual(pickerRows(all, layout), rows(['x-2', 'x-1', 'x-4', 'x-3']));
  layout.pinnedModels = moveModel(['x-1', 'x-4', 'x-3'], 2, 0, layout.pinnedModels);
  assert.deepEqual(pickerRows(all, layout), rows(['x-2', 'x-3', 'x-1', 'x-4']));
  layout.hiddenModels = ['x-2'];
  assert.deepEqual(pickerRows(all, layout), rows(['x-3', 'x-1', 'x-4']));
  assert.deepEqual(pickerRows([], layout), []);
  assert.deepEqual(pickerRows(all, { ...layout, pinnedModels: [] }), rows(['x-4','x-3','x-1']));
});

test("refresh HTTP and freshness persist compact modelPickerMeta per account", async () => {
  const token = { token: "FAKE_ACCESS_NEW", expires_at: 2_100_000_000, refresh_in: 1500 };
  const rawModels = {
    data: [
      { id: "gpt-6.3-astra", model_picker_enabled: true, model_picker_category: "powerful", model_picker_price_category: "very_high", billing: { token_prices: { default: { input_price: 800 } } }, preview: false },
      { id: "gemini-4-neon", model_picker_enabled: true, model_picker_category: "versatile", model_picker_price_category: "medium", billing: { token_prices: { default: { input_price: 300 } } }, preview: false },
    ],
  };
  assert.deepEqual(parseAccountModels(rawModels, true).modelPickerMeta, {
    "gpt-6.3-astra": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
    "gemini-4-neon": { category: "versatile", priceCategory: "medium", inputPrice: 300, preview: false },
  });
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
  assert.deepEqual(records.get("copilot-auth/account-a").payload.account.modelPickerMeta, {
    "gpt-6.3-astra": { category: "powerful", priceCategory: "very_high", inputPrice: 800, preview: false },
    "gemini-4-neon": { category: "versatile", priceCategory: "medium", inputPrice: 300, preview: false },
  });
});

test('pins do not freeze preset order or lose custom positions on unpin', () => {
  const rows = ['x-2', 'x-3', 'x-1', 'x-4'].map(id => ({ id }));
  const order = layout => pickerRows(rows, { modelSort:'family', ...layout }).map(m => m.id);
  const pinnedModels = ['x-1','x-2'];
  assert.deepEqual(order({ pinnedModels }), ['x-1','x-2','x-4','x-3']);
  assert.deepEqual(order({ pinnedModels, hiddenModels:['x-1'] }), ['x-2','x-4','x-3']);
  assert.deepEqual(order({ pinnedModels:moveModel(pinnedModels,1,0) }), ['x-2','x-1','x-4','x-3']);
  const manualOrder = moveModel(['x-3','x-4'],0,1,['x-3','x-1','x-2']);
  assert.deepEqual(order({ pinnedModels, manualOrder }), ['x-1','x-2','x-4','x-3']);
  assert.deepEqual(order({ manualOrder }), ['x-4','x-1','x-2','x-3']);
  assert.deepEqual(order({ pinnedModels:['missing','x-1'] }), ['x-1','x-4','x-3','x-2']);
});

test('legacy per-route drag snapshots are manual; global pins remain pins', () => {
  const picker = pickerSettings({}, { pinnedModels:['g'], pickerLayouts:{ a:{ pinnedModels:['b','c'] } } });
  assert.deepEqual(picker.layout('a'), { modelSort:'config', pinnedModels:[], manualOrder:['b','c'], hiddenModels:[] });
  assert.deepEqual(picker.layout('b').pinnedModels,['g']);
});

test("account layouts preserve unrelated settings, reject stale writes and recover hidden entries", async () => {
  const edits = [];
  const fakeEntry = { options: { id: "copilot-auth", config: {} } };
  const ctx = {
    fiber: { entry: fakeEntry },
    configEditor: { edit: async (entry, change) => { const next = change(entry.options.config); entry.options.config = next; edits.push(next); } },
    emit() {},
  };
  const rows = [{id:'a'}, {id:'b'}, {id:'c'}];
  const account = { routeId: 'route-a', async pickerPreview() { return { rows }; } };
  const config = fakeEntry.options.config = { other: true };
  const picker = pickerSettings(ctx, config, () => ({ delegateForAccount: id => id === 'a' ? account : undefined }));
  const previous = (await picker.request({action:'preview',accountId:'a'})).value.layout;
  const layout = { ...previous, pinnedModels: ['c'], manualOrder:['b','a','c'], hiddenModels:['b'] };
  const save = changes => picker.request({ action:'save', accountId:'a', previous, layout, ...changes });
  assert.equal((await save({accountId:'other'})).status,404);
  for (const overrides of [{modelSort:'bad'}, {hiddenModels:['a','b','c']}, {pinnedModels:['other']}]) {
    assert.equal((await save({layout:{...layout,...overrides}})).status,400);
  }
  assert.equal((await save()).status,200);
  assert.equal(edits[0].other,true);
  assert.deepEqual(pickerRows(rows,picker.layout('route-a')), [rows[2],rows[0]]);
  assert.deepEqual(pickerRows(rows,picker.layout('route-b')), rows);
  assert.deepEqual((await picker.request({action:'preview',accountId:'a'})).value.rows,rows);
  await assert.rejects(save(), /layout changed/);
  assert.equal((await save({previous:layout,layout:previous})).status,200);
  assert.deepEqual(pickerRows(rows,picker.layout('route-a')),rows);
});
