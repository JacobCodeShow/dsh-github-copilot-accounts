window.__ModuleLoader__.load({
	id: "dsh-github-copilot-accounts",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var import_react2 = require("react");
var import_react_dom = require("react-dom");

// src/avatar-recovery.mjs
function createProfileRequester(fetchImpl = (...args) => fetch(...args)) {
  const pending = /* @__PURE__ */ new Map();
  return (id) => {
    if (typeof id !== "string" || id === "") return Promise.reject(new Error("Account id required"));
    if (pending.has(id)) return pending.get(id);
    const request = Promise.resolve().then(async () => {
      const response = await fetchImpl("/copilot-auth/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (!response.ok) throw new Error("Avatar profile refresh failed");
      const data = await response.json();
      if (data?.ok !== true) throw new Error("Avatar profile refresh failed");
      return typeof data.avatarUrl === "string" && data.avatarUrl !== "" ? data.avatarUrl : void 0;
    }).finally(() => {
      if (pending.get(id) === request) pending.delete(id);
    });
    pending.set(id, request);
    return request;
  };
}
var requestAvatarProfile = createProfileRequester();
function createAvatarRecovery(requestProfile = requestAvatarProfile) {
  let id, inputSource, source, failed = false, attempted = false;
  let generation = 0, revision = 0, mounted = true;
  let recoveredSource;
  const listeners = /* @__PURE__ */ new Set();
  const publish = () => {
    for (const listener of listeners) listener();
  };
  const snapshot = () => ({ source, failed, revision });
  return {
    configure(nextId, nextSource) {
      if (id === nextId && inputSource === nextSource) return;
      if (id === nextId && attempted && recoveredSource !== void 0 && nextSource === recoveredSource) {
        inputSource = nextSource;
        return;
      }
      id = nextId;
      inputSource = source = nextSource;
      recoveredSource = void 0;
      failed = attempted = false;
      generation++;
      revision++;
    },
    snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    mount() {
      if (!mounted) {
        mounted = true;
        publish();
      }
    },
    unmount() {
      mounted = false;
      generation++;
      revision++;
    },
    async fail(imageRevision, onRecovered) {
      if (!mounted || imageRevision !== revision) return;
      failed = true;
      publish();
      if (attempted || typeof id !== "string" || id === "" || !source) return;
      attempted = true;
      const currentGeneration = generation;
      try {
        const nextSource = await requestProfile(id);
        if (!mounted || generation !== currentGeneration) return;
        if (nextSource !== void 0) {
          source = recoveredSource = nextSource;
          revision++;
          failed = false;
          publish();
        }
        try {
          Promise.resolve(onRecovered?.()).catch(() => {
          });
        } catch {
        }
      } catch {
      }
    }
  };
}

// src/picker-editor.jsx
var import_react = require("react");

// src/model-sort.mjs
var MODEL_SORT_MODES = Object.freeze(["latest-first", "family", "category", "config"]);
var DEFAULT_MODEL_SORT = "config";
var CATEGORY_RANK = Object.freeze({
  powerful: 0,
  versatile: 1,
  lightweight: 2
});
var PRICE_RANK = Object.freeze({
  very_high: 0,
  high: 1,
  medium: 2,
  low: 3
});
var FAMILY_RANK = Object.freeze({
  claude: 0,
  gpt: 1,
  gemini: 2,
  mai: 3,
  grok: 4,
  kimi: 5
});
var isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var finiteNonNegative = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
function normalizeModelSort(value, fallback = DEFAULT_MODEL_SORT) {
  return typeof value === "string" && MODEL_SORT_MODES.includes(value) ? value : fallback;
}
function normalizePinnedModels(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && id.trim() !== "").map((id) => id.trim()))];
}
function parseModelId(id) {
  const lower = String(id ?? "").toLowerCase();
  let family;
  let rest = lower;
  if (lower.startsWith("claude-")) {
    family = "claude";
    rest = lower.slice(7);
  } else if (lower === "claude") {
    family = "claude";
    rest = "";
  } else if (lower.startsWith("gpt-")) {
    family = "gpt";
    rest = lower.slice(4);
  } else if (/^o[134](?:-|$)/.test(lower)) {
    family = "gpt";
    rest = lower;
  } else if (lower.startsWith("gemini-")) {
    family = "gemini";
    rest = lower.slice(7);
  } else if (lower.startsWith("mai-")) {
    family = "mai";
    rest = lower.slice(4);
  } else if (lower.startsWith("grok-")) {
    family = "grok";
    rest = lower.slice(5);
  } else if (lower.startsWith("kimi-")) {
    family = "kimi";
    rest = lower.slice(5);
  } else {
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
var categoryRankOf = (meta) => meta?.category !== void 0 && Object.hasOwn(CATEGORY_RANK, meta.category) ? CATEGORY_RANK[meta.category] : 99;
var priceRankOf = (meta) => meta?.priceCategory !== void 0 && Object.hasOwn(PRICE_RANK, meta.priceCategory) ? PRICE_RANK[meta.priceCategory] : 99;
var previewRankOf = (meta) => meta?.preview === true ? 1 : 0;
function compareCostDesc(metaA, metaB) {
  const hasA = finiteNonNegative(metaA?.inputPrice);
  const hasB = finiteNonNegative(metaB?.inputPrice);
  return priceRankOf(metaA) - priceRankOf(metaB) || (hasB ? metaB.inputPrice : -1) - (hasA ? metaA.inputPrice : -1);
}
function sortCopilotModels(models, { mode = "config", metadataById, pinnedModels } = {}) {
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
  const familyMaxMajor = /* @__PURE__ */ new Map();
  const lineBestVersion = /* @__PURE__ */ new Map();
  if (resolved === "latest-first") {
    for (const item of decorated) {
      const major = item.parsed.version[0];
      if (major !== void 0) {
        const prev = familyMaxMajor.get(item.parsed.family);
        if (prev === void 0 || major > prev) familyMaxMajor.set(item.parsed.family, major);
      }
      const prevVer = lineBestVersion.get(item.lineKey);
      if (prevVer === void 0 || compareVersionsDesc(item.parsed.version, prevVer) < 0) {
        lineBestVersion.set(item.lineKey, item.parsed.version);
      }
    }
  }
  const isCurrentLatest = (item) => {
    if (resolved !== "latest-first") return false;
    const best = lineBestVersion.get(item.lineKey);
    if (best === void 0 || compareVersionsDesc(item.parsed.version, best) !== 0) return false;
    const maxMajor = familyMaxMajor.get(item.parsed.family);
    if (maxMajor !== void 0 && item.parsed.version[0] !== void 0 && item.parsed.version[0] < maxMajor) {
      return false;
    }
    return true;
  };
  decorated.sort((a, b) => {
    if (a.pin !== void 0 || b.pin !== void 0) {
      if (a.pin === void 0) return 1;
      if (b.pin === void 0) return -1;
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
        const cost = compareCostDesc(a.meta, b.meta);
        if (cost !== 0) return cost;
        const cat = categoryRankOf(a.meta) - categoryRankOf(b.meta);
        if (cat !== 0) return cat;
        const ver = compareVersionsDesc(a.parsed.version, b.parsed.version);
        if (ver !== 0) return ver;
      } else {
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
function arrangePicker(preset, layout) {
  const base = sortCopilotModels(preset, { pinnedModels: layout?.manualOrder });
  const ordered = sortCopilotModels(base, { pinnedModels: layout?.pinnedModels });
  return { base, ordered };
}
function moveModel(ids, from, to, previous = []) {
  const next = [...ids];
  if (from >= 0 && to >= 0 && from < ids.length && to < ids.length) next.splice(to, 0, ...next.splice(from, 1));
  const present = new Set(ids);
  let index = 0;
  const kept = previous.map((id) => present.has(id) ? next[index++] : id);
  return [...kept, ...next.slice(index)];
}

// src/picker-editor.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var pickerCopy = {
  zh: {
    pin: "\u7F6E\u9876",
    unpin: "\u53D6\u6D88\u7F6E\u9876",
    pinned: "\u5DF2\u7F6E\u9876",
    others: "\u5176\u4ED6\u6A21\u578B",
    first: "\u79FB\u5230\u9876\u90E8",
    last: "\u79FB\u5230\u5E95\u90E8",
    position: "\u8C03\u6574\u4F4D\u7F6E",
    moveHint: "\u70B9\u624B\u67C4\u79FB\u5230\u7EC4\u9996\u6216\u7EC4\u5C3E\uFF0C\u4E5F\u53EF\u76F4\u63A5\u62D6\u52A8\u3002",
    pinHint: "\u9884\u8BBE\u4E0D\u6539\u53D8\u7F6E\u9876\u987A\u5E8F\u3002",
    picker: "\u6A21\u578B\u5217\u8868",
    editPicker: "\u7BA1\u7406\u6A21\u578B\u5217\u8868",
    preset: "\u6392\u5E8F\u9884\u8BBE",
    "latest-first": "\u6700\u65B0\u4F18\u5148",
    family: "\u6309\u5BB6\u65CF",
    category: "\u6309\u80FD\u529B",
    config: "\u539F\u59CB\u987A\u5E8F",
    dragHint: "\u7528\u56FE\u9489\u7F6E\u9876\uFF0C\u62D6\u52A8\u624B\u67C4\u6392\u5E8F\uFF0C\u70B9\u51FB\u773C\u775B\u9690\u85CF\u6216\u6062\u590D\u3002",
    customHint: "\u65B0\u6A21\u578B\u6392\u5728\u672B\u5C3E\u3002\u5207\u6362\u9884\u8BBE\u4F1A\u91CD\u6392\u666E\u901A\u6A21\u578B\uFF0C\u4FDD\u7559\u7F6E\u9876\u548C\u9690\u85CF\u3002",
    latestHint: "\u5404\u5BB6\u65CF\u5F53\u524D\u4E00\u4EE3\u7684\u7CFB\u5217\u65B0\u54C1\u4F18\u5148\uFF0C\u65E7\u6B3E\u4FDD\u7559\u5728\u4E0B\u65B9\u3002",
    familyHint: "\u540C\u4E00\u5BB6\u65CF\u7684\u6A21\u578B\u6392\u5728\u4E00\u8D77\uFF0C\u65B0\u7248\u672C\u4F18\u5148\u3002",
    categoryHint: "\u6309\u5F3A\u529B\u3001\u5168\u80FD\u3001\u8F7B\u91CF\u6392\u5217\uFF0C\u540C\u6863\u6309\u5BB6\u65CF\u548C\u7248\u672C\u6392\u5E8F\u3002",
    custom: "\u81EA\u5B9A\u4E49",
    visible: "\u53EF\u89C1",
    up: "\u4E0A\u79FB",
    down: "\u4E0B\u79FB",
    hide: "\u9690\u85CF",
    show: "\u6062\u590D",
    showAll: "\u5168\u90E8\u6062\u590D",
    savePicker: "\u4FDD\u5B58",
    savedPicker: "\u5DF2\u4FDD\u5B58",
    dirtyPicker: "\u672A\u4FDD\u5B58",
    emptyPicker: "\u6B64\u8D26\u53F7\u6682\u65E0\u53EF\u7528\u6A21\u578B\u3002",
    pickerError: "\u65E0\u6CD5\u8BFB\u53D6\u6216\u4FDD\u5B58\u5217\u8868\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\u540E\u91CD\u8BD5\u3002",
    reloadPicker: "\u91CD\u65B0\u52A0\u8F7D",
    drag: "\u62D6\u52A8\u6392\u5E8F"
  },
  en: {
    pin: "Pin",
    unpin: "Unpin",
    pinned: "Pinned",
    others: "Other models",
    first: "Move to top",
    last: "Move to bottom",
    position: "Position",
    moveHint: "Tap a handle to move to the top or bottom, or drag.",
    pinHint: "Presets keep pins in place.",
    picker: "Model picker",
    editPicker: "Manage models",
    preset: "Sort preset",
    "latest-first": "Latest",
    family: "Family",
    category: "Capability",
    config: "Original",
    dragHint: "Pin favorites, drag to reorder or use the eye to hide.",
    customHint: "New models follow your list. Presets keep pins and visibility.",
    latestHint: "Current generation first, then older models.",
    familyHint: "Grouped by family, newest version first.",
    categoryHint: "Powerful, versatile, then lightweight. Grouped by family within each tier.",
    custom: "Custom",
    visible: "visible",
    up: "Move up",
    down: "Move down",
    hide: "Hide",
    show: "Restore",
    showAll: "Show all",
    savePicker: "Save",
    savedPicker: "Saved",
    dirtyPicker: "Unsaved",
    emptyPicker: "No models available for this account.",
    pickerError: "Could not load or save. Reload the list and try again.",
    reloadPicker: "Reload",
    drag: "Drag to reorder"
  }
};
function Icon({ name: name2 }) {
  const path = {
    pin: "M8 3h8l-1 8 4 4v1H5v-1l4-4zM12 16v6",
    up: "M6 15l6-6 6 6",
    down: "M6 9l6 6 6-6",
    right: "M9 6l6 6-6 6",
    eye: "M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    off: "M3 3l18 18M9 5q8-2 13 7l-3 4M5 8l-3 4q6 10 15 6M10 10a3 3 0 0 0 4 4",
    sliders: "M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0"
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { "aria-hidden": "true", width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", children: name2 === "grip" ? [8, 16].flatMap((x) => [5, 12, 19].map((y) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: x, cy: y, r: "1.7", fill: "currentColor", stroke: "none" }, `${x}-${y}`))) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: path[name2] }) });
}
var css = `
.ghc-layout { --accent:var(--dsw-alias-state-business-primary); --muted:var(--dsw-alias-label-secondary); --rule:var(--dsw-alias-border-l2); --wash:color-mix(in srgb,currentColor 5%,transparent); font-size:14px; min-width:0; padding-top:12px; border-top:1px solid var(--rule); display:grid; grid-template-columns:minmax(0,1fr); gap:10px; container-type:inline-size }
.ghc-layout button { font:inherit; color:inherit; border:none; background:transparent; border-radius:8px; padding:0 10px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; min-height:34px; flex:none }
.ghc-layout button:disabled { opacity:.32; cursor:default }
.ghc-layout button:focus-visible { outline:2px solid var(--accent); outline-offset:-2px }
.ghc-layout header,.ghc-layout footer,.ghc-layout .gp-row { display:flex; align-items:center; gap:6px }
.ghc-layout header strong { flex:1; font-size:15px; font-weight:600 }
.ghc-layout .gp-count { font-size:12px; font-variant-numeric:tabular-nums; color:var(--accent); background:color-mix(in srgb,var(--accent) 10%,transparent); padding:3px 9px; border-radius:16px }
.ghc-layout .gp-presets { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); background:var(--wash); border-radius:11px; padding:3px; gap:2px }
.ghc-layout .gp-presets button { color:var(--muted); padding:0 2px; font-weight:500; font-size:13px }
.ghc-layout .gp-presets button[aria-pressed=true] { background:var(--dsw-alias-bg-layer-3); color:var(--accent); box-shadow:0 1px 4px var(--rule),inset 0 0 0 1px var(--rule); font-weight:600 }
.ghc-layout .gp-hint,.ghc-layout [role=status] { font-size:12px; line-height:1.45; color:var(--muted) }
.ghc-layout .gp-list { max-height:min(43vh,390px); overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; border:1px solid var(--rule); border-radius:12px }
.ghc-layout .gp-row { min-height:46px; padding:0 7px 0 0; gap:0; position:relative }
.ghc-layout .gp-row + .gp-row:before { content:''; position:absolute; top:0; left:36px; right:12px; height:1px; background:var(--dsw-alias-border-l1) }
.ghc-layout .gp-row button.gp-grip { width:36px; height:44px; cursor:grab; touch-action:none; user-select:none; color:var(--dsw-alias-label-tertiary) }
.ghc-layout .gp-actions { display:flex; flex-wrap:wrap; gap:4px; background:var(--wash); padding:4px; font-size:12px }
.ghc-layout .gp-actions button { padding:0 7px; gap:4px; color:var(--accent) }
.ghc-layout .gp-name { flex:1; min-width:0; line-height:1.35; padding:7px 3px; overflow-wrap:anywhere; font-weight:500 }
.ghc-layout .gp-row button { width:34px; padding:0; color:var(--muted) }
.ghc-layout .gp-group { padding:7px 12px; color:var(--muted); background:var(--wash); font-size:12px; font-weight:600 }
.ghc-layout .gp-row button[aria-pressed=true],.ghc-layout .gp-group:first-child { color:var(--accent) }
.ghc-layout .gp-row button[aria-pressed=true] svg { fill:currentColor }
.ghc-layout .gp-row[data-muted=true] .gp-name { color:var(--muted); text-decoration:line-through; opacity:.75 }
.ghc-layout .gp-row[data-muted=true] button:last-child,.ghc-layout .gp-reset { color:var(--accent) }
.ghc-layout .gp-row[data-drop=true] { background:color-mix(in srgb,var(--accent) 10%,transparent); box-shadow:inset 0 var(--edge) var(--accent) }
.ghc-layout footer { flex-wrap:wrap; font-size:13px }
.ghc-layout footer .gp-save { background:var(--accent); color:var(--dsw-alias-label-on-color); padding:0 18px; border-radius:18px; font-weight:500 }
.ghc-layout .gp-reset { padding:0 4px; margin-right:10px }
.ghc-layout [data-dirty=true]::before { content:''; display:inline-block; width:6px; height:6px; margin:0 6px 2px 0; background:var(--accent); border-radius:50% }
@media (hover:hover) and (pointer:fine) {
 .ghc-layout .gp-row:not(:hover):not(:focus-within) .gp-arrow { opacity:0 }
 .ghc-layout .gp-row:hover,.ghc-layout button:not(:disabled):not(.gp-save):hover { background:var(--wash) }
 .ghc-layout .gp-row button:not(:disabled):hover { color:var(--accent) }
}
@container (max-width:360px) {
 .ghc-layout .gp-row { font-size:13px; padding-right:3px }
 .ghc-layout .gp-presets button { font-size:12px }
 .ghc-layout .gp-row button.gp-grip { width:31px }
 .ghc-layout footer { gap:3px }
}
`;
function PickerEditor({ accountId, t, busy }) {
  const [open, setOpen] = (0, import_react.useState)(false);
  const [data, setData] = (0, import_react.useState)();
  const [draft, setDraft] = (0, import_react.useState)();
  const [status, setStatus] = (0, import_react.useState)("");
  const [target, setTarget] = (0, import_react.useState)(null);
  const [actions, setActions] = (0, import_react.useState)(null);
  const dragged = (0, import_react.useRef)(false);
  const drag = (0, import_react.useRef)(null);
  const list = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
  }, []);
  const locked = busy || status === "loading";
  const request = async (action) => {
    setStatus("loading");
    try {
      const res = await fetch("/copilot-auth/picker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, accountId, layout: draft, previous: data?.layout })
      });
      if (!res.ok) throw new Error();
      const value = await res.json();
      if (action === "preview") setData(value);
      else setData({ ...data, layout: value.layout });
      setDraft(value.layout);
      setStatus(action === "save" ? "savedPicker" : "");
    } catch {
      setStatus("pickerError");
    }
  };
  if (!open) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ghc-layout", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: css }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        style: { gap: 9, padding: "0 4px" },
        disabled: busy,
        onClick: () => {
          setOpen(true);
          void request("preview");
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "sliders" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { flex: 1, textAlign: "start" }, children: t("editPicker") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "right" })
        ]
      }
    )
  ] });
  const { base, ordered } = arrangePicker(data ? data.presets[draft.modelSort].map((id) => ({ id })) : [], draft);
  const ids = ordered.map((row) => row.id);
  const pins = new Set(draft?.pinnedModels);
  const split = ids.filter((id) => pins.has(id)).length;
  const names = new Map(data?.rows.map((row) => [row.id, row.name || row.id]));
  const hidden = new Set(draft?.hiddenModels);
  const count = ids.filter((id) => !hidden.has(id)).length;
  const dirty = JSON.stringify(draft) !== JSON.stringify(data?.layout);
  const hint = draft?.manualOrder.length ? "customHint" : { "latest-first": "latestHint", family: "familyHint", category: "categoryHint" }[draft?.modelSort] ?? "dragHint";
  function change(patch) {
    setActions(null);
    setDraft({ ...draft, ...patch });
    setStatus("");
  }
  function reveal(id) {
    requestAnimationFrame(() => {
      const row = Array.from(list.current?.children ?? []).find((el) => el.dataset.modelId === id);
      row?.scrollIntoView({ block: "nearest" });
    });
  }
  function move(from, to) {
    if (locked || from === to || !ids[to] || from < split !== to < split) return;
    if (from < split) change({ pinnedModels: moveModel(ids.slice(0, split), from, to, draft.pinnedModels) });
    else {
      const previous = draft.manualOrder.length ? draft.manualOrder : base.map((row) => row.id);
      change({ manualOrder: moveModel(ids.slice(split), from - split, to - split, previous) });
    }
    reveal(ids[from]);
  }
  function togglePin(id) {
    if (pins.has(id)) pins.delete(id);
    else {
      pins.add(id);
      hidden.delete(id);
    }
    change({ pinnedModels: [...pins], hiddenModels: [...hidden] });
    reveal(id);
  }
  function release() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setTarget(null);
  }
  function track() {
    const el = list.current, active = drag.current;
    if (!el || !active) return;
    const box = el.getBoundingClientRect();
    const top = el.querySelector(`[data-picker-index="${active.from < split ? 0 : split}"]`).getBoundingClientRect().top;
    const bottom = el.querySelector(`[data-picker-index="${active.from < split ? split - 1 : ids.length - 1}"]`).getBoundingClientRect().bottom;
    const speed = active.y < box.top + 24 && top < box.top ? -8 : active.y > box.bottom - 24 && bottom > box.bottom ? 8 : 0;
    el.scrollTop += speed;
    const y = Math.min(box.bottom - 2, Math.max(box.top + 2, active.y));
    const row = el.ownerDocument.elementFromPoint(box.left + 12, y)?.closest("[data-picker-index]");
    if (el.contains(row)) {
      const index = Number(row.dataset.pickerIndex);
      active.to = active.from < split ? Math.min(index, split - 1) : Math.max(index, split);
      setTarget(active.to);
    }
    if (speed) active.frame = requestAnimationFrame(track);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "ghc-layout", "aria-label": t("picker"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: css }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "sliders" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("picker") }),
      draft?.manualOrder.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "gp-hint", children: t("custom") }),
      data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "gp-count", children: [
        count,
        " / ",
        ids.length,
        " ",
        t("visible")
      ] })
    ] }),
    data && !ids.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("emptyPicker") }),
    !!ids.length && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "gp-presets", role: "group", "aria-label": t("preset"), children: Object.keys(data.presets).map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          disabled: locked,
          "aria-pressed": !draft.manualOrder.length && draft.modelSort === mode,
          onClick: () => {
            change({ modelSort: mode, manualOrder: [] });
            list.current.scrollTop = 0;
          },
          children: t(mode)
        },
        mode
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "gp-hint", children: [
        t(split && !draft.manualOrder.length ? "pinHint" : hint),
        " ",
        t("moveHint")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: list, className: "gp-list", children: ids.flatMap((id, i) => [
        split > 0 && (i === 0 || i === split) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "gp-group", children: [
          t(i === 0 ? "pinned" : "others"),
          " \xB7 ",
          i === 0 ? split : ids.length - split
        ] }, i === 0 ? "group:pins" : "group:others"),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            className: "gp-row",
            "data-model-id": id,
            "data-picker-index": i,
            "data-muted": hidden.has(id),
            "data-drop": target === i,
            style: { "--edge": i > drag.current?.from ? "-2px" : "2px" },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "gp-grip",
                  title: t("moveHint"),
                  disabled: locked,
                  "aria-expanded": actions === id,
                  "aria-label": `${t("position")} ${names.get(id)}`,
                  onClick: (e) => {
                    if (e.detail && dragged.current) return;
                    setActions(actions === id ? null : id);
                    const row = e.currentTarget.parentElement;
                    requestAnimationFrame(() => row.nextElementSibling?.classList.contains("gp-actions") && row.nextElementSibling.scrollIntoView({ block: "nearest" }));
                  },
                  onKeyDown: (e) => {
                    if (e.key === "Escape" && actions) {
                      e.stopPropagation();
                      setActions(null);
                    }
                  },
                  onPointerDown: (e) => {
                    if (locked || e.button !== 0 || !e.isPrimary) return;
                    dragged.current = false;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = { from: i, to: i, start: e.clientY };
                  },
                  onPointerMove: (e) => {
                    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    if (!dragged.current && Math.abs(e.clientY - drag.current.start) < 5) return;
                    dragged.current = true;
                    setActions(null);
                    cancelAnimationFrame(drag.current.frame);
                    drag.current.y = e.clientY;
                    track();
                  },
                  onPointerUp: () => {
                    const drop = drag.current;
                    release();
                    if (drop && drop.to !== null) move(drop.from, drop.to);
                  },
                  onLostPointerCapture: release,
                  onPointerCancel: release,
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "grip" })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "gp-name", children: names.get(id) }),
              [-1, 1].map((delta) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "gp-arrow",
                  title: t(delta < 0 ? "up" : "down"),
                  "aria-label": `${t(delta < 0 ? "up" : "down")} ${names.get(id)}`,
                  disabled: locked || !ids[i + delta] || pins.has(ids[i + delta]) !== pins.has(id),
                  onClick: () => move(i, i + delta),
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: delta < 0 ? "up" : "down" })
                },
                delta
              )),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  title: t(pins.has(id) ? "unpin" : "pin"),
                  disabled: locked,
                  "aria-pressed": pins.has(id),
                  "aria-label": `${t(pins.has(id) ? "unpin" : "pin")} ${names.get(id)}`,
                  onClick: () => togglePin(id),
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pin" })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  title: t(hidden.has(id) ? "show" : "hide"),
                  disabled: locked || !hidden.has(id) && count === 1,
                  "aria-label": `${t(hidden.has(id) ? "show" : "hide")} ${names.get(id)}`,
                  onClick: () => {
                    if (hidden.has(id)) hidden.delete(id);
                    else hidden.add(id);
                    change({ hiddenModels: [...hidden] });
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: hidden.has(id) ? "off" : "eye" })
                }
              )
            ]
          },
          `model:${id}`
        ),
        actions === id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "gp-actions", role: "group", "aria-label": names.get(id), children: [pins.has(id) ? 0 : split, (pins.has(id) ? split : ids.length) - 1].map((dest, n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", disabled: locked || dest === i, onClick: () => move(i, dest), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: n ? "down" : "up" }),
          t(n ? "last" : "first")
        ] }, n)) }, `actions:${id}`)
      ]) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", { children: [
      hidden.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: locked, className: "gp-reset", onClick: () => change({ hiddenModels: [] }), children: t("showAll") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "status", "data-dirty": dirty && !status, style: { flex: status === "pickerError" ? "1 0 100%" : 1 }, children: status ? t(status) : dirty ? t("dirtyPicker") : "" }),
      status === "pickerError" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => request("preview"), children: t("reloadPicker") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: locked, onClick: () => {
        setActions(null);
        setOpen(false);
        setData(void 0);
        setDraft(void 0);
      }, children: t("cancel") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "gp-save", disabled: locked || !dirty || !count, onClick: () => request("save"), children: t("savePicker") })
    ] })
  ] });
}

