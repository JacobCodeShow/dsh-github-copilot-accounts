import { useEffect, useRef, useState } from 'react';
import { moveModel, sortCopilotModels } from './model-sort.mjs';

export const pickerCopy = {
  zh: {
    picker: '模型列表', editPicker: '管理模型：排序与隐藏', preset: '应用排序预设',
    'latest-first': '各家族当代最新款优先', family: '按家族 · 新版优先', category: '按能力 · 强力优先', config: '原始顺序',
    dragHint: '拖动左侧手柄或用箭头调整顺序。应用预设会重排列表，保留隐藏项。',
    custom: '自定义', visible: '可见', up: '上移', down: '下移', hide: '隐藏', show: '恢复', showAll: '全部恢复',
    savePicker: '保存', savedPicker: '已保存', dirtyPicker: '未保存', emptyPicker: '此账号暂无可用模型。',
    pickerError: '无法读取或保存列表，请重新加载后重试。', reloadPicker: '重新加载', drag: '拖动排序',
  },
  en: {
    picker: 'Model picker', editPicker: 'Manage models: order and visibility', preset: 'Apply sort preset',
    'latest-first': 'Latest in current generation', family: 'Family · newest first', category: 'Capability · powerful first', config: 'Original order',
    dragHint: 'Drag a handle or use the arrows. Applying a preset replaces manual order but keeps hidden models.',
    custom: 'Custom', visible: 'visible', up: 'Move up', down: 'Move down', hide: 'Hide', show: 'Restore', showAll: 'Show all',
    savePicker: 'Save', savedPicker: 'Saved', dirtyPicker: 'Unsaved', emptyPicker: 'No models available for this account.',
    pickerError: 'Could not load or save. Reload the list and try again.', reloadPicker: 'Reload', drag: 'Drag to reorder',
  },
};

