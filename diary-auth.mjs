const strings = {
  en: { title: 'A space of my own.', label: 'Diary password', enter: 'Unlock diary', cancel: 'Cancel', wrong: 'Incorrect password.', busy: 'Too many attempts. Please try again in 15 minutes.', unavailable: 'Unable to connect. Please try again.', checking: 'Unlocking…' },
  zh: { title: '留给自己的一方天地。', label: '日记密码', enter: '进入日记', cancel: '取消', wrong: '密码不正确。', busy: '尝试次数过多，请 15 分钟后再试。', unavailable: '暂时无法连接，请稍后重试。', checking: '正在验证…' },
};

export async function diarySession() {
  const response = await fetch('/api/diary/session', { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(15000) });
  if (response.status === 401) return false;
  if (!response.ok) throw new Error('unavailable');
  return true;
}

export function unlockDiary(language = 'en') {
  const t = strings[language] || strings.en;
  if (!document.querySelector('link[data-diary-auth]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = new URL('./diary-auth.css?v=20261113', import.meta.url).href;
    link.dataset.diaryAuth = ''; document.head.append(link);
  }
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'diary-lock';
    dialog.setAttribute('aria-labelledby', 'diary-lock-title');
    dialog.innerHTML = `<form><span class="diary-lock__eyebrow">PRIVATE JOURNAL</span><h2 id="diary-lock-title"></h2><label><span></span><input type="password" autocomplete="current-password" required maxlength="128" /></label><p role="alert" class="diary-lock__error"></p><div class="diary-lock__buttons"><button type="button" class="diary-lock__cancel"></button><button type="submit"></button></div></form>`;
    dialog.querySelector('h2').textContent = t.title;
    dialog.querySelector('label span').textContent = t.label;
    const input = dialog.querySelector('input'), submit = dialog.querySelector('[type=submit]');
    const cancel = dialog.querySelector('[type=button]'), error = dialog.querySelector('[role=alert]');
    submit.textContent = t.enter; cancel.textContent = t.cancel;
    let finished = false;
    const finish = result => {
      if (finished) return;
      finished = true; input.value = ''; dialog.close(); dialog.remove(); resolve(result);
    };
    cancel.addEventListener('click', () => finish(false));
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
    dialog.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault(); error.textContent = ''; submit.disabled = true; submit.textContent = t.checking;
      try {
        const response = await fetch('/api/diary/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: input.value }), credentials: 'same-origin', signal: AbortSignal.timeout(20000) });
        if (response.ok) { finish(true); return; }
        error.textContent = response.status === 401 ? t.wrong : response.status === 429 ? t.busy : t.unavailable;
      } catch { error.textContent = t.unavailable; }
      if (!finished) { input.value = ''; submit.disabled = false; submit.textContent = t.enter; input.focus(); }
    });
    document.body.append(dialog); dialog.showModal(); input.focus();
  });
}
