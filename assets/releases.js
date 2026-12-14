'use strict';
(() => {
  const org = 'Ekikak-wg';
  const releases = repo => 'https://github.com/' + org + '/' + repo + '/releases';
  const link = (selector, url) => { const node = document.querySelector(selector); if (node) node.href = url; };
  const labels = new Map();
  function label(selector, text) {
    const node = document.querySelector(selector);
    if (node) node.textContent = text;
  }
  async function latest(repo) {
    const r = await fetch('https://api.github.com/repos/' + org + '/' + repo + '/releases/latest', {
      cache: 'no-cache', credentials: 'omit', signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw Error('GitHub ' + r.status);
    const release = await r.json();
    if (release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(release.tag_name)) throw Error('Invalid release');
    const version = release.tag_name.slice(1);
    const asset = name => {
      const expected = releases(repo) + '/download/' + release.tag_name + '/' + name;
      return release.assets.some(a => a.name === name && a.state === 'uploaded' &&
        a.size > 0 && a.browser_download_url === expected) ? expected : null;
    };
    return { version, notes: releases(repo) + '/tag/' + release.tag_name,
      setup:asset('Sonar-' + version + '-win-x64-setup.exe'),
      portable:asset('Sonar-' + version + '-win-x64-portable.zip'),
      apk:asset('Sonar-android-' + version + '.apk') };
  }
  const redirect = document.body.dataset.download === 'true';
  const file = new URLSearchParams(location.search).get('file');
  async function update(repo) {
    const fallback = releases(repo) + '/latest';
    const current = await latest(repo).catch(() => null);
    if (redirect) {
      const url = ['setup','portable','apk'].includes(file) && current?.[file];
      link('#manual', url || fallback);
      label('#status', url ? 'Sonar ' + current.version : 'Выберите файл в последнем выпуске GitHub');
      location.replace(url || fallback);
      return;
    }
    if (repo === 'Sonar-android') {
      link('.android-download a.button', current?.apk || fallback);
      label('.android-download span', current?.apk ? 'Android 8.0+ · APK ' + current.version : 'Android 8.0+ · APK на GitHub');
      return;
    }
    link('.download-actions .button-blue', current?.setup || fallback);
    link('.download-actions .button-outline', current?.portable || fallback);
    link('.download-meta a', current?.notes || fallback);
    const version = current ? 'Версия ' + current.version : 'Последний выпуск на GitHub';
    label('.download-meta span:nth-child(2)', version);
    label('.footer-bottom span:nth-child(2)', version);
    const info = document.querySelector('.space-provenance');
    if (info) {
      if (!labels.has(info)) labels.set(info,info.textContent.split(' Стабильная версия для Windows')[0]);
      info.textContent = labels.get(info) + (current ? ' Стабильная версия для Windows — ' + current.version + '.' : '');
    }
  }
  let last = 0;
  function refresh() {
    if (Date.now() - last < 15 * 60 * 1000) return;
    last = Date.now();
    update('Sonar');
    update('Sonar-android');
  }
  if (redirect) update(file === 'apk' ? 'Sonar-android' : 'Sonar');
  else {
    window.addEventListener('load', refresh, {once:true});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    setInterval(() => { if (!document.hidden) refresh(); }, 15 * 60 * 1000);
  }
})();
