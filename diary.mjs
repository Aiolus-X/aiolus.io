import { diarySession, unlockDiary } from './diary-auth.mjs';

const copy = {
  en: { projects: 'Projects', research: 'Research', publications: 'Publications', blogs: 'Blogs', diary: 'Diary', intro: 'A place for the days, thoughts, and little things.', logout: 'Lock diary', locked: 'Only you can read and write here.', unlock: 'Unlock diary', new: 'Write a new entry', order: 'Newest diary date first', retry: 'Retry backup', empty: 'Nothing here yet. Start with today.', more: 'Load more', privacy: 'Saved privately in the cloud · Backed up to your private Daily repository', date: 'Diary date', placeholder: 'What would you like to remember?', photos: 'Add photos', help: 'Up to 9 photos · Automatically compressed for your private journal', cancel: 'Cancel', save: 'Save entry', saving: 'Saving to the cloud…', edit: 'Edit', delete: 'Delete', deleting: 'Deleting…', loading: 'Loading…', remove: 'Remove photo', saved: 'Saved to the cloud.', backed: 'GitHub backup up to date', pending: 'Saved · GitHub backup pending', noText: 'Photo diary', discard: 'Discard unsaved changes?', confirmDelete: 'Delete this diary entry? It will also be removed from the latest GitHub backup. Previous Git commits may still contain it.', error: 'Unable to connect. Your unsaved content is still here; please retry.', auth: 'Your session expired. Unlock the diary to continue; your draft is preserved.', conflict: 'This entry changed on another device. Your draft is preserved. Copy it before canceling and reopening the latest entry.', invalid_date: 'Choose a valid date.', empty_entry: 'Write something or add a photo.', invalid_content: 'Text is limited to 30,000 characters.', too_many_images: 'A diary entry can contain up to 9 photos.', image_too_large: 'That image is too large.', unsupported_image: 'Use a photo supported by your browser (JPEG, PNG, or WebP).', processing: 'Preparing photos…', backupError: 'Cloud copy saved. GitHub backup needs attention.', backupPrivate: 'Backup paused: Daily must remain private.', expired: 'Unlock diary again', photoOnly: 'photos', notConfigured: 'The private diary is not configured yet.' },
  zh: { projects: '项目', research: '研究', publications: '论文', blogs: '博客', diary: '日记', intro: '记录日常，也安放那些转瞬即逝的念头。', logout: '锁定日记', locked: '只有你能在这里阅读和书写。', unlock: '进入日记', new: '写一篇日记', order: '按填写日期倒序排列', retry: '重试备份', empty: '还没有日记，从今天开始吧。', more: '加载更多', privacy: '私密保存于云端 · 同步备份至私有 Daily 仓库', date: '日记日期', placeholder: '今天，有什么想留下的？', photos: '添加照片', help: '最多 9 张照片 · 自动压缩，节省私密存储空间', cancel: '取消', save: '保存日记', saving: '正在保存到云端…', edit: '修改', delete: '删除', deleting: '正在删除…', loading: '正在加载…', remove: '移除照片', saved: '已保存到云端。', backed: 'GitHub 备份已同步', pending: '已保存 · 等待 GitHub 备份', noText: '图片日记', discard: '放弃尚未保存的修改？', confirmDelete: '确定删除这条日记？GitHub 最新备份也会同步删除；此前的 Git 历史仍可能保留旧版本。', error: '暂时无法连接，尚未保存的内容已留在编辑器中，请重试。', auth: '登录已过期，请重新解锁继续。编辑中的内容仍保留。', conflict: '这条日记已在其他设备上更新，当前草稿已保留。请先复制草稿，再取消编辑并重新打开最新内容。', invalid_date: '请选择有效日期。', empty_entry: '写点内容或添加一张照片吧。', invalid_content: '正文最多 30,000 字符。', too_many_images: '每条日记最多上传 9 张照片。', image_too_large: '图片过大，请选择较小的照片。', unsupported_image: '请选择浏览器支持的照片格式（JPEG、PNG 或 WebP）。', processing: '正在处理照片…', backupError: '云端已保存，GitHub 备份待重试。', backupPrivate: '备份已暂停：Daily 仓库必须保持私有。', expired: '重新解锁', photoOnly: '张图片', notConfigured: '私人日记服务尚未配置完成。' },
};
let language = 'en';
try { language = localStorage.getItem('aiolus-language') === 'zh' ? 'zh' : 'en'; } catch { /* Optional preference only. */ }
const $ = selector => document.querySelector(selector);
const t = key => copy[language][key] || copy[language].error;
let currentEditor = null, cursor = null, listing = false, unlocked = false, backupRunning = false;
let generation = 0;
const node = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const button = (text, className = 'text-button') => { const b = node('button', className, text); b.type = 'button'; return b; };
function translate() {
  document.documentElement.lang = language;
  document.documentElement.dataset.language = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  $('#journal-language').textContent = language === 'en' ? '中' : 'EN';
  document.title = `${t('diary')} — Aiolus`;
}
function message(text = '') { $('#journal-message').textContent = text; }
function errorMessage(error) {
  if (error.code === 'unauthorized') return t('auth');
  if (error.code === 'edit_conflict') return t('conflict');
  if (error.code === 'not_configured') return t('notConfigured');
  return copy[language][error.code] || t('error');
}
async function api(path, options = {}) {
  const response = await fetch(`/api/diary${path}`, { credentials: 'same-origin', cache: 'no-store', ...options, signal: AbortSignal.timeout(120000) });
  const data = await response.json();
  if (!response.ok) { const error = new Error(data.error); error.code = data.error; error.status = response.status; throw error; }
  return data;
}
function clearEditor() {
  if (!currentEditor) return;
  currentEditor.images.forEach(image => { if (image.localUrl) URL.revokeObjectURL(image.localUrl); });
  currentEditor.form.remove(); currentEditor = null;
}
function discardEditor() {
  if (currentEditor?.busy) return false;
  if (currentEditor?.dirty && !window.confirm(t('discard'))) return false;
  clearEditor(); return true;
}
function showLocked() {
  generation++; unlocked = false;
  clearEditor(); $('#entries').replaceChildren();
  $('#journal-content').hidden = true; $('#logout').hidden = true; $('#locked-view').hidden = false;
  const viewer = $('#photo-viewer'); if (viewer.open) viewer.close(); viewer.querySelector('img').removeAttribute('src');
}
async function authorize() {
  try {
    if (!await diarySession() && !await unlockDiary(language)) return;
    unlocked = true; $('#locked-view').hidden = true; $('#journal-content').hidden = false; $('#logout').hidden = false;
    await loadEntries();
  } catch (error) { message(errorMessage(error)); }
}
function updateBackup(backup) {
  if (!backup) return;
  $('#backup-status').textContent = !backup.pending ? t('backed') : backup.error === 'repository_not_private' ? t('backupPrivate') : backup.error ? t('backupError') : `${t('pending')} (${backup.pending})`;
  $('#retry-backup').hidden = !backup.pending;
}
async function loadEntries(append = false) {
  if (listing) return;
  listing = true; const epoch = generation;
  try {
    const data = await api(`/entries${append && cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
    if (epoch !== generation || !unlocked) return;
    if (!append) $('#entries').replaceChildren();
    data.entries.forEach(entry => $('#entries').append(renderEntry(entry)));
    cursor = data.cursor; $('#load-more').hidden = !cursor;
    $('#empty').hidden = $('#entries').children.length !== 0;
    updateBackup(data.backup);
  } catch (error) {
    message(errorMessage(error));
    if (error.status === 401 && !currentEditor) showLocked();
  } finally { listing = false; }
}
function renderEntry(summary) {
  const details = node('details', 'entry'); details.dataset.id = summary.id;
  const line = node('summary');
  const date = node('time', '', summary.date); date.dateTime = summary.date;
  const excerpt = summary.excerpt?.replace(/\s+/g, ' ').trim() || `${t('noText')} · ${summary.image_count || 0}`;
  line.append(date, node('span', 'entry-excerpt', excerpt));
  const content = node('div', 'entry-content'); details.append(line, content);
  let fetching = false;
  details.addEventListener('toggle', async () => {
    if (!details.open || fetching) return;
    fetching = true; content.textContent = t('loading'); const epoch = generation;
    try {
      const entry = await api(`/entries/${summary.id}`);
      if (epoch !== generation || !unlocked) return;
      content.replaceChildren(node('p', 'entry-body', entry.content));
      if (entry.images.length) {
        const grid = node('div', 'entry-images');
        entry.images.forEach((image, i) => {
          const thumb = button('', ''); const img = node('img'); img.src = image.url; img.alt = `${entry.date} · ${i + 1}`; img.loading = 'lazy';
          thumb.append(img); thumb.addEventListener('click', () => { const viewer = $('#photo-viewer'); viewer.querySelector('img').src = image.url; viewer.showModal(); }); grid.append(thumb);
        });
        content.append(grid);
      }
      const actions = node('div', 'entry-actions');
      actions.append(node('span', 'entry-backup', entry.backed_version >= entry.version ? t('backed') : t('pending')));
      const edit = button(t('edit')), remove = button(t('delete'), 'text-button delete');
      edit.addEventListener('click', () => { if (discardEditor()) editEntry(entry, content); });
      remove.addEventListener('click', async () => {
        if (!discardEditor() || !window.confirm(t('confirmDelete'))) return;
        edit.disabled = remove.disabled = true; remove.textContent = t('deleting');
        try {
          const result = await api(`/entries/${entry.id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: entry.version }) });
          details.remove(); updateBackup(result.backup); message(result.backup.pending ? t('pending') : t('saved')); await loadEntries();
        } catch (error) { message(errorMessage(error)); edit.disabled = remove.disabled = false; remove.textContent = t('delete'); if (error.status === 401) await unlockDiary(language); }
      });
      actions.append(edit, remove); content.append(actions);
    } catch (error) { content.textContent = errorMessage(error); }
    finally { fetching = false; }
  });
  return details;
}
async function preparePhoto(file) {
  if (file.size > 20 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Object.assign(new Error(), { code: 'unsupported_image' });
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw Object.assign(new Error(), { code: 'unsupported_image' }); }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  let blob;
  for (const quality of [.86, .75, .6]) {
    blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
    if (blob && blob.size <= 1024 * 1024) break;
  }
  if (!blob || blob.size > 1024 * 1024) throw Object.assign(new Error(), { code: 'image_too_large' });
  return { file: blob, localUrl: URL.createObjectURL(blob) };
}
function localDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function editEntry(entry = null, host = $('#editor-host')) {
  const form = node('form', 'editor');
  const fields = node('fieldset'); form.append(fields);
  const label = node('label', '', t('date')), date = node('input'); date.type = 'date'; date.required = true; date.min = '1900-01-01'; date.max = '2200-12-31'; date.value = entry?.date || localDate(); label.append(date);
  const body = node('textarea'); body.rows = 7; body.maxLength = 30000; body.placeholder = t('placeholder'); body.setAttribute('aria-label', t('placeholder')); body.value = entry?.content || '';
  const photos = node('div', 'editor-images'), input = node('input'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; input.multiple = true; input.hidden = true;
  const error = node('p', 'editor-error'); error.setAttribute('role', 'alert');
  const toolbar = node('div', 'editor-toolbar'), attach = button(t('photos')), right = node('div');
  const cancel = button(t('cancel')), save = button(t('save'), 'primary-button'); save.type = 'submit'; right.append(cancel, save); toolbar.append(attach, right);
  fields.append(label, body, photos, input, toolbar, node('p', 'editor-help', t('help')), error);
  const state = { id: entry?.id || crypto.randomUUID(), version: entry?.version || 0, mutationId: crypto.randomUUID(), form, images: (entry?.images || []).map(i => ({ ...i })), dirty: false, busy: false };
  currentEditor = state;
  const dirty = () => { state.dirty = true; state.mutationId = crypto.randomUUID(); };
  date.addEventListener('input', dirty); body.addEventListener('input', dirty);
  const drawPhotos = () => {
    photos.replaceChildren();
    state.images.forEach((image, i) => {
      const box = node('div', 'editor-image'), img = node('img'); img.src = image.localUrl || image.url; img.alt = `${t('photoOnly')} ${i + 1}`;
      const remove = button('×', ''); remove.setAttribute('aria-label', t('remove'));
      remove.addEventListener('click', () => { if (image.localUrl) URL.revokeObjectURL(image.localUrl); state.images.splice(i, 1); dirty(); drawPhotos(); });
      box.append(img, remove); photos.append(box);
    });
    attach.disabled = state.images.length >= 9;
  };
  attach.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const selected = [...input.files]; input.value = ''; error.textContent = '';
    if (selected.length + state.images.length > 9) { error.textContent = t('too_many_images'); return; }
    state.busy = true; fields.disabled = true; error.textContent = t('processing');
    try { for (const file of selected) { state.images.push(await preparePhoto(file)); dirty(); } error.textContent = ''; }
    catch (err) { error.textContent = errorMessage(err); }
    finally { state.busy = false; fields.disabled = false; drawPhotos(); }
  });
  cancel.addEventListener('click', discardEditor);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (state.busy) return;
    if (!body.value.trim() && !state.images.length) { error.textContent = t('empty_entry'); return; }
    state.busy = true; fields.disabled = true; error.textContent = ''; save.textContent = t('saving');
    const data = new FormData(); data.set('date', date.value); data.set('content', body.value); data.set('version', state.version); data.set('mutationId', state.mutationId); data.set('retain', JSON.stringify(state.images.filter(i => i.id).map(i => i.id)));
    state.images.filter(i => i.file).forEach((image, i) => data.append('images', image.file, `${i + 1}.webp`));
    try {
      const result = await api(`/entries/${state.id}`, { method: 'PUT', body: data });
      if (currentEditor !== state) return;
      state.dirty = false; state.busy = false; clearEditor(); updateBackup(result.backup); message(result.backup.pending ? t('pending') : t('saved')); await loadEntries();
    } catch (err) {
      error.textContent = errorMessage(err);
      if (err.status === 401) await unlockDiary(language);
    } finally { state.busy = false; fields.disabled = false; save.textContent = t('save'); }
  });
  host.append(form); drawPhotos(); form.scrollIntoView({ block: 'center', behavior: 'smooth' }); body.focus({ preventScroll: true });
}

