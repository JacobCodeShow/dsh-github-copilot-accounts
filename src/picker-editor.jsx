import { useEffect, useRef, useState } from 'react';
import { arrangePicker, moveModel } from './model-sort.mjs';

export const pickerCopy = {
  zh: {
    pin: '置顶', unpin: '取消置顶', pinned: '已置顶', others: '其他模型',
    first: '移到顶部', last: '移到底部', position: '调整位置', moveHint: '点手柄移到组首或组尾，也可直接拖动。', pinHint: '预设不改变置顶顺序。',
    picker: '模型列表', editPicker: '管理模型列表', preset: '排序预设',
    'latest-first': '最新优先', family: '按家族', category: '按能力', config: '原始顺序',
    dragHint: '用图钉置顶，拖动手柄排序，点击眼睛隐藏或恢复。', customHint: '新模型排在末尾。切换预设会重排普通模型，保留置顶和隐藏。',
    latestHint: '各家族当前一代的系列新品优先，旧款保留在下方。', familyHint: '同一家族的模型排在一起，新版本优先。', categoryHint: '按强力、全能、轻量排列，同档按家族和版本排序。',
    custom: '自定义', visible: '可见', up: '上移', down: '下移', hide: '隐藏', show: '恢复', showAll: '全部恢复',
    savePicker: '保存', savedPicker: '已保存', dirtyPicker: '未保存', emptyPicker: '此账号暂无可用模型。',
    pickerError: '无法读取或保存列表，请重新加载后重试。', reloadPicker: '重新加载', drag: '拖动排序',
  },
  en: {
    pin: 'Pin', unpin: 'Unpin', pinned: 'Pinned', others: 'Other models',
    first: 'Move to top', last: 'Move to bottom', position: 'Position', moveHint: 'Tap a handle to move to the top or bottom, or drag.', pinHint: 'Presets keep pins in place.',
    picker: 'Model picker', editPicker: 'Manage models', preset: 'Sort preset',
    'latest-first': 'Latest', family: 'Family', category: 'Capability', config: 'Original',
    dragHint: 'Pin favorites, drag to reorder or use the eye to hide.', customHint: 'New models follow your list. Presets keep pins and visibility.',
    latestHint: 'Current generation first, then older models.', familyHint: 'Grouped by family, newest version first.', categoryHint: 'Powerful, versatile, then lightweight. Grouped by family within each tier.',
    custom: 'Custom', visible: 'visible', up: 'Move up', down: 'Move down', hide: 'Hide', show: 'Restore', showAll: 'Show all',
    savePicker: 'Save', savedPicker: 'Saved', dirtyPicker: 'Unsaved', emptyPicker: 'No models available for this account.',
    pickerError: 'Could not load or save. Reload the list and try again.', reloadPicker: 'Reload', drag: 'Drag to reorder',
  },
};

function Icon({ name }) {
  const path = {
    pin: 'M8 3h8l-1 8 4 4v1H5v-1l4-4zM12 16v6',
    up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6',
    eye: 'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    off: 'M3 3l18 18M9 5q8-2 13 7l-3 4M5 8l-3 4q6 10 15 6M10 10a3 3 0 0 0 4 4',
    sliders: 'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  };
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name === 'grip' ? [8, 16].flatMap(x => [5, 12, 19].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill="currentColor" stroke="none" />)) : <path d={path[name]} />}
  </svg>;
}