// src/usage-summary.mjs
var DAY = 864e5;
function utcMonthProgress(now = Date.now()) {
  const at = now instanceof Date ? now.getTime() : now;
  if (!Number.isFinite(at)) throw new TypeError("Invalid UTC month timestamp");
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) throw new TypeError("Invalid UTC month timestamp");
  const start = /* @__PURE__ */ new Date(0), end = /* @__PURE__ */ new Date(0), year = date.getUTCFullYear(), month = date.getUTCMonth();
  start.setUTCFullYear(year, month, 1);
  end.setUTCFullYear(year, month + 1, 1);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);
  const first = start.getTime(), last = end.getTime();
  if (!Number.isFinite(first) || !Number.isFinite(last) || last <= first) throw new TypeError("Invalid UTC month bounds");
  return {
    key: `${year}-${String(month + 1).padStart(2, "0")}`,
    start: first,
    end: last,
    totalDays: (last - first) / DAY,
    elapsedDays: (at - first) / DAY,
    remainingDays: (last - at) / DAY,
    elapsedPercent: (at - first) / (last - first) * 100
  };
}
function combinedAccountUsage(accounts) {
  const unique = /* @__PURE__ */ new Map();
  for (const account of Array.isArray(accounts) ? accounts : []) {
    if (typeof account?.id === "string" && account.id !== "" && !unique.has(account.id)) unique.set(account.id, account);
  }
  let sum = 0, unknown = 0, unlimited = 0;
  for (const account of unique.values()) {
    if (account.available === false || account.usageError !== void 0) {
      unknown++;
      continue;
    }
    const usage = account.usage;
    if (usage?.unlimited === true) {
      unlimited++;
      continue;
    }
    if (!Number.isFinite(usage?.percentUsed) || usage.percentUsed < 0) {
      unknown++;
      continue;
    }
    sum += usage.percentUsed;
  }
  const count = unique.size;
  return {
    visible: count > 1,
    count,
    used: unknown || unlimited || !Number.isFinite(sum) ? null : Math.round(sum),
    capacity: unlimited ? null : count * 100,
    unknown,
    unlimited
  };
}
var validUsedPercent = (usage) => usage?.unlimited !== true && Number.isFinite(usage?.percentUsed) && usage.percentUsed >= 0 ? usage.percentUsed : null;