const line = { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' };
const fill = { flex: 1, minWidth: 0, overflowWrap: 'anywhere' };
const border = '1px solid var(--dsw-alias-border-l4, currentColor)';

export function PickerEditor({ accountId, t, styles, busy }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState();
  const [draft, setDraft] = useState();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const drag = useRef(null);
  const list = useRef(null);
  useEffect(() => () => { if (drag.current) cancelAnimationFrame(drag.current.frame); }, []);
  const locked = busy || status === 'loading';
  const button = { ...styles.button, ...styles.secondary, padding: '0 10px' };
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
  if (!open) return <button type="button" style={{ ...button, alignSelf: 'flex-start' }} disabled={busy}
    onClick={() => { setOpen(true); void request('preview'); }}>{t('editPicker')}</button>;

  const ids = data ? sortCopilotModels(data.presets[draft.modelSort].map(id => ({ id })),
    { pinnedModels: draft.pinnedModels }).map(row => row.id) : [];
  const names = new Map(data?.rows.map(row => [row.id, row.name || row.id]));
  const hidden = new Set(draft?.hiddenModels);
  const count = ids.filter(id => !hidden.has(id)).length;
  const dirty = JSON.stringify(draft) !== JSON.stringify(data?.layout);
  function change(patch) { setDraft({ ...draft, ...patch }); setStatus(''); }
  function move(from, to) {
    if (!locked && from !== to) change({ pinnedModels: moveModel(ids, from, to) });
  }
  function release() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null; setTarget(null);
  }
  function track() {
    const el = list.current, active = drag.current;
    if (!el || !active) return;
    const box = el.getBoundingClientRect();
    const speed = active.y < box.top + 24 ? -8 : active.y > box.bottom - 24 ? 8 : 0;
    el.scrollTop += speed;
    const y = Math.min(box.bottom - 2, Math.max(box.top + 2, active.y));
    const row = el.ownerDocument.elementFromPoint(box.left + 12, y)?.closest('[data-picker-index]');
    if (el.contains(row)) {
      active.to = Number(row.dataset.pickerIndex);
      setTarget(active.to);
    }
    if (speed) active.frame = requestAnimationFrame(track);
  }
  return <section aria-label={t('picker')} style={{ display: 'grid', gap: 10, minWidth: 0, borderTop: border, paddingTop: 12 }}>
    <div style={line}>
      <strong style={fill}>{t('picker')}</strong>
      {data && <span style={styles.muted}>{count}/{ids.length} {t('visible')} · {t(draft.pinnedModels.length ? 'custom' : draft.modelSort)}</span>}
    </div>
    {data && !ids.length && <span>{t('emptyPicker')}</span>}
    {!!ids.length && <>
      <div style={line}>
        <span style={styles.muted}>{t('preset')}</span>
        <select aria-label={t('preset')} style={{ ...styles.input, minWidth: 0 }} value={draft.pinnedModels.length ? '' : draft.modelSort} disabled={locked}
          onChange={event => { change({ modelSort: event.target.value, pinnedModels: [] }); list.current.scrollTop = 0; }}>
          <option value="" disabled>{t('custom')}</option>
          {Object.keys(data.presets).map(mode => <option key={mode} value={mode}>{t(mode)}</option>)}
        </select>
      </div>
      <span style={styles.muted}>{t('dragHint')}</span>
      <div ref={list} style={{ maxHeight: 'min(42vh, 380px)', overflowY: 'auto', overscrollBehavior: 'contain', border, borderRadius: 10 }}>
        {ids.map((id, i) => <div key={id} data-picker-index={i} style={{ ...line, flexWrap: 'nowrap', padding: 4,
          borderTop: i ? border : undefined, background: target === i ? 'var(--dsw-alias-bg-skeleton)' : undefined,
          boxShadow: target === i ? `inset 0 ${i > drag.current?.from ? -2 : 2}px var(--dsw-alias-state-business-primary, currentColor)` : undefined }}>
          <span title={t('drag')} aria-hidden="true" style={{ cursor: 'grab', touchAction: 'none', userSelect: 'none', padding: '9px 6px' }}
            onPointerDown={e => {
              if (locked || e.button !== 0 || !e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId); drag.current = { from: i, to: i };
            }} onPointerMove={e => {
              if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              cancelAnimationFrame(drag.current.frame);
              drag.current.y = e.clientY; track();
            }} onPointerUp={() => {
              const drop = drag.current; release();
              if (drop && drop.to !== null) move(drop.from, drop.to);
            }} onLostPointerCapture={release} onPointerCancel={release}>⠿</span>
          <span style={{ ...fill, opacity: hidden.has(id) ? 0.55 : 1, textDecoration: hidden.has(id) ? 'line-through' : undefined }}>{names.get(id)}</span>
          {[-1, 1].map(delta => <button key={delta} type="button" style={button} aria-label={`${t(delta < 0 ? 'up' : 'down')} ${names.get(id)}`}
            disabled={locked || !ids[i + delta]} onClick={() => move(i, i + delta)}>{delta < 0 ? '↑' : '↓'}</button>)}
          <button type="button" style={button} disabled={locked || (!hidden.has(id) && count === 1)}
            aria-label={`${t(hidden.has(id) ? 'show' : 'hide')} ${names.get(id)}`}
            onClick={() => { if (hidden.has(id)) hidden.delete(id); else hidden.add(id); change({ hiddenModels: [...hidden] }); }}>
            {t(hidden.has(id) ? 'show' : 'hide')}</button>
        </div>)}
      </div>
    </>}
    <div style={line}>
      {hidden.size > 0 && <button type="button" disabled={locked} style={button} onClick={() => change({ hiddenModels: [] })}>{t('showAll')}</button>}
      <span role="status" style={{ ...styles.muted, ...fill }}>{status ? t(status) : dirty ? t('dirtyPicker') : ''}</span>
      {status === 'pickerError' && <button type="button" style={button} onClick={() => request('preview')}>{t('reloadPicker')}</button>}
      <button type="button" style={button} disabled={locked} onClick={() => { setOpen(false); setData(undefined); setDraft(undefined); }}>{t('cancel')}</button>
      <button type="button" style={{ ...styles.button, ...styles.primary }} disabled={locked || !dirty || !count} onClick={() => request('save')}>{t('savePicker')}</button>
    </div>
  </section>;
}
