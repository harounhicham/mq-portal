(() => {
  const d = document;
  if (!d.querySelector('.pg-foot')) {
    const f = d.createElement('footer');
    f.className = 'pg-foot';
    f.innerHTML = '<span>CFPA Saoudi Mohamed Ben Larbi – Négrine · مركز التكوين المهني والتمهين سعودي محمد بن العربي – نقرين</span><span>عامل في الميكرو معلوماتية · INT1202</span>';
    d.body.appendChild(f);
  }
  addEventListener('message', e => {
    const m = e.data;
    if (m && m.type === 'theme') d.documentElement.dataset.pgTheme = m.theme;
  });
  try { parent.postMessage({ type: 'lesson-ready' }, '*'); } catch (_) {}
})();