const css = `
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

export function PickerEditor({ accountId, t, busy }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState();
  const [draft, setDraft] = useState();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const [actions, setActions] = useState(null);
  const dragged = useRef(false);
  const drag = useRef(null);
  const list = useRef(null);
  useEffect(() => () => { if (drag.current) cancelAnimationFrame(drag.current.frame); }, []);
  const locked = busy || status === 'loading';
  const request = async action => {
    setStatus('loading');
    try {
      const res = await fetch('/copilot-auth/picker', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, accountId, layout: draft, previous: data?.layout }) });
      if (!res.ok) throw new Error();
      const value = await res.json();
      if (action === 'preview') setData(value);
      else setData({ ...data, layout: value.layout });
      setDraft(value.layout);
      setStatus(action === 'save' ? 'savedPicker' : '');
    } catch { setStatus('pickerError'); }
  };
  if (!open) return <div className="ghc-layout"><style>{css}</style><button type="button" style={{ gap: 9, padding: '0 4px' }} disabled={busy}
    onClick={() => { setOpen(true); void request('preview'); }}><Icon name="sliders" /><span style={{ flex: 1, textAlign: 'start' }}>{t('editPicker')}</span><Icon name="right" /></button></div>;

  const { base, ordered } = arrangePicker(data ? data.presets[draft.modelSort].map(id => ({ id })) : [], draft);
  const ids = ordered.map(row => row.id);
  const pins = new Set(draft?.pinnedModels);
  const split = ids.filter(id => pins.has(id)).length;
  const names = new Map(data?.rows.map(row => [row.id, row.name || row.id]));
  const hidden = new Set(draft?.hiddenModels);
  const count = ids.filter(id => !hidden.has(id)).length;
  const dirty = JSON.stringify(draft) !== JSON.stringify(data?.layout);
  const hint = draft?.manualOrder.length ? 'customHint' : ({ 'latest-first': 'latestHint', family: 'familyHint', category: 'categoryHint' })[draft?.modelSort] ?? 'dragHint';
  function change(patch) { setActions(null); setDraft({ ...draft, ...patch }); setStatus(''); }
  function reveal(id) {
    requestAnimationFrame(() => {
      const row = Array.from(list.current?.children ?? []).find(el => el.dataset.modelId === id);
      row?.scrollIntoView({ block: 'nearest' });
    });
  }
  function move(from, to) {
    if (locked || from === to || !ids[to] || (from < split) !== (to < split)) return;
    if (from < split) change({ pinnedModels: moveModel(ids.slice(0, split), from, to, draft.pinnedModels) });
    else {
      const previous = draft.manualOrder.length ? draft.manualOrder : base.map(row => row.id);
      change({ manualOrder: moveModel(ids.slice(split), from - split, to - split, previous) });
    }
    reveal(ids[from]);
  }
  function togglePin(id) {
    if (pins.has(id)) pins.delete(id);
    else { pins.add(id); hidden.delete(id); }
    change({ pinnedModels: [...pins], hiddenModels: [...hidden] });
    reveal(id);
  }
  function release() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null; setTarget(null);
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
    const row = el.ownerDocument.elementFromPoint(box.left + 12, y)?.closest('[data-picker-index]');
    if (el.contains(row)) {
      const index = Number(row.dataset.pickerIndex);
      active.to = active.from < split ? Math.min(index, split - 1) : Math.max(index, split);
      setTarget(active.to);
    }
    if (speed) active.frame = requestAnimationFrame(track);
  }
  return <section className="ghc-layout" aria-label={t('picker')}>
    <style>{css}</style>
    <header><Icon name="sliders" /><strong>{t('picker')}</strong>
      {draft?.manualOrder.length > 0 && <span className="gp-hint">{t('custom')}</span>}
      {data && <span className="gp-count">{count} / {ids.length} {t('visible')}</span>}
    </header>
    {data && !ids.length && <span>{t('emptyPicker')}</span>}
    {!!ids.length && <>
      <div className="gp-presets" role="group" aria-label={t('preset')}>
        {Object.keys(data.presets).map(mode => <button key={mode} type="button" disabled={locked}
          aria-pressed={!draft.manualOrder.length && draft.modelSort === mode}
          onClick={() => { change({ modelSort: mode, manualOrder: [] }); list.current.scrollTop = 0; }}>{t(mode)}</button>)}
      </div>
      <span className="gp-hint">{t(split && !draft.manualOrder.length ? 'pinHint' : hint)} {t('moveHint')}</span>
      <div ref={list} className="gp-list">
        {ids.flatMap((id, i) => [
          split > 0 && (i === 0 || i === split) && <div className="gp-group" key={i === 0 ? 'group:pins' : 'group:others'}>{t(i === 0 ? 'pinned' : 'others')} · {i === 0 ? split : ids.length - split}</div>,
          <div key={`model:${id}`} className="gp-row" data-model-id={id} data-picker-index={i} data-muted={hidden.has(id)} data-drop={target === i}
          style={{ '--edge': i > drag.current?.from ? '-2px' : '2px' }}>
          <button type="button" className="gp-grip" title={t('moveHint')} disabled={locked}
            aria-expanded={actions === id} aria-label={`${t('position')} ${names.get(id)}`}
            onClick={e => {
              if (e.detail && dragged.current) return;
              setActions(actions === id ? null : id);
              const row = e.currentTarget.parentElement;
              requestAnimationFrame(() => row.nextElementSibling?.classList.contains('gp-actions') && row.nextElementSibling.scrollIntoView({block:'nearest'}));
            }}
            onKeyDown={e => { if (e.key === 'Escape' && actions) { e.stopPropagation(); setActions(null); } }}
            onPointerDown={e => {
              if (locked || e.button !== 0 || !e.isPrimary) return;
              dragged.current = false;
              e.currentTarget.setPointerCapture(e.pointerId); drag.current = { from: i, to: i, start: e.clientY };
            }} onPointerMove={e => {
              if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              if (!dragged.current && Math.abs(e.clientY - drag.current.start) < 5) return;
              dragged.current = true; setActions(null);
              cancelAnimationFrame(drag.current.frame);
              drag.current.y = e.clientY; track();
            }} onPointerUp={() => {
              const drop = drag.current; release();
              if (drop && drop.to !== null) move(drop.from, drop.to);
            }} onLostPointerCapture={release} onPointerCancel={release}><Icon name="grip" /></button>
          <span className="gp-name">{names.get(id)}</span>
          {[-1, 1].map(delta => <button key={delta} type="button" className="gp-arrow" title={t(delta < 0 ? 'up' : 'down')} aria-label={`${t(delta < 0 ? 'up' : 'down')} ${names.get(id)}`}
            disabled={locked || !ids[i + delta] || pins.has(ids[i + delta]) !== pins.has(id)} onClick={() => move(i, i + delta)}><Icon name={delta < 0 ? 'up' : 'down'} /></button>)}
          <button type="button" title={t(pins.has(id) ? 'unpin' : 'pin')} disabled={locked} aria-pressed={pins.has(id)}
            aria-label={`${t(pins.has(id) ? 'unpin' : 'pin')} ${names.get(id)}`} onClick={() => togglePin(id)}><Icon name="pin" /></button>
          <button type="button" title={t(hidden.has(id) ? 'show' : 'hide')} disabled={locked || (!hidden.has(id) && count === 1)}
            aria-label={`${t(hidden.has(id) ? 'show' : 'hide')} ${names.get(id)}`}
            onClick={() => { if (hidden.has(id)) hidden.delete(id); else hidden.add(id); change({ hiddenModels: [...hidden] }); }}>
            <Icon name={hidden.has(id) ? 'off' : 'eye'} /></button>
        </div>,
        actions === id && <div key={`actions:${id}`} className="gp-actions" role="group" aria-label={names.get(id)}>
          {[pins.has(id) ? 0 : split, (pins.has(id) ? split : ids.length) - 1].map((dest, n) =>
            <button key={n} type="button" disabled={locked || dest === i} onClick={() => move(i, dest)}>
              <Icon name={n ? 'down' : 'up'} />{t(n ? 'last' : 'first')}
            </button>)}
        </div>])}
      </div>
    </>}
    <footer>
      {hidden.size > 0 && <button type="button" disabled={locked} className="gp-reset" onClick={() => change({ hiddenModels: [] })}>{t('showAll')}</button>}
      <span role="status" data-dirty={dirty && !status} style={{ flex: status === 'pickerError' ? '1 0 100%' : 1 }}>{status ? t(status) : dirty ? t('dirtyPicker') : ''}</span>
      {status === 'pickerError' && <button type="button" onClick={() => request('preview')}>{t('reloadPicker')}</button>}
      <button type="button" disabled={locked} onClick={() => { setActions(null); setOpen(false); setData(undefined); setDraft(undefined); }}>{t('cancel')}</button>
      <button type="button" className="gp-save" disabled={locked || !dirty || !count} onClick={() => request('save')}>{t('savePicker')}</button>
    </footer>
  </section>;
}
