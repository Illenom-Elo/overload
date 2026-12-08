/* Overload in-game feedback overlay (F2). Shared by all games.
 * Posts to ../api/feedback (relative to the game page) and queues locally on failure.
 */
(() => {
  if (window.__OVERLOAD_FEEDBACK_READY__) return;
  window.__OVERLOAD_FEEDBACK_READY__ = true;

  const meta = document.querySelector('meta[name="overload-game"]');
  const GAME = (meta && meta.content) || 'unknown';
  const QUEUE_KEY = 'overload_feedback_queue_v1';
  const STATUS_KEY = 'overload_feedback_status_v1';
  const API = new URL('../api/feedback', location.href).toString();
  const MAX_SHOT = 700000;

  const errors = [];
  const origError = console.error.bind(console);
  console.error = (...args) => {
    try {
      const text = args.map(a => (typeof a === 'string' ? a : String(a))).join(' ').slice(0, 300);
      errors.push(text);
      if (errors.length > 20) errors.shift();
    } catch (_) {}
    origError(...args);
  };

  let fps = null;
  let frames = 0;
  let t0 = performance.now();
  const sample = () => {
    frames += 1;
    const now = performance.now();
    if (now - t0 >= 1000) {
      fps = Math.round((frames * 1000) / (now - t0));
      frames = 0;
      t0 = now;
    }
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);

  function biggestCanvas() {
    let best = null;
    let area = 0;
    document.querySelectorAll('canvas').forEach(c => {
      const a = (c.width || 0) * (c.height || 0);
      if (a > area) { area = a; best = c; }
    });
    return best;
  }

  function screenshot() {
    try {
      const c = biggestCanvas();
      if (!c || !c.width || !c.height) return '';
      const scale = Math.min(1, 960 / c.width);
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(c.width * scale));
      out.height = Math.max(1, Math.round(c.height * scale));
      out.getContext('2d').drawImage(c, 0, 0, out.width, out.height);
      const url = out.toDataURL('image/jpeg', 0.7);
      return url.length <= MAX_SHOT ? url : '';
    } catch (_) {
      return '';
    }
  }

  function snapshotState() {
    try {
      if (typeof window.__DD_GET_SAVE_SNAPSHOT__ === 'function') return window.__DD_GET_SAVE_SNAPSHOT__();
      if (typeof window.__OVERLOAD_DEBUG_STATE__ === 'function') return window.__OVERLOAD_DEBUG_STATE__();
      if (window.__OVERLOAD_STATE__) return window.__OVERLOAD_STATE__;
    } catch (_) {}
    return { title: document.title, href: location.href };
  }

  const root = document.createElement('div');
  root.id = 'ovfb-root';
  root.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:none;';
  root.innerHTML = `
    <div style="position:absolute;inset:0;background:rgba(4,8,18,.62);backdrop-filter:blur(2px)"></div>
    <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);background:#121a2e;color:#e8eeff;border:1px solid #3b5488;border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.55);font:14px/1.5 'PingFang SC','Microsoft YaHei',system-ui,sans-serif;padding:18px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <strong style="font-size:16px">报个问题 <span style="color:#7f93b8;font-weight:400;font-size:12px">F2 / Esc 关闭</span></strong>
        <button id="ovfb-close" style="all:unset;cursor:pointer;color:#9db0d4;padding:4px 8px">✕</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <select id="ovfb-cat" style="flex:1;background:#0c1426;color:#e8eeff;border:1px solid #31466f;border-radius:8px;padding:7px">
          <option value="bug">卡死/闪退</option>
          <option value="feel">操作手感</option>
          <option value="balance">数值平衡</option>
          <option value="visual">视觉表现</option>
          <option value="onboarding">引导/理解</option>
          <option value="perf">性能/掉帧</option>
          <option value="other">其他</option>
        </select>
        <select id="ovfb-sev" style="width:104px;background:#0c1426;color:#e8eeff;border:1px solid #31466f;border-radius:8px;padding:7px">
          <option value="3">严重</option>
          <option value="2" selected>一般</option>
          <option value="1">轻微</option>
        </select>
      </div>
      <textarea id="ovfb-text" rows="4" placeholder="一句话说清：在哪、做了什么、发生了什么、你期望怎样"
        style="width:100%;box-sizing:border-box;background:#0c1426;color:#e8eeff;border:1px solid #31466f;border-radius:8px;padding:9px;resize:vertical"></textarea>
      <div style="margin:8px 0 12px;color:#7f93b8;font-size:12px">自动附带截图、FPS、控制台报错与游戏状态</div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button id="ovfb-cancel" style="all:unset;cursor:pointer;padding:8px 14px;border-radius:8px;background:#1b2742;color:#c8d6f0">取消</button>
        <button id="ovfb-send" style="all:unset;cursor:pointer;padding:8px 16px;border-radius:8px;background:#3f7cff;color:#fff;font-weight:600">提交</button>
      </div>
    </div>`;
  document.documentElement.appendChild(root);

  const toast = document.createElement('div');
  toast.style.cssText = 'all:initial;position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;background:#16233d;color:#e8eeff;border:1px solid #3b5488;border-radius:10px;padding:10px 16px;font:13px/1.4 system-ui;opacity:0;transition:opacity .2s;pointer-events:none';
  document.documentElement.appendChild(toast);
  let toastTimer = 0;
  function say(text, ms = 1800) {
    toast.textContent = text;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, ms);
  }

  function open() {
    root.style.display = 'block';
    setTimeout(() => document.getElementById('ovfb-text').focus(), 30);
  }
  function close() {
    root.style.display = 'none';
  }

  function queue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (_) { return []; }
  }
  function setQueue(items) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-5))); } catch (_) {}
  }

  async function post(payload) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!res.ok) throw new Error('http_' + res.status);
    return res.json().catch(() => ({ ok: true }));
  }

  let flushing = false;
  async function flush() {
    if (flushing || !navigator.onLine) return;
    flushing = true;
    try {
      let items = queue();
      while (items.length) {
        try {
          await post(items[0].payload);
          items = items.slice(1);
          setQueue(items);
        } catch (_) {
          break;
        }
      }
    } finally {
      flushing = false;
    }
  }

  async function submit() {
    const text = document.getElementById('ovfb-text').value.trim();
    if (!text) { say('先写一句问题'); return; }
    const payload = {
      game: GAME,
      category: document.getElementById('ovfb-cat').value,
      severity: Number(document.getElementById('ovfb-sev').value),
      text: text.slice(0, 2000),
      url: location.href,
      viewport: window.innerWidth + 'x' + window.innerHeight,
      ua: navigator.userAgent.slice(0, 200),
      fps,
      state: snapshotState(),
      consoleErrors: errors.slice(-10),
      screenshot: screenshot(),
    };
    const btn = document.getElementById('ovfb-send');
    btn.textContent = '提交中…';
    try {
      await post(payload);
      say('已提交，问题已入账');
      document.getElementById('ovfb-text').value = '';
      close();
    } catch (_) {
      setQueue(queue().concat([{ at: Date.now(), payload }]));
      say('服务暂不可用，已存本地，联网后自动补投', 2400);
      close();
    } finally {
      btn.textContent = '提交';
    }
  }

  document.getElementById('ovfb-close').addEventListener('click', close);
  document.getElementById('ovfb-cancel').addEventListener('click', close);
  document.getElementById('ovfb-send').addEventListener('click', submit);
  root.addEventListener('click', e => { if (e.target === root.firstElementChild) close(); });

  const btn = document.createElement('button');
  btn.id = 'ovfb-open';
  btn.textContent = '报问题 F2';
  btn.style.cssText = 'all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483000;cursor:pointer;background:rgba(18,26,46,.78);color:#9db0d4;border:1px solid #31466f;border-radius:999px;padding:5px 10px;font:12px/1 system-ui;opacity:.55';
  btn.addEventListener('mouseenter', () => { btn.style.opacity = '.95'; });
  btn.addEventListener('mouseleave', () => { btn.style.opacity = '.55'; });
  btn.addEventListener('click', open);
  document.documentElement.appendChild(btn);

  window.addEventListener('keydown', e => {
    if (e.key === 'F2') { e.preventDefault(); root.style.display === 'block' ? close() : open(); }
    else if (e.key === 'Escape' && root.style.display === 'block') { e.preventDefault(); close(); }
  }, true);

  window.addEventListener('online', flush);
  setTimeout(flush, 1500);
  setInterval(flush, 60000);

  window.__OVERLOAD_FEEDBACK__ = { open, close, submit, api: API, game: GAME };
})();
