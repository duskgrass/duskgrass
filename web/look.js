/* Looking into a file beside the list, without opening its program. */
const BIG = 'Larger', SMALL = 'Smaller';
import { sortable } from './table.js';
export function looking(kit) {
  const { $, S, el, button, post, say, size, when, written } = kit, box = $('look');
  let at = null, dir = '', turn = 0, since = 0, soon = 0, extras = () => [], unlock = () => {}, writes = () => false;   // extras: more buttons for a file, from the other parts

  const open = async (x, outside) => { if (!x) return; if (!outside && writes(dir, x)) return; stop(); say('Opening ' + x.name); const r = await post('files', { what: 'open', dir, names: [x.name] }); if (!r.ok) say((await r.text()).trim() || 'That didn’t happen'); };
  const stop = () => box.querySelectorAll('video,audio').forEach(m => m.pause());
  function clear() { box.querySelectorAll('video,audio').forEach(m => { m.pause(); m.removeAttribute('src'); m.load(); }); box.replaceChildren(); }   // or it would play on unseen
  function close() { if (!at && box.hidden) return; turn++; at = null; clear(); box.hidden = true; box.classList.remove('large'); $('open').classList.remove('looking'); mark(); }
  function mark() { document.querySelectorAll('#open .file .open').forEach(b => { const on = at?.name === b.title; b.parentNode.classList.toggle('at', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); }
  const large = on => { box.classList.toggle('large', on); const b = box.querySelector('.lookbig'); if (b) b.textContent = on ? SMALL : BIG; };

  /* A PDF takes the keyboard by itself as it loads, and the arrows would stop at it. Unless the mouse has been on it or it is
     shown large, the keyboard goes back to the file in the list. */
  let meant = false;
  addEventListener('blur', () => setTimeout(() => {
    if (meant || box.classList.contains('large') || document.activeElement !== box.querySelector('iframe') || !at) return;
    const row = [...document.querySelectorAll('#open .files .open')].find(b => b.title === at.name); if (row) { window.focus(); row.focus(); }
  }));

  async function show(path, x, all, whole) {
    const me = ++turn; since = Date.now(); dir = path; at = x; clear(); box.hidden = false; $('open').classList.add('looking'); mark(); draw(x, null);
    const r = await fetch(`peek?dir=${encodeURIComponent(path)}&name=${encodeURIComponent(x.name)}${all ? '&all' : ''}${whole ? '&whole' : ''}`).catch(() => null); if (me !== turn) return;
    if (whole && !r?.ok) return say((r && (await r.text()).trim()) || kit.gone);
    draw(x, r?.ok ? { ...await r.json(), whole } : { kind: 'none', size: x.size, time: x.time, note: (r && (await r.text()).trim()) || kit.gone });
  }
  const src = x => `raw?dir=${encodeURIComponent(dir)}&name=${encodeURIComponent(x.name)}`;
  const KINDS = { picture: 'Picture', video: 'Video', sound: 'Sound', pdf: 'PDF', words: 'Document', table: 'Table', slides: 'Slides', archive: 'Archive', folder: 'Folder' };
  function inside(x, v, facts) {
    const failed = what => () => { frame.replaceChildren(empty(`This ${what} can't be shown here. Open it instead`)); };
    const frame = el('div', 'lookin ' + v.kind); frame.tabIndex = 0; frame.setAttribute('role', 'group'); frame.setAttribute('aria-label', x.name);   // scrolls by the arrows too
    if (v.kind === 'picture') { const i = el('img'); i.alt = x.name; i.addEventListener('load', () => { if (i.naturalWidth && !v.made) facts.append(`, ${i.naturalWidth} × ${i.naturalHeight}`); }); i.addEventListener('error', failed('picture')); i.src = src(x); i.addEventListener('dblclick', () => large(!box.classList.contains('large'))); frame.append(i); }
    else if (v.kind === 'video' || v.kind === 'sound') { const m = el(v.kind === 'video' ? 'video' : 'audio'); m.controls = true; m.preload = 'metadata'; m.addEventListener('loadedmetadata', () => { if (isFinite(m.duration)) { const s = Math.round(m.duration); facts.append(`, ${s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); } }); m.addEventListener('error', () => m.hasAttribute('src') && failed(v.kind === 'video' ? 'video' : 'recording')()); m.src = src(x); frame.append(m); }
    else if (v.kind === 'pdf') { const f = el('iframe'); f.title = x.name; f.src = src(x) + '#toolbar=0&navpanes=0&view=FitH'; frame.append(f); meant = false; frame.addEventListener('pointermove', () => { meant = true; }); }
    else if (v.kind === 'text') frame.append(...(v.mark ? [el('div', 'pageof', null, ...written(v.text))] : [el('pre', '', v.text)]));
    else if (v.kind === 'words' || v.kind === 'slides') frame.append(el('div', 'pageof', null, ...(v.words || []).flatMap(w => [w.slide && el('small', 'quiet', 'Slide ' + w.slide), el(w.head ? 'h2' : 'p', '', w.text)].filter(Boolean))));
    else if (v.kind === 'table') frame.append(sortable(v, { el, button }));
    else if (v.archive?.locked) {
      const i = el('input', 'name'), go = async () => { if (i.value && await unlock(dir, x, i.value)) i.value = ''; else i.select(); }; i.type = 'password'; i.placeholder = 'Its password'; i.setAttribute('aria-label', 'Password of the archive'); i.autocomplete = 'off';
      i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') i.blur(); }); frame.append(el('div', 'lookempty', null, el('p', '', 'This archive has a password'), el('div', 'buttons', null, i, button('btn main', 'Extract', go))));
    }
    else if (v.archive?.files) { const l = v.archive; frame.append(el('div', 'packed', null, ...l.items.map(i => el('div', '', null, el('span', '', i.name), el('span', '', i.size < 0 ? '' : size(i.size))))), l.more && el('p', 'quiet cut', `${l.files > l.items.length ? l.files - l.items.length + ' more files' : 'There may be more'}`)); }
    else if (v.far) frame.append(empty(`This file is on Google Drive. Showing it here downloads ${size(v.size)}`, button('btn', 'Download and show', () => show(dir, x, true))));
    else frame.append(empty(v.note || (v.kind === 'none' ? v.what || 'Nothing to show for this kind of file' : v.kind === 'folder' ? '' : '')));
    if (v.cut && v.kind === 'table' && !v.whole) frame.append(el('p', 'quiet cut', 'These are the first rows. ', button('btn', 'Show all rows', () => show(dir, x, true, true))));
    else if (v.cut) frame.append(el('p', 'quiet cut', 'This is only the beginning. Open the file for the rest'));
    return frame;
  }
  const empty = (text, ...more) => el('div', 'lookempty', null, el('p', '', text), ...more);
  function draw(x, v) {
    const ending = x.name.includes('.') ? x.name.split('.').pop().toUpperCase() : '', facts = el('small');
    if (v) facts.textContent = [KINDS[v.kind] || (ending && ending.length < 6 ? ending + ' file' : 'File'), v.kind === 'folder' ? `${v.more ? 'more than ' : ''}${v.items || 0} ${v.items === 1 ? 'file' : 'files'}, ${size(v.size)}` : size(v.size), v.archive?.files && `${v.archive.more && v.archive.files <= v.archive.items.length ? 'more than ' : ''}${v.archive.files} ${v.archive.files === 1 ? 'file' : 'files'} in it`, v.sheet && 'sheet ' + v.sheet, 'changed ' + when(v.time).replace(/^Y/, 'y')].filter(Boolean).join(', ');
    const tools = el('div', 'buttons', null, button('btn', 'Open', () => open(x, true)), ...(v ? extras(dir, x, v) : []), button('btn lookbig', box.classList.contains('large') ? SMALL : BIG, () => large(!box.classList.contains('large'))), button('quiet', 'Close', close));
    const had = box.contains(document.activeElement); clear(); box.append(v ? inside(x, v, facts) : el('div', 'lookin'), el('h2', '', x.name), facts, tools); if (had) tools.firstChild.focus();
  }

  /* The list makes room on the first click, so the second click of a double click may land on another part of the row, or on what is shown. */
  let twice = 0; const again = () => { if (at && twice !== since) { twice = since; open(at); } };   // once for each time it is shown
  box.addEventListener('click', e => e.stopPropagation()); box.addEventListener('mousedown', e => { if (e.detail === 2 && Date.now() - since < 500) { e.preventDefault(); again(); } });
  $('open').addEventListener('click', e => { const f = e.target.closest('.files .file'); if (!f || e.target.closest('button')) return; e.stopPropagation(); if (e.detail < 2) f.querySelector('.open').click(); });
  $('open').addEventListener('dblclick', e => { const f = e.target.closest('.files .file'); if (f && !e.target.closest('.pick') && at?.name === f.querySelector('.open').title) again(); });
  addEventListener('keydown', e => {
    if (S.view !== 'area' || S.area !== 'drive' || S.hide || !$('asks').hidden || /^(INPUT|TEXTAREA)$/.test(document.activeElement.nodeName)) return;
    if ( e.ctrlKey || e.altKey || e.metaKey) return;
    const mine = () => { e.preventDefault(); e.stopPropagation(); }, list = [...document.querySelectorAll('#open .files .open')], here = document.activeElement.closest?.('#open .files .file'), i = here ? list.indexOf(here.querySelector('.open')) : at ? list.findIndex(b => b.title === at.name) : -1;
    if (e.key === 'Escape' && !box.hidden) { mine(); return box.classList.contains('large') ? large(false) : close(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (box.contains(document.activeElement) && !box.classList.contains('large')) return;   // the arrows scroll or seek what is shown
      mine(); const b = list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (!b) return; b.focus(); b.scrollIntoView({ block: 'nearest' });
      if (!box.hidden) { clearTimeout(soon); soon = setTimeout(() => { const x = shown.find(x => x.name === b.title); if (x && !box.hidden && at !== x) show(path, x); }, 110); }
    }
    if (document.activeElement.closest?.('#open .files .open') && i >= 0) {
      const x = shown.find(x => x.name === list[i].title);
      if (e.key === ' ') { mine(); at?.name === x.name && !box.hidden ? close() : show(path, x); }
      if (e.key === 'Enter' && !x.folder) { mine(); dir = path; open(x); }
    }
  }, true);

  let shown = [], path = '';
  return {
    look: (p, x) => at?.name === x.name && dir === p && !box.hidden ? Date.now() - since > 600 && close() : show(p, x),   // the second half of a double click leaves it
    again: () => at && show(dir, at),
    close, set extras(f) { extras = f; }, set unlock(f) { unlock = f; }, set writes(f) { writes = f; }, large, show, is: (d, x) => !box.hidden && at === x && dir === d,
    files(d, list) { shown = list; path = d.path; if (at && (dir !== d.path || !d.items.some(x => x.name === at.name))) close(); mark(); },
    paint() { if (S.hide || S.view !== 'area' || S.area !== 'drive') close(); },
  };
}