$('#new-entry').addEventListener('click', () => { if (discardEditor()) editEntry(); });
$('#unlock').addEventListener('click', authorize);
$('#load-more').addEventListener('click', () => loadEntries(true));
$('#logout').addEventListener('click', async () => {
  if (!discardEditor()) return;
  try { await api('/logout', { method: 'POST' }); showLocked(); message(); }
  catch (error) { message(errorMessage(error)); }
});
$('#journal-language').addEventListener('click', async () => {
  if (!discardEditor()) return;
  language = language === 'en' ? 'zh' : 'en';
  try { localStorage.setItem('aiolus-language', language); } catch { /* Preference only. */ }
  translate(); message(); if (unlocked) await loadEntries();
});
$('#retry-backup').addEventListener('click', async () => {
  if (backupRunning) return;
  backupRunning = true; $('#retry-backup').disabled = true;
  try {
    // Bounded, visible retries; each call backs up one durable queued revision.
    for (let i = 0; i < 10; i++) { const status = await api('/backup', { method: 'POST' }); updateBackup(status); if (!status.pending || status.error) break; }
    if (!currentEditor) await loadEntries();
  } catch (error) { message(errorMessage(error)); }
  finally { backupRunning = false; $('#retry-backup').disabled = false; }
});
$('#photo-viewer button').addEventListener('click', () => $('#photo-viewer').close());
$('#photo-viewer').addEventListener('close', () => $('#photo-viewer img').removeAttribute('src'));
window.addEventListener('beforeunload', event => { if (currentEditor?.dirty || currentEditor?.busy) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('pageshow', async event => { if (event.persisted) { try { if (!await diarySession()) showLocked(); } catch { showLocked(); } } });
translate(); authorize();