// src/client.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var name = "copilot-auth-ui";
var inject = ["slots", "locale"];
var DICTS = {
  en: {
    ...pickerCopy.en,
    nav: "Copilot Accounts",
    title: "Accounts",
    intro: "Projects use the default account for GitHub Copilot unless changed here.",
    addAccount: "Add account",
    optGithub: "GitHub.com",
    optGithubDesc: "Personal and enterprise accounts",
    optGhe: "GitHub Enterprise Cloud",
    optGheDesc: "Accounts on your company's ghe.com domain",
    domainLabel: "Company ghe.com domain",
    domainPlaceholder: "company.ghe.com",
    continue: "Continue",
    cancel: "Cancel",
    defaultBadge: "Default",
    setDefault: "Set as default",
    signOut: "Remove account",
    updateAuth: "Update authorization",
    managePlan: "Manage plan",
    plan: "Plan",
    credits: "AI credits (resets monthly)",
    settingsCreditsReset: "AI credits (resets monthly, next reset {date})",
    settingsUsed: "{percent}% used",
    settingsUsedLegend: "Used quota",
    settingsMonthLegend: "UTC month elapsed {percent}%",
    settingsMonth: "{month} UTC \xB7 {elapsed} days elapsed \xB7 {remaining} days left",
    settingsMonthHint: "UTC calendar reference only; not a billing-cycle or month-end forecast.",
    settingsCompare: "Used {used}% \xB7 UTC month elapsed {time}%",
    settingsCombined: "Combined used {used} / {capacity}",
    settingsCombinedHint: "Sum of account percentages (100% per account), not weighted credits or a shared billing-pool balance.",
    creditsNote: "AI credits are consumed based on model and token usage.",
    resetsOn: "Resets on",
    unlimited: "Unlimited quota",
    noAccounts: "No connected accounts yet. Use \u201CAdd account\u201D to sign in.",
    loading: "\u2026",
    signingIn: "Signing in to",
    signingInDone: "Signed in",
    codeHint: "Open the link below and enter this code to finish signing in:",
    copy: "Copy",
    copied: "Copied \u2713",
    unknown: "Unknown error",
    usageFailed: "Usage unavailable",
    legacyAccount: "GitHub Copilot account",
    menu: "More actions",
    authFailed: "Authorization failed",
    authFailedDesc: "Sign in to {target} using a device code.",
    tryAgain: "Try again",
    errorNetwork: "Network connection failed. Please check your network settings and try again.",
    errorTimeout: "The request timed out. Please try again.",
    errorCancelled: "Sign-in was cancelled.",
    errorDomainMismatch: "The device code link did not match the enterprise domain. Please verify the domain and try again.",
    errorDefault: "Sign-in failed. Please try again.",
    cancelSignIn: "Cancel sign-in",
    signInTimeout: "Sign-in timed out after 5 minutes of inactivity. Please try again.",
    addGithubTitle: "Add GitHub account",
    addGithubDesc: "Authorize with GitHub.com using a device code.",
    addGheDesc: "Authorize with {domain} using a device code.",
    stepCopied: "Code copied to clipboard",
    stepOpened: "Opened {target}",
    stepWaiting: "Waiting for authorization\u2026",
    openSite: "Open {target}",
    copyLink: "Copy link",
    badgeNotSignedIn: "Not signed in",
    badgeClickToSignIn: "Click to sign in",
    badgeSwitchAccount: "Switch account",
    badgeSwitching: "Switching\u2026",
    badgeUsage: "Usage",
    badgeUsed: "used",
    badgeResets: "resets",
    badgeGlobalDefault: "Global default",
    badgeGlobalHint: "Global account only; this is not the account bound to this Session.",
    quotaUsed: "{percent}% used",
    quotaUnknown: "Usage unavailable"
  },
  zh: {
    ...pickerCopy.zh,
    nav: "Copilot \u8D26\u53F7",
    title: "\u8D26\u53F7",
    intro: "\u5BF9\u8BDD\u9ED8\u8BA4\u4F7F\u7528\u6807\u8BB0\u4E3A\u9ED8\u8BA4\u7684 GitHub Copilot \u8D26\u53F7\uFF0C\u53EF\u5728\u6B64\u5207\u6362\u3002",
    addAccount: "\u6DFB\u52A0\u8D26\u53F7",
    optGithub: "GitHub.com",
    optGithubDesc: "\u4E2A\u4EBA\u4E0E\u4F01\u4E1A\u7EC4\u7EC7\u8D26\u53F7",
    optGhe: "GitHub Enterprise Cloud",
    optGheDesc: "\u8D35\u516C\u53F8 ghe.com \u57DF\u540D\u4E0B\u7684\u8D26\u53F7",
    domainLabel: "\u516C\u53F8 ghe.com \u57DF\u540D",
    domainPlaceholder: "company.ghe.com",
    continue: "\u7EE7\u7EED",
    cancel: "\u53D6\u6D88",
    defaultBadge: "\u9ED8\u8BA4",
    setDefault: "\u8BBE\u4E3A\u9ED8\u8BA4",
    signOut: "\u79FB\u9664\u8D26\u53F7",
    updateAuth: "\u66F4\u65B0\u6388\u6743",
    managePlan: "\u7BA1\u7406\u5957\u9910",
    plan: "\u5957\u9910",
    credits: "AI \u989D\u5EA6\uFF08\u6309\u6708\u91CD\u7F6E\uFF09",
    settingsCreditsReset: "AI \u989D\u5EA6\uFF08\u6309\u6708\u91CD\u7F6E\uFF0C\u4E0B\u6B21\u91CD\u7F6E\u65E5\u671F {date}\uFF09",
    settingsUsed: "\u5DF2\u7528 {percent}%",
    settingsUsedLegend: "\u989D\u5EA6\u5DF2\u7528",
    settingsMonthLegend: "UTC \u672C\u6708\u5DF2\u8FC7 {percent}%",
    settingsMonth: "UTC {month} \xB7 \u5DF2\u8FC7 {elapsed} \u5929 \xB7 \u8FD8\u5269 {remaining} \u5929",
    settingsMonthHint: "\u4EC5\u4F5C UTC \u81EA\u7136\u6708\u53C2\u8003\uFF0C\u4E0D\u4EE3\u8868\u8BA1\u8D39\u5468\u671F\u6216\u6708\u5E95\u9884\u6D4B\u3002",
    settingsCompare: "\u989D\u5EA6\u5DF2\u7528 {used}% \xB7 UTC \u672C\u6708\u5DF2\u8FC7 {time}%",
    settingsCombined: "\u5408\u8BA1\u5DF2\u7528 {used} / {capacity}",
    settingsCombinedHint: "\u6BCF\u4E2A\u8D26\u53F7\u6309 100% \u5F52\u4E00\u5316\u540E\u76F8\u52A0\uFF0C\u4E0D\u4EE3\u8868\u52A0\u6743\u989D\u5EA6\u6216\u5171\u4EAB\u8BA1\u8D39\u6C60\u4F59\u989D\u3002",
    creditsNote: "AI \u989D\u5EA6\u6D88\u8017\u53D6\u51B3\u4E8E\u6A21\u578B\u4E0E token \u7528\u91CF\u3002",
    resetsOn: "\u91CD\u7F6E\u65E5\u671F",
    unlimited: "\u4E0D\u9650\u91CF",
    noAccounts: "\u8FD8\u6CA1\u6709\u5DF2\u767B\u5F55\u8D26\u53F7\u3002\u70B9\u300C\u6DFB\u52A0\u8D26\u53F7\u300D\u5F00\u59CB\u767B\u5F55\u3002",
    loading: "\u2026",
    signingIn: "\u6B63\u5728\u767B\u5F55",
    signingInDone: "\u5DF2\u767B\u5F55",
    codeHint: "\u5728\u6D4F\u89C8\u5668\u6253\u5F00\u4E0B\u9762\u7684\u94FE\u63A5\uFF0C\u8F93\u5165\u8FD9\u4E32\u4EE3\u7801\u5B8C\u6210\u6388\u6743\uFF1A",
    copy: "\u590D\u5236",
    copied: "\u5DF2\u590D\u5236 \u2713",
    unknown: "\u672A\u77E5\u9519\u8BEF",
    usageFailed: "\u7528\u91CF\u4E0D\u53EF\u7528",
    legacyAccount: "GitHub Copilot \u8D26\u53F7",
    menu: "\u66F4\u591A\u64CD\u4F5C",
    authFailed: "\u6388\u6743\u5931\u8D25",
    authFailedDesc: "\u4F7F\u7528\u8BBE\u5907\u7801\u6388\u6743\u767B\u5F55 {target}\u3002",
    tryAgain: "\u91CD\u8BD5",
    errorNetwork: "\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u8BBE\u7F6E\u540E\u91CD\u8BD5\u3002",
    errorTimeout: "\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    errorCancelled: "\u767B\u5F55\u5DF2\u53D6\u6D88\u3002",
    errorDomainMismatch: "\u8BBE\u5907\u7801\u94FE\u63A5\u4E0E\u4F01\u4E1A\u57DF\u540D\u4E0D\u5339\u914D\uFF0C\u8BF7\u68C0\u67E5\u57DF\u540D\u540E\u91CD\u8BD5\u3002",
    errorDefault: "\u767B\u5F55\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    cancelSignIn: "\u53D6\u6D88\u767B\u5F55",
    signInTimeout: "\u767B\u5F55\u8D85\u65F6\uFF085 \u5206\u949F\u65E0\u64CD\u4F5C\uFF09\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    addGithubTitle: "\u6DFB\u52A0 GitHub \u8D26\u53F7",
    addGithubDesc: "\u4F7F\u7528\u8BBE\u5907\u7801\u6388\u6743\u767B\u5F55 GitHub.com\u3002",
    addGheDesc: "\u4F7F\u7528\u8BBE\u5907\u7801\u6388\u6743\u767B\u5F55 {domain}\u3002",
    stepCopied: "\u4EE3\u7801\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F",
    stepOpened: "\u5DF2\u6253\u5F00 {target}",
    stepWaiting: "\u7B49\u5F85\u6388\u6743\u4E2D\u2026",
    openSite: "\u6253\u5F00 {target}",
    copyLink: "\u590D\u5236\u94FE\u63A5",
    badgeNotSignedIn: "\u672A\u767B\u5F55",
    badgeClickToSignIn: "\u70B9\u51FB\u767B\u5F55",
    badgeSwitchAccount: "\u5207\u6362\u8D26\u53F7",
    badgeSwitching: "\u5207\u6362\u4E2D\u2026",
    badgeUsage: "\u989D\u5EA6",
    badgeUsed: "\u5DF2\u4F7F\u7528",
    badgeResets: "\u91CD\u7F6E",
    badgeGlobalDefault: "\u5168\u5C40\u9ED8\u8BA4",
    badgeGlobalHint: "\u4EC5\u663E\u793A\u548C\u5207\u6362\u5168\u5C40\u8D26\u53F7\uFF0C\u4E0D\u4EE3\u8868\u5F53\u524D\u4F1A\u8BDD\u7ED1\u5B9A\u8D26\u53F7\u3002",
    quotaUsed: "\u5DF2\u7528 {percent}%",
    quotaUnknown: "\u7528\u91CF\u4E0D\u53EF\u7528"
  }
};
function friendlyError(raw, t) {
  const msg = String(raw ?? "");
  const lower = msg.toLowerCase();
  if (lower.includes("fetch failed") || lower.includes("econnrefused") || lower.includes("network")) {
    return t("errorNetwork");
  }
  if (lower.includes("unexpected token") || lower.includes("is not valid json")) {
    return t("errorNetwork");
  }
  if (lower.includes("timeout") || lower.includes("abort")) {
    return t("errorTimeout");
  }
  if (lower.includes("\u53D6\u6D88")) {
    return t("errorCancelled");
  }
  if (lower.includes("\u4F01\u4E1A\u57DF\u540D\u672A\u751F\u6548") || lower.includes("domain")) {
    return t("errorDomainMismatch");
  }
  return `${t("errorDefault")} (${msg})`;
}
var COPILOT_ICON_SVG = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="flex:none"><path d="M7.998 15.035c-4.562 0-7.873-2.914-7.998-3.749V9.338c.085-.628.677-1.686 1.588-2.065.013-.07.024-.143.036-.218.029-.183.06-.384.126-.612-.201-.508-.254-1.084-.254-1.656 0-.87.128-1.769.693-2.484.579-.733 1.494-1.124 2.724-1.261 1.206-.134 2.262.034 2.944.765.05.053.096.108.139.165.044-.057.094-.112.143-.165.682-.731 1.738-.899 2.944-.765 1.23.137 2.145.528 2.724 1.261.566.715.693 1.614.693 2.484 0 .572-.053 1.148-.254 1.656.066.228.098.429.126.612.924.385 1.522 1.471 1.591 2.095v1.872c0 .766-3.351 3.795-8.002 3.795Zm0-1.485c2.28 0 4.584-1.11 5.002-1.433V7.862l-.023-.116c-.49.21-1.075.291-1.727.291-1.146 0-2.059-.327-2.71-.991A3.222 3.222 0 0 1 8 6.303a3.24 3.24 0 0 1-.544.743c-.65.664-1.563.991-2.71.991-.652 0-1.236-.081-1.727-.291l-.023.116v4.255c.419.323 2.722 1.433 5.002 1.433ZM6.762 2.83c-.193-.206-.637-.413-1.682-.297-1.019.113-1.479.404-1.713.7-.247.312-.369.789-.369 1.554 0 .793.129 1.171.308 1.371.162.181.519.379 1.442.379.853 0 1.339-.235 1.638-.54.315-.322.527-.827.617-1.553.117-.935-.037-1.395-.241-1.614Zm4.155-.297c-1.044-.116-1.488.091-1.681.297-.204.219-.359.679-.242 1.614.091.726.303 1.231.618 1.553.299.305.784.54 1.638.54.922 0 1.28-.198 1.442-.379.179-.2.308-.578.308-1.371 0-.765-.123-1.242-.37-1.554-.233-.296-.693-.587-1.713-.7Z"/><path d="M6.25 9.037a.75.75 0 0 1 .75.75v1.501a.75.75 0 0 1-1.5 0V9.787a.75.75 0 0 1 .75-.75Zm4.25.75v1.501a.75.75 0 0 1-1.5 0V9.787a.75.75 0 0 1 1.5 0Z"/></svg>';
var PLUS_SVG = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style="flex:none;margin-right:6px;vertical-align:middle"><path d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z"/></svg>';
var CHECK_SVG = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="flex:none;color:var(--dsw-alias-state-success-primary, #2ea44f)"><path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"/></svg>';
var GLOBE_SVG = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="flex:none;opacity:0.6"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm5.93-4.26a7.3 7.3 0 0 0-.52.8c-.35.65-.66 1.44-.85 2.34h2.4l.7-2.51a4.53 4.53 0 0 0-1.73-.63Zm2.8-.31-.52 1.87h2.15A6.52 6.52 0 0 0 8 1.55c-.61 0-1.2.09-1.77.25l.7 2.51h2.4c.16-.66.27-1.34.32-2.04a6.53 6.53 0 0 0-1.42-.25Zm-4.86 8.32c.19.9.5 1.69.85 2.34.16.3.34.56.52.8a4.53 4.53 0 0 0 1.73-.63l-.7-2.51h-2.4Zm5.66 2.51c.35-.65.66-1.44.85-2.34.17-.86.26-1.77.26-2.71h-2.4l-.7 2.51c.61.36 1.27.61 1.99.74.01.6.01 1.2 0 1.8Z"/></svg>';
var SPINNER_SVG = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" style="flex:none;animation:copilot-spin 0.8s linear infinite"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="2" stroke-dasharray="28 12" stroke-linecap="round" opacity="0.6"/></svg>';
var SPINNER_STYLE = "<style>@keyframes copilot-spin{to{transform:rotate(360deg)}}</style>";
var CHEVRON_DOWN_SVG = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style="flex:none;margin-left:4px;vertical-align:middle"><path d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z"/></svg>';
function SettingsCopilotIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "svg",
    {
      "aria-hidden": "true",
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "currentColor",
      style: { display: "block", flex: "none" },
      dangerouslySetInnerHTML: { __html: COPILOT_ICON_SVG.replace(/^<svg[^>]*>|<\/svg>$/g, "") }
    }
  );
}
var styles = {
  section: {
    maxWidth: 720,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    fontFamily: "inherit",
    color: "var(--dsw-alias-label-primary, inherit)"
  },
  headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 },
  title: { margin: 0, fontSize: 16, fontWeight: 500, lineHeight: "24px" },
  intro: { margin: 0, fontSize: 14, lineHeight: "22px", opacity: 0.75 },
  button: {
    height: 32,
    padding: "0 14px",
    fontSize: 14,
    borderRadius: 16,
    border: "none",
    cursor: "pointer",
    fontFamily: "inherit"
  },
  primary: { background: "var(--dsw-alias-button-primary-fill, #4c6ef5)", color: "var(--dsw-alias-label-primary-foreground, #fff)" },
  secondary: { background: "transparent", color: "inherit", border: "1px solid currentColor", opacity: 0.8 },
  addButton: {
    height: 32,
    padding: "0 14px",
    fontSize: 14,
    borderRadius: 16,
    cursor: "pointer",
    fontFamily: "inherit",
    background: "transparent",
    color: "inherit",
    border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.45))"
  },
  card: {
    border: "1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4, rgba(128,128,128,0.35)))",
    background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2, transparent))",
    borderRadius: 12,
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 10
  },
  cardTop: { display: "flex", alignItems: "center", gap: 12 },
  avatar: { borderRadius: "50%", flex: "none", objectFit: "cover", background: "var(--dsw-alias-bg-skeleton, rgba(128,128,128,0.25))" },
  avatarFallback: {
    borderRadius: "50%",
    flex: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--dsw-alias-bg-skeleton, rgba(128,128,128,0.25))",
    color: "inherit",
    fontWeight: 600
  },
  who: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 },
  nameRow: { display: "flex", alignItems: "center", gap: 8, minWidth: 0 },
  name: { fontSize: 14, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  badge: {
    flex: "none",
    fontSize: 12,
    lineHeight: "18px",
    padding: "0 8px",
    borderRadius: 9,
    background: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.18))"
  },
  sub: { margin: 0, fontSize: 13, lineHeight: "20px", opacity: 0.7 },
  dots: {
    flex: "none",
    width: 32,
    height: 32,
    borderRadius: "50%",
    border: "none",
    background: "transparent",
    color: "inherit",
    fontSize: 16,
    cursor: "pointer",
    opacity: 0.75
  },
  menu: {
    position: "absolute",
    right: 0,
    top: 36,
    zIndex: 10,
    minWidth: 200,
    padding: 4,
    background: "var(--dsw-specific-menu, var(--dsw-alias-bg-layer-1, #fff))",
    backdropFilter: "var(--dsw-menu-backdrop-filter, none)",
    color: "var(--dsw-alias-label-primary, #1a1a1a)",
    border: 0,
    borderRadius: 10,
    boxShadow: "var(--dsw-elevation-prominent, 0 8px 24px rgba(0,0,0,0.18))",
    display: "flex",
    flexDirection: "column",
    gap: 2
  },
  menuItem: {
    display: "block",
    width: "100%",
    textAlign: "left",
    padding: "8px 10px",
    fontSize: 14,
    border: "none",
    borderRadius: 8,
    background: "transparent",
    color: "inherit",
    cursor: "pointer",
    fontFamily: "inherit"
  },
  menuItemDisabled: { opacity: 0.45, cursor: "default" },
  menuItemDanger: { color: "var(--dsw-alias-state-error-primary, #e03131)" },
  backdrop: { position: "fixed", inset: 0, zIndex: 9, background: "transparent" },
  menuDesc: { fontSize: 12, lineHeight: "18px", opacity: 0.7, marginTop: 2 },
  planBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    paddingTop: 4,
    borderTop: "1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.25))"
  },
  planTitle: { fontSize: 13, lineHeight: "20px", opacity: 0.7 },
  planValue: { fontSize: 14, lineHeight: "22px", fontWeight: 500 },
  creditsRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: 13,
    lineHeight: "20px"
  },
  barTrack: { height: 6, borderRadius: 3, background: "var(--dsw-alias-border-l2, rgba(128,128,128,0.25))", overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3, background: "var(--dsw-alias-state-business-primary, #4c6ef5)" },
  muted: { margin: 0, fontSize: 12, lineHeight: "18px", opacity: 0.6 },
  codeHint: { margin: 0, fontSize: 13, lineHeight: "20px", opacity: 0.85 },
  codeRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  code: { fontSize: 24, fontWeight: 700, letterSpacing: 2, fontVariantNumeric: "tabular-nums" },
  link: { fontSize: 13, color: "var(--dsw-alias-link, #4c6ef5)" },
  error: { margin: 0, fontSize: 13, lineHeight: "20px", color: "var(--dsw-alias-state-error-primary, #e03131)" },
  // 错误卡片（参考 GitHub Copilot desktop Authorization failed 样式）
  errorCard: {
    border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.35))",
    borderRadius: 12,
    padding: "16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: 14
  },
  errorCardTitle: { margin: 0, fontSize: 16, fontWeight: 600, lineHeight: "24px" },
  errorCardDesc: { margin: 0, fontSize: 14, lineHeight: "22px", opacity: 0.7 },
  alertBox: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    padding: "10px 14px",
    borderRadius: 8,
    background: "var(--dsw-alias-code-diff-deleted, #FEF2F2)",
    border: "1px solid var(--dsw-alias-state-error-primary, #FECACA)",
    color: "var(--dsw-alias-state-error-primary, #991B1B)",
    fontSize: 13,
    lineHeight: "20px"
  },
  alertIcon: {
    flex: "none",
    width: 16,
    height: 16,
    borderRadius: "50%",
    background: "var(--dsw-alias-state-error-primary, #DC2626)",
    color: "var(--dsw-alias-label-on-color, #fff)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 11,
    fontWeight: 700,
    marginTop: 2
  },
  errorActions: { display: "flex", alignItems: "center", gap: 10 },
  input: {
    flex: 1,
    minWidth: 180,
    height: 32,
    padding: "0 10px",
    fontSize: 14,
    borderRadius: 8,
    border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.45))",
    background: "transparent",
    color: "inherit",
    fontFamily: "inherit"
  }
};
function useAvatarRecovery(id, src, onRecovered) {
  const controllerRef = (0, import_react2.useRef)(null);
  if (controllerRef.current === null) controllerRef.current = createAvatarRecovery();
  const controller = controllerRef.current;
  controller.configure(id, src);
  const callbackRef = (0, import_react2.useRef)(onRecovered);
  callbackRef.current = onRecovered;
  const [, rerender] = (0, import_react2.useState)(0);
  (0, import_react2.useEffect)(() => {
    const unsubscribe = controller.subscribe(() => rerender((value) => value + 1));
    controller.mount();
    rerender((value) => value + 1);
    return () => {
      unsubscribe();
      controller.unmount();
    };
  }, [controller]);
  const state = controller.snapshot();
  return { ...state, onError: () => {
    void controller.fail(state.revision, () => callbackRef.current?.());
  } };
}
function Avatar({ id, src, name: name2, size = 36, onRecovered }) {
  const image = useAvatarRecovery(id, src, onRecovered);
  const initial = (name2 ?? "?").trim().charAt(0).toUpperCase() || "?";
  if (!image.source || image.failed) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { ...styles.avatarFallback, width: size, height: size, fontSize: Math.round(size * 0.45) }, children: initial });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "img",
    {
      src: image.source,
      alt: "",
      width: size,
      height: size,
      style: styles.avatar,
      referrerPolicy: "no-referrer",
      onError: image.onError
    },
    image.revision
  );
}
function usedQuota(usage) {
  if (usage?.unlimited === true) return { kind: "unlimited", percent: null, high: false };
  const percent = usage?.percentUsed;
  if (!Number.isFinite(percent) || percent < 0) return { kind: "unknown", percent: null, high: false };
  const rounded = Math.round(percent);
  return { kind: "percent", percent, rounded, high: rounded > 80, fill: Math.min(100, percent) };
}
function quotaText(quota, t) {
  return quota.kind === "percent" ? t("quotaUsed").replace("{percent}", String(quota.rounded)) : quota.kind === "unlimited" ? t("unlimited") : t("quotaUnknown");
}
function SettingsUsageSummary({ accounts, month, t }) {
  const combined = combinedAccountUsage(accounts);
  const label = t("settingsMonth").replace("{month}", month.key).replace("{elapsed}", month.elapsedDays.toFixed(1)).replace("{remaining}", month.remainingDays.toFixed(1));
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 5 }, children: [
    combined.visible && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-combined-usage": true, title: t("settingsCombinedHint"), style: { fontSize: 13, fontWeight: 500, fontVariantNumeric: "tabular-nums" }, children: t("settingsCombined").replace("{used}", combined.used === null ? "\u2014" : `${combined.used}%`).replace("{capacity}", combined.capacity === null ? "\u221E" : `${combined.capacity}%`) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-usage-month": true, title: t("settingsMonthHint"), style: styles.muted, children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { "data-usage-legend": true, style: { ...styles.muted, display: "flex", flexWrap: "wrap", gap: 12 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 5 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { "aria-hidden": "true", style: { width: 7, height: 7, borderRadius: "50%", background: "var(--dsw-alias-state-business-primary, #4c6ef5)" } }),
        t("settingsUsedLegend")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 5 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { "aria-hidden": "true", style: { width: 7, height: 7, background: "var(--dsw-alias-state-warn-primary, #d9a441)", transform: "rotate(45deg)" } }),
        t("settingsMonthLegend").replace("{percent}", month.elapsedPercent.toFixed(1))
      ] })
    ] })
  ] });
}
function UsageBlock({ t, plan, usage, usageError, month = utcMonthProgress() }) {
  if (usageError) return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { style: styles.muted, children: [
    t("usageFailed"),
    "\uFF1A",
    usageError
  ] });
  if (!plan && !usage) return null;
  const percent = validUsedPercent(usage);
  const resets = typeof usage?.resets === "string" && usage.resets !== "";
  const title = resets ? t("settingsCreditsReset").replace("{date}", usage.resets) : t("credits");
  const comparison = t("settingsCompare").replace("{used}", percent === null ? "\u2014" : percent.toFixed(1)).replace("{time}", month.elapsedPercent.toFixed(1));
  const marker = { position: "absolute", top: "50%", transform: "translate(-50%, -50%)", border: "1px solid var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2, #fff))" };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.planBlock, children: [
    plan !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "baseline", gap: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.planTitle, children: t("plan") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.planValue, children: plan })
    ] }),
    (usage || resets) && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { ...styles.creditsRow, gap: 12 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { flex: "none", fontVariantNumeric: "tabular-nums" }, children: usage?.unlimited === true ? t("unlimited") : percent === null ? "\u2014" : t("settingsUsed").replace("{percent}", String(Math.round(percent))) })
    ] }),
    percent !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { "data-usage-track": true, role: "img", "aria-label": comparison, title: comparison, style: { ...styles.barTrack, position: "relative", overflow: "visible", margin: "5px 0" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { ...styles.barFill, borderRadius: "inherit", width: `${Math.min(100, percent)}%`, opacity: 0.55 } }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "data-usage-marker": true, style: { ...marker, left: `${Math.min(100, percent)}%`, width: 9, height: 9, borderRadius: "50%", background: "var(--dsw-alias-state-business-primary, #4c6ef5)", zIndex: 2 } }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "data-month-marker": true, style: { ...marker, left: `${month.elapsedPercent}%`, width: 8, height: 8, background: "var(--dsw-alias-state-warn-primary, #d9a441)", transform: "translate(-50%, -50%) rotate(45deg)" } })
    ] })
  ] });
}
function AccountCard({ t, account, month, busy, menuOpen, onToggleMenu, onActivate, onLogout, onUpdateAuth, onManagePlan, onAvatarRecovered }) {
  const title = account.name ?? account.login ?? t("legacyAccount");
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.card, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.cardTop, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Avatar, { id: account.id, src: account.avatarUrl, name: account.name ?? account.login, onRecovered: onAvatarRecovered }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.who, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.nameRow, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.name, children: title }),
          account.active && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.badge, children: t("defaultBadge") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.sub, children: [account.login, account.domain].filter(Boolean).join(" \xB7 ") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { position: "relative", flex: "none" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: styles.dots, "aria-label": t("menu"), onClick: onToggleMenu, children: "\u2026" }),
        menuOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.menu, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              style: { ...styles.menuItem, ...account.active || busy ? styles.menuItemDisabled : null },
              disabled: account.active || busy,
              onClick: onActivate,
              children: t("setDefault")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              style: { ...styles.menuItem, ...busy ? styles.menuItemDisabled : null },
              disabled: busy,
              onClick: onUpdateAuth,
              children: t("updateAuth")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              style: { ...styles.menuItem, ...busy ? styles.menuItemDisabled : null },
              disabled: busy,
              onClick: onManagePlan,
              children: t("managePlan")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              style: { ...styles.menuItem, ...styles.menuItemDanger, ...busy ? styles.menuItemDisabled : null },
              disabled: busy,
              onClick: onLogout,
              children: t("signOut")
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(UsageBlock, { t, month, plan: account.plan, usage: account.usage, usageError: account.usageError }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PickerEditor, { accountId: account.id, t, busy })
  ] });
}
function CopilotSection({ t = (key) => DICTS.en[key] ?? key }) {
  const [now, setNow] = (0, import_react2.useState)(() => Date.now());
  (0, import_react2.useEffect)(() => {
    const clock = setInterval(() => setNow(Date.now()), 6e4);
    return () => clearInterval(clock);
  }, []);
  const month = utcMonthProgress(now);
  const [accounts, setAccounts] = (0, import_react2.useState)(null);
  const [signing, setSigning] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)(void 0);
  const [syncError, setSyncError] = (0, import_react2.useState)(void 0);
  const [copied, setCopied] = (0, import_react2.useState)(false);
  const [linkCopied, setLinkCopied] = (0, import_react2.useState)(false);
  const [linkOpened, setLinkOpened] = (0, import_react2.useState)(false);
  const [addOpen, setAddOpen] = (0, import_react2.useState)(false);
  const [enterpriseStep, setEnterpriseStep] = (0, import_react2.useState)(false);
  const [domain, setDomain] = (0, import_react2.useState)("");
  const [menuFor, setMenuFor] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [lastStart, setLastStart] = (0, import_react2.useState)(null);
  const [countdown, setCountdown] = (0, import_react2.useState)(0);
  const timer = (0, import_react2.useRef)(null);
  const timeoutTimer = (0, import_react2.useRef)(null);
  const stopTimers = () => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    if (timeoutTimer.current) {
      clearInterval(timeoutTimer.current);
      timeoutTimer.current = null;
    }
  };
  const startTimeout = () => {
    if (timeoutTimer.current) clearInterval(timeoutTimer.current);
    setCountdown(300);
    timeoutTimer.current = setInterval(() => {
      setCountdown((n) => {
        if (n <= 1) {
          if (timeoutTimer.current) {
            clearInterval(timeoutTimer.current);
            timeoutTimer.current = null;
          }
          if (timer.current) {
            clearInterval(timer.current);
            timer.current = null;
          }
          fetch("/copilot-auth/cancel", { method: "POST" }).catch(() => {
          });
          setSigning(null);
          setError(t("signInTimeout"));
          return 0;
        }
        return n - 1;
      });
    }, 1e3);
  };
  const cancelSignIn = () => {
    stopTimers();
    fetch("/copilot-auth/cancel", { method: "POST" }).catch(() => {
    });
    setSigning(null);
    setLastStart(null);
    setCountdown(0);
    setError(void 0);
  };
  const refreshAccounts = async () => {
    try {
      const d = await fetch("/copilot-auth/accounts").then((r) => r.json());
      setAccounts(Array.isArray(d.accounts) ? d.accounts : []);
      setSyncError(d.syncError);
    } catch {
      if (accounts === null) setAccounts([]);
    }
  };
  (0, import_react2.useEffect)(() => {
    let alive = true;
    fetch("/copilot-auth/state").then((r) => r.json()).then((s) => {
      if (!alive) return;
      if (s.status === "running") {
        setSigning(s);
        poll();
      } else if (s.status === "failed") {
        setError(s.error ?? t("unknown"));
      }
    }).catch(() => {
    });
    refreshAccounts();
    return () => {
      alive = false;
      stopTimers();
    };
  }, []);
  const poll = () => {
    if (timer.current) clearInterval(timer.current);
    startTimeout();
    const tick = () => {
      fetch("/copilot-auth/state").then((r) => r.json()).then((s) => {
        if (s.status === "running") {
          setSigning(s);
          return;
        }
        stopTimers();
        setSigning(null);
        if (s.status === "authorized") {
          setCopied(false);
          setLastStart(null);
          setError(void 0);
          setCountdown(0);
          refreshAccounts();
        } else {
          setError(s.error ?? t("unknown"));
        }
      }).catch(() => {
      });
    };
    tick();
    timer.current = setInterval(tick, 1e3);
  };
  const start = async (kind, domainValue) => {
    setAddOpen(false);
    setEnterpriseStep(false);
    setError(void 0);
    setCopied(false);
    setLinkCopied(false);
    setLinkOpened(false);
    setLastStart({ kind, domain: domainValue });
    try {
      const res = await fetch("/copilot-auth/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, domain: domainValue })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error ?? `HTTP ${res.status}`);
        return;
      }
      setSigning({ status: "running", notices: [], kind, domain: domainValue });
      poll();
    } catch (err) {
      setError(String(err?.message ?? err));
    }
  };
  const retry = () => {
    if (lastStart === null) return;
    start(lastStart.kind, lastStart.domain);
  };
  const cancelError = () => {
    setError(void 0);
    setLastStart(null);
  };
  const activate = async (id) => {
    if (typeof id !== "string" || id === "") return;
    setMenuFor(null);
    setBusy(true);
    try {
      const res = await fetch("/copilot-auth/activate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error ?? `HTTP ${res.status}`);
      }
    } catch (err) {
      setError(String(err?.message ?? err));
    }
    await refreshAccounts();
    setBusy(false);
  };
  const logout = async (id) => {
    if (typeof id !== "string" || id === "") return;
    setMenuFor(null);
    setBusy(true);
    try {
      const res = await fetch("/copilot-auth/logout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error ?? `HTTP ${res.status}`);
      }
    } catch (err) {
      setError(String(err?.message ?? err));
    }
    await refreshAccounts();
    setBusy(false);
  };
  const updateAuth = async (account) => {
    setMenuFor(null);
    const kind = account.domain === "github.com" ? "github.com" : "ghe.com";
    const domainValue = account.domain === "github.com" ? void 0 : account.domain;
    await start(kind, domainValue);
  };
  const managePlan = (account) => {
    setMenuFor(null);
    const base = account.domain === "github.com" ? "https://github.com" : `https://${account.domain}`;
    window.open(`${base}/settings/copilot`, "_blank", "noopener");
  };
  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2e3);
    } catch {
    }
  };
  const openSite = async (url) => {
    if (!url) return;
    try {
      const r = await fetch("/copilot-auth/open", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url })
      });
      if (r.ok) setLinkOpened(true);
    } catch {
    }
  };
  const copyLinkUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2e3);
    } catch {
    }
  };
  const closeMenus = () => {
    setAddOpen(false);
    setMenuFor(null);
  };
  const codeNotice = signing ? [...signing.notices ?? []].reverse().find((n) => n && typeof n.code === "string" && n.code !== "") : void 0;
  const codeUrl = codeNotice?.url;
  const autoOpenedRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    if (!codeUrl || !codeNotice?.code || autoOpenedRef.current === codeNotice.code) return;
    autoOpenedRef.current = codeNotice.code;
    setLinkOpened(false);
    void openSite(codeUrl);
  }, [codeUrl, codeNotice?.code]);
  const signInTarget = signing?.kind === "ghe.com" && signing?.domain ? `${t("optGhe")}\uFF08${signing.domain}\uFF09` : t("optGithub");
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.section, children: [
    (addOpen || menuFor !== null) && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: styles.backdrop, onClick: closeMenus }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.headerRow, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { style: styles.title, children: t("title") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { position: "relative", flex: "none" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", style: styles.addButton, onClick: () => {
          setMenuFor(null);
          setAddOpen((v) => !v);
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: PLUS_SVG } }),
          t("addAccount"),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: CHEVRON_DOWN_SVG } })
        ] }),
        addOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.menu, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", style: styles.menuItem, onClick: () => start("github.com"), children: [
            t("optGithub"),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: styles.menuDesc, children: t("optGithubDesc") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              style: styles.menuItem,
              onClick: () => {
                setAddOpen(false);
                setEnterpriseStep(true);
              },
              children: [
                t("optGhe"),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: styles.menuDesc, children: t("optGheDesc") })
              ]
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.intro, children: t("intro") }),
    enterpriseStep && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.card, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { style: styles.sub, htmlFor: "ghc-domain", children: t("domainLabel") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.codeRow, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            id: "ghc-domain",
            style: styles.input,
            placeholder: t("domainPlaceholder"),
            value: domain,
            onChange: (e) => setDomain(e.target.value)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            style: { ...styles.button, ...styles.primary },
            disabled: domain.trim() === "",
            onClick: () => start("ghe.com", domain.trim()),
            children: t("continue")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: { ...styles.button, ...styles.secondary }, onClick: () => setEnterpriseStep(false), children: t("cancel") })
      ] })
    ] }),
    signing?.status === "running" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.card, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: SPINNER_STYLE } }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h4", { style: { ...styles.title, fontSize: 16 }, children: t("addGithubTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: { ...styles.intro, marginTop: 4 }, children: (signing.domain && signing.domain !== "github.com" ? t("addGheDesc") : t("addGithubDesc")).replace("{domain}", signing.domain).replace("{target}", signing.domain ?? t("optGithub")) })
      ] }),
      codeNotice && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { ...styles.codeRow, cursor: "pointer" }, onClick: () => copyCode(codeNotice.code), role: "button", tabIndex: 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.code, children: codeNotice.code }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: copied ? CHECK_SVG : '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" style="flex:none;opacity:0.5"><rect x="5" y="5" width="9" height="9" rx="2"/><rect x="2" y="2" width="9" height="9" rx="2"/></svg>' } })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, lineHeight: "20px", opacity: copied ? 1 : 0.5 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: copied ? CHECK_SVG : '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="flex:none;opacity:0.4"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>' } }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("stepCopied") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, lineHeight: "20px", opacity: linkOpened ? 1 : 0.5 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: linkOpened ? CHECK_SVG : GLOBE_SVG } }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("stepOpened").replace("{target}", signing.domain ?? t("optGithub")) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, lineHeight: "20px" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: SPINNER_SVG } }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("stepWaiting") }),
          countdown > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { opacity: 0.4, fontSize: 12 }, children: [
            "(",
            Math.floor(countdown / 60),
            ":",
            String(countdown % 60).padStart(2, "0"),
            ")"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
        codeUrl && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            style: { ...styles.button, ...styles.primary },
            onClick: () => openSite(codeUrl),
            children: t("openSite").replace("{target}", signing.domain ?? t("optGithub"))
          }
        ),
        codeUrl && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: { ...styles.button, ...styles.secondary }, onClick: () => copyLinkUrl(codeUrl), children: linkCopied ? t("copied") : t("copyLink") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: { ...styles.button, ...styles.secondary, opacity: 0.7 }, onClick: cancelSignIn, children: t("cancelSignIn") }) })
    ] }),
    error && lastStart !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.errorCard, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h4", { style: styles.errorCardTitle, children: t("authFailed") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.errorCardDesc, children: t("authFailedDesc").replace(
        "{target}",
        lastStart.kind === "ghe.com" && lastStart.domain ? lastStart.domain : t("optGithub")
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.alertBox, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles.alertIcon, children: "!" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: friendlyError(error, t) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles.errorActions, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: { ...styles.button, ...styles.secondary }, onClick: cancelError, children: t("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", style: { ...styles.button, ...styles.primary }, onClick: retry, children: t("tryAgain") })
      ] })
    ] }),
    error && lastStart === null && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.error, children: error }),
    accounts?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SettingsUsageSummary, { accounts, month, t }),
    accounts === null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.sub, children: t("loading") }) : accounts.length === 0 && signing === null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.sub, children: t("noAccounts") }) : accounts.map((account) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      AccountCard,
      {
        t,
        account,
        month,
        busy,
        menuOpen: menuFor !== null && menuFor === account.id,
        onToggleMenu: () => setMenuFor((v) => v === account.id ? null : account.id),
        onActivate: () => activate(account.id),
        onLogout: () => logout(account.id),
        onUpdateAuth: () => updateAuth(account),
        onManagePlan: () => managePlan(account),
        onAvatarRecovered: refreshAccounts
      },
      account.id
    )),
    accounts?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles.muted, children: t("creditsNote") }),
    syncError && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { style: styles.muted, children: [
      "sync: ",
      syncError
    ] })
  ] });
}
var BADGE_COPILOT_SVG = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="flex:none"><path d="M7.998 15.035c-4.562 0-7.873-2.914-7.998-3.749V9.338c.085-.628.677-1.686 1.588-2.065.013-.07.024-.143.036-.218.029-.183.06-.384.126-.612-.201-.508-.254-1.084-.254-1.656 0-.87.128-1.769.693-2.484.579-.733 1.494-1.124 2.724-1.261 1.206-.134 2.262.034 2.944.765.05.053.096.108.139.165.044-.057.094-.112.143-.165.682-.731 1.738-.899 2.944-.765 1.23.137 2.145.528 2.724 1.261.566.715.693 1.614.693 2.484 0 .572-.053 1.148-.254 1.656.066.228.098.429.126.612.924.385 1.522 1.471 1.591 2.095v1.872c0 .766-3.351 3.795-8.002 3.795Zm0-1.485c2.28 0 4.584-1.11 5.002-1.433V7.862l-.023-.116c-.49.21-1.075.291-1.727.291-1.146 0-2.059-.327-2.71-.991A3.222 3.222 0 0 1 8 6.303a3.24 3.24 0 0 1-.544.743c-.65.664-1.563.991-2.71.991-.652 0-1.236-.081-1.727-.291l-.023.116v4.255c.419.323 2.722 1.433 5.002 1.433ZM6.762 2.83c-.193-.206-.637-.413-1.682-.297-1.019.113-1.479.404-1.713.7-.247.312-.369.789-.369 1.554 0 .793.129 1.171.308 1.371.162.181.519.379 1.442.379.853 0 1.339-.235 1.638-.54.315-.322.527-.827.617-1.553.117-.935-.037-1.395-.241-1.614Zm4.155-.297c-1.044-.116-1.488.091-1.681.297-.204.219-.358.679-.242 1.614.091.726.303 1.231.618 1.553.299.305.784.54 1.638.54.922 0 1.28-.198 1.442-.379.179-.2.308-.578.308-1.371 0-.765-.123-1.242-.37-1.554-.233-.296-.693-.587-1.713-.7Z"/><path d="M6.25 9.037a.75.75 0 0 1 .75.75v1.501a.75.75 0 0 1-1.5 0V9.787a.75.75 0 0 1 .75-.75Zm4.25.75v1.501a.75.75 0 0 1-1.5 0V9.787a.75.75 0 0 1 1.5 0Z"/></svg>';
async function openCopilotSettings() {
  const isVisible = (el) => {
    if (el.closest('[aria-hidden="true"], [hidden], [inert]')) return false;
    const computed = el.ownerDocument?.defaultView?.getComputedStyle(el);
    if (computed?.visibility === "hidden" || computed?.visibility === "collapse" || computed?.display === "none") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const waitFor = (check, timeout) => new Promise((resolve) => {
    const existing = check();
    if (existing) {
      resolve(existing);
      return;
    }
    const finish = (value) => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(value);
    };
    const observer = new MutationObserver(() => {
      const el = check();
      if (el) finish(el);
    });
    const timer = setTimeout(() => finish(null), timeout);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  });
  const findPanel = () => Array.from(document.querySelectorAll('[data-shortcut-modal="settings"][role="dialog"]')).find(isVisible);
  const findSection = () => Array.from(findPanel()?.querySelectorAll("nav button") ?? []).find((button) => {
    const label = (button.textContent ?? "").trim().toLowerCase();
    return isVisible(button) && (label === DICTS.en.nav.toLowerCase() || label === DICTS.zh.nav.toLowerCase());
  });
  try {
    if (!findPanel()) {
      const accountMenu = Array.from(document.querySelectorAll('button[aria-haspopup="menu"]')).find((button) => {
        const label = button.getAttribute("aria-label");
        return isVisible(button) && (label === "\u8D26\u53F7\u83DC\u5355" || label === "Account menu");
      });
      if (!accountMenu) {
        console.warn("[copilot-auth] account-menu button not found");
        return;
      }
      if (accountMenu.getAttribute("aria-expanded") !== "true") accountMenu.click();
      const settingsItem = await waitFor(() => {
        const candidates = document.querySelectorAll('[role="menu"] [role="menuitem"]');
        for (const item of candidates) {
          const label = (item.textContent ?? "").trim();
          if (isVisible(item) && (label.startsWith("\u8BBE\u7F6E") || label.startsWith("Settings"))) return item;
        }
        return null;
      }, 2500);
      if (!settingsItem) {
        console.warn("[copilot-auth] Settings menu item not found");
        return;
      }
      settingsItem.click();
    }
    const target = await waitFor(findSection, 5e3);
    if (target) target.click();
    else console.warn("[copilot-auth] Copilot accounts settings section not found");
  } catch (err) {
    console.warn("[copilot-auth] openCopilotSettings error:", err);
  }
}
function AccountAvatar({ id, url, login, size = 18, onRecovered }) {
  const image = useAvatarRecovery(id, url, onRecovered);
  const box = {
    width: size,
    height: size,
    borderRadius: "50%",
    flex: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    background: "var(--dsw-alias-bg-skeleton, #adb5bd)"
  };
  if (image.source && !image.failed) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: box, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "img",
      {
        src: image.source,
        alt: "",
        referrerPolicy: "no-referrer",
        onError: image.onError,
        style: { width: "100%", height: "100%", objectFit: "cover", display: "block", borderRadius: "50%" }
      },
      image.revision
    ) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { ...box, fontSize: Math.round(size * 0.55), color: "var(--dsw-alias-label-primary, #fff)", fontWeight: 600 }, children: (login ?? "?")[0]?.toUpperCase() ?? "?" });
}
function CopilotBadge({ t = (k) => DICTS.en[k] ?? k }) {
  const [whoami, setWhoami] = (0, import_react2.useState)(null);
  const [accounts, setAccounts] = (0, import_react2.useState)(null);
  const [open, setOpen] = (0, import_react2.useState)(false);
  const [switching, setSwitching] = (0, import_react2.useState)(null);
  const timer = (0, import_react2.useRef)(null);
  const badgeRef = (0, import_react2.useRef)(null);
  const refresh = () => {
    fetch("/copilot-auth/whoami").then((r) => r.json()).then((d) => setWhoami(d)).catch(() => {
    });
    fetch("/copilot-auth/accounts").then((r) => r.json()).then((d) => setAccounts(d?.accounts ?? [])).catch(() => {
    });
  };
  (0, import_react2.useEffect)(() => {
    refresh();
    timer.current = setInterval(refresh, 3e4);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);
  const switchAccount = async (id) => {
    if (typeof id !== "string" || id === "") return;
    setOpen(false);
    setSwitching(id);
    try {
      await fetch("/copilot-auth/activate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id })
      });
      refresh();
    } catch {
    }
    setSwitching(null);
  };
  const badgeOpacity = whoami?.configured ? 1 : 0.5;
  const quota = usedQuota({ percentUsed: whoami?.usagePercent, unlimited: whoami?.usageUnlimited });
  const usageLabel = quotaText(quota, t);
  if (!whoami) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "copilot-badge", style: { opacity: badgeOpacity }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: BADGE_COPILOT_SVG } }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "copilot-badge-label", style: { opacity: 0.4 }, children: "\u2026" })
    ] });
  }
  if (!whoami.configured) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "span",
      {
        className: "copilot-badge",
        title: t("badgeClickToSignIn"),
        onClick: () => openCopilotSettings(),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: BADGE_COPILOT_SVG } }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "copilot-badge-label", children: t("badgeNotSignedIn") })
        ]
      }
    );
  }
  const badgeTitle = [
    t("badgeGlobalHint"),
    whoami.login,
    usageLabel
  ].filter(Boolean).join(" \xB7 ") || void 0;
  const badgeRect = badgeRef.current?.getBoundingClientRect();
  const popupStyle = badgeRect ? {
    position: "fixed",
    left: badgeRect.left,
    bottom: window.innerHeight - badgeRect.top + 4,
    background: "var(--dsw-specific-menu, var(--dsw-alias-bg-base, var(--background, #fff)))",
    backdropFilter: "var(--dsw-menu-backdrop-filter, none)",
    color: "var(--dsw-alias-label-secondary, var(--foreground, #1a1a1a))",
    "--dsw-elevation-stroke-color": "var(--dsw-alias-border-l1, rgba(128,128,128,0.1))",
    border: 0,
    borderRadius: "var(--dsw-radius-lg, 16px)",
    boxShadow: "var(--dsw-elevation-prominent, 0 4px 12px rgba(0,0,0,0.15))",
    padding: 0,
    width: "max-content",
    minWidth: "min(300px, calc(100vw - 24px))",
    maxWidth: "min(440px, calc(100vw - 24px))",
    zIndex: 100001,
    fontSize: 12,
    lineHeight: "18px",
    overflow: "hidden"
  } : null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { position: "relative", flex: "none" }, ref: badgeRef, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "copilot-badge", title: badgeTitle, onClick: () => setOpen((v) => !v), children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { dangerouslySetInnerHTML: { __html: BADGE_COPILOT_SVG } }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("badgeGlobalDefault") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "copilot-badge-label", style: quota.high ? { color: "var(--dsw-alias-state-error-primary, #e03131)" } : void 0, children: usageLabel })
    ] }),
    open && (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { position: "fixed", inset: 0, zIndex: 1e5 }, onClick: () => setOpen(false) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { role: "dialog", "aria-label": t("nav"), style: popupStyle, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 16px",
            borderBottom: "0.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.15))"
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 12, fontWeight: 500, color: "var(--dsw-alias-label-primary, inherit)" }, children: whoami.plan ?? "Copilot" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                title: t("nav"),
                style: {
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: 4,
                  borderRadius: 4,
                  color: "var(--dsw-alias-label-secondary, currentColor)",
                  opacity: 0.65,
                  display: "inline-flex",
                  alignItems: "center",
                  lineHeight: 0
                },
                onClick: (e) => {
                  e.stopPropagation();
                  setOpen(false);
                  openCopilotSettings();
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "12", cy: "12", r: "3" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" })
                ] })
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { padding: "10px 16px" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { color: "var(--dsw-alias-label-tertiary, inherit)" }, children: t("badgeUsage") }),
              whoami.usageResetDate && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                t("badgeResets"),
                " ",
                whoami.usageResetDate
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { display: "flex", alignItems: "baseline", gap: 4, marginBottom: 6 }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 20, fontWeight: 700 }, children: usageLabel }) }),
            quota.kind === "percent" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "img", "aria-label": usageLabel, style: { height: 4, background: "var(--dsw-alias-border-l2, rgba(128,128,128,0.2))", borderRadius: 2, overflow: "hidden" }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: {
              height: "100%",
              width: `${quota.fill}%`,
              background: quota.high ? "var(--dsw-alias-state-error-primary, #e03131)" : "var(--dsw-alias-state-business-primary, #4c6ef5)",
              borderRadius: 2
            } }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            borderTop: whoami.usagePercent !== null && whoami.usagePercent !== void 0 ? "none" : "0.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.15))"
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AccountAvatar, { id: whoami.id, url: whoami.avatarUrl, login: whoami.login, size: 18, onRecovered: refresh }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: {
              fontSize: 12,
              flex: "1 1 auto",
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }, children: whoami.login ?? "\u2014" })
          ] }),
          accounts && accounts.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { borderTop: "0.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.15))", padding: "4px 0" }, children: accounts.map((acc) => {
            const active = acc.active;
            const label = `${acc.domain}/${acc.login ?? acc.name ?? t("legacyAccount")}`;
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "button",
              {
                type: "button",
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "6px 16px",
                  border: "none",
                  background: active ? "var(--dsw-alias-interactive-bg-hover, rgba(76,109,245,0.08))" : "transparent",
                  cursor: active ? "default" : "pointer",
                  fontFamily: "inherit",
                  fontSize: 12,
                  textAlign: "left",
                  color: "inherit"
                },
                disabled: active || switching !== null,
                onClick: () => switchAccount(acc.id),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AccountAvatar, { id: acc.id, url: acc.avatarUrl, login: acc.login, size: 18, onRecovered: refresh }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { title: label, style: { minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: label }),
                  active && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { marginLeft: "auto", fontSize: 11, opacity: 0.5 }, children: "\u2713" }),
                  switching === acc.id && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { marginLeft: "auto", fontSize: 11, opacity: 0.5 }, children: t("badgeSwitching") })
                ]
              },
              acc.id
            );
          }) })
        ] })
      ] }),
      document.body
    )
  ] });
}
function apply(ctx) {
  console.log("[copilot-auth] client apply v3 (badge+label+settings-jump)");
  ctx.effect(() => ctx.locale.register("copilot-auth", DICTS), "copilot accounts locale");
  const t = ctx.locale.bind("copilot-auth");
  if (typeof document !== "undefined" && !document.getElementById("copilot-badge-style")) {
    const style = document.createElement("style");
    style.id = "copilot-badge-style";
    style.textContent = `
.copilot-badge{
  display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;
  max-width:240px;padding:1px 8px;border:none;border-radius:24px;
  background:transparent;color:var(--dsw-alias-label-tertiary);
  font:inherit;font-variant-numeric:tabular-nums;white-space:nowrap;
  cursor:pointer;font-family:inherit;flex:0 1 auto;position:relative;user-select:none;
  /* \u4E0E ui-chat StatsPills .root \u540C\u6B3E\u5B57\u53F7\uFF08secondary - 1px\uFF09\uFF0C\u4FDD\u8BC1\u8DDF\u65C1\u8FB9
     \u8F6E\u6B21/\u7528\u91CF/\u547D\u4E2D\u7387\u4E09\u4E2A pill \u89C6\u89C9\u4E00\u81F4 */
  font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);
  line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));
}
.copilot-badge:hover{
  background:var(--dsw-alias-interactive-bg-hover);
  color:var(--dsw-alias-label-secondary);
}
.copilot-badge svg{
  width:14px;height:14px;flex:none;
  /* octicons copilot-16 path \u89C6\u89C9\u91CD\u5FC3\u504F\u4E0A\uFF08DSH \u6807\u51C6\u56FE\u6807\u5728 path \u5C42\u9762
     \u505A\u4E86\u5149\u5B66\u504F\u79FB\uFF0C\u53C2\u8003 IconGaugeOutline16 \u6CE8\u91CA\u300C0.75 drop optically
     centers the drawn extent in the 16 box\u300D\uFF09\uFF0C\u7528 transform \u8865\u507F
     \u8BA9 logo \u8DDF\u5176\u4ED6 pill svg \u89C6\u89C9\u5BF9\u9F50\uFF0C\u4E0D\u7834\u574F path \u6570\u636E */
  transform:translateY(1px);
}
/* \u54CD\u5E94\u5F0F\u6536\u7F29\uFF1A\u8DDF StatsPills .label \u4E00\u81F4\uFF08min-width:0; overflow:hidden;
   text-overflow:ellipsis\uFF09\uFF0C\u5F53\u7A97\u53E3\u5C0F flex \u5BB9\u5668\u6536\u7F29\u65F6\u6587\u5B57\u88AB\u88C1\u6389\u53EA\u7559
   logo\uFF0C\u8DDF\u65C1\u8FB9 StatsPills pill \u884C\u4E3A\u4E00\u81F4\u3002flex:0 1 auto \u8BA9 label \u53EF\u6536\u7F29
   \u800C svg\uFF08flex:none\uFF09\u4FDD\u6301\u539F\u5C3A\u5BF8\u3002 */
.copilot-badge-label{
  min-width:0;overflow:hidden;text-overflow:ellipsis;
  flex:0 1 auto;white-space:nowrap;
}
`;
    document.head.appendChild(style);
  }
  ctx.slots.inject("settings.section", () => ctx.slots.register(
    { name: "settings.section", id: "copilot", order: 11, label: () => t("nav"), inject: () => ({ t }) },
    CopilotSection
  ));
  ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register(
    { name: "conversation.composer.dock", id: "copilot-badge", order: 50, inject: () => ({ t }) },
    CopilotBadge
  ));
  ctx.slots.inject("settings.section.icon", () => ctx.slots.register(
    { name: "settings.section.icon", id: "copilot", order: 11 },
    SettingsCopilotIcon
  ));
}

		return module.exports;
	}
});
