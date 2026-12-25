// 静态部署专用：拦截 /api/* 请求，返回 config.js 里的静态数据，
// 让贺卡在没有 Python 后端的情况下也能完整运行（信件/照片/音乐/外观）。
(function () {
  const realFetch = window.fetch.bind(window);
  const cfg = window.CARD_CONFIG || {};

  const json = (data, status) => new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' }
  });

  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';

    if (url.indexOf('/api/letter') === 0) return Promise.resolve(json(cfg.letter || null));
    if (url.indexOf('/api/photos') === 0) return Promise.resolve(json(cfg.photos || []));
    if (url.indexOf('/api/music') === 0) return Promise.resolve(json(cfg.music || []));
    if (url.indexOf('/api/state') === 0) {
      return Promise.resolve(json({ available: false, hands: [], error: '', demo: false, native: false }));
    }
    if (url.indexOf('/api/hands') === 0) {
      return Promise.resolve(json({ error: '网页版不支持手势控制，请点击「自动演示」查看贺卡' }, 503));
    }
    return realFetch(input, init);
  };

  // 静态版没有手势后端，隐藏「手势控制 / 手势窗口」入口，让收件人界面更清爽
  document.addEventListener('DOMContentLoaded', () => {
    if (window.CARD_CONFIG && window.CARD_CONFIG.handDisabled) {
      for (const id of ['#hand-control', '#hand-preview-toggle', '#hand-preview']) {
        const el = document.querySelector(id);
        if (el) el.style.display = 'none';
      }
    }
  });
})();
