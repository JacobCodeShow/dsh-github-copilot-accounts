import { MODEL_SORT_MODES, normalizeModelSort, normalizePinnedModels } from './model-sort.mjs';

function preferences(config, route) {
  const value = config?.pickerLayouts?.[route] ?? config ?? {};
  return {
    modelSort: normalizeModelSort(value.modelSort),
    pinnedModels: normalizePinnedModels(value.pinnedModels),
    hiddenModels: normalizePinnedModels(value.hiddenModels),
  };
}

// A layout is presentation only. Resolve the slot through the live registry;
// never accept a caller-supplied provider, catalog or credential record.
export function pickerSettings(ctx, config, registry) {
  let current = config;
  const layout = route => preferences(current, route);
  const invalid = { status: 400, value: { error: 'invalid picker settings' } };
  return { layout, async request(body) {
    if (typeof body?.accountId !== 'string' || !['preview', 'save'].includes(body.action)) return invalid;
    const account = registry()?.delegateForAccount(body.accountId);
    if (!account) return { status: 404, value: { error: 'account unavailable' } };
    const route = account.routeId;
    const { rows, presets } = await account.pickerPreview(route);
    if (registry()?.delegateForAccount(body.accountId) !== account) return invalid;
    const previous = layout(route);
    if (body.action === 'preview') return { status: 200, value: { rows, presets, layout: previous } };
    const { modelSort, pinnedModels, hiddenModels } = body.layout ?? {};
    const validIds = new Set([...rows.map(row => row.id), ...previous.pinnedModels, ...previous.hiddenModels]);
    if (!MODEL_SORT_MODES.includes(modelSort) || ![pinnedModels, hiddenModels].every(ids =>
      Array.isArray(ids) && ids.every(id => validIds.has(id))) || !rows.some(row => !hiddenModels.includes(row.id))) return invalid;
    const next = preferences({ modelSort, pinnedModels, hiddenModels }, route);
    const entry = ctx.fiber?.entry;
    if (!entry || !ctx.configEditor?.edit) throw new Error('editor unavailable');
    await ctx.configEditor.edit(entry, raw => {
      if (JSON.stringify(preferences(raw, route)) !== JSON.stringify(body.previous)) throw new Error('layout changed');
      return { ...raw, pickerLayouts: { ...raw?.pickerLayouts, [route]: next } };
    });
    current = { ...current, pickerLayouts: { ...current.pickerLayouts, [route]: next } };
    for (const id of [route, 'copilot-default']) {
      try { ctx.emit('llm/models-updated', id); } catch { /* reload also republishes routes */ }
    }
    return { status: 200, value: { layout: next } };
  } };
}
