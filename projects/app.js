(async function(){
  const GITHUB_USER = 'wtfroichi';
  const projectsGrid = document.getElementById('projectsGrid');
  const detailView = document.getElementById('detailView');
  const listView = document.getElementById('listView');
  const projectDetail = document.getElementById('projectDetail');
  const backBtn = document.getElementById('backBtn');

  function decodeBase64Utf8(base64) {
    const clean = base64.replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  }

  async function loadProjects() {
    try {
      const res = await fetch('/assets/projects.json');
      const list = res.ok ? await res.json() : [];
      renderList(list);
    } catch (e) {
      projectsGrid.innerHTML = '<p style="color:var(--muted)">No se pudieron cargar los proyectos.</p>';
    }
  }

  function renderList(list) {
    projectsGrid.innerHTML = '';
    list.forEach(repo => {
      const div = document.createElement('div');
      div.className = 'project-item';
      div.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <h3 style="margin:0;font-size:16px;"><a href="${repo.html_url}" target="_blank">${repo.name}</a></h3>
          <div style="display:flex;gap:8px;align-items:center">
            ${repo.language ? `<span class="project-meta">${repo.language}</span>` : ''}
            <a href="#/repo/${encodeURIComponent(repo.name)}" class="project-link" style="color:var(--neon);">Abrir</a>
          </div>
        </div>
        <p style="margin:0;color:var(--muted);font-size:14px;">${repo.description || 'Sin descripción'}</p>
      `;
      projectsGrid.appendChild(div);
    });
  }

  async function fetchRepoData(name) {
    const api = `https://api.github.com/repos/${GITHUB_USER}/${name}`;
    const resp = await fetch(api);
    if (!resp.ok) throw new Error('repo not found');
    return await resp.json();
  }

  async function fetchMarkdownHTML(name, filePath = null) {
    const targetPath = filePath || 'README.md';
    const branches = ['main', 'master'];
    for (const branch of branches) {
      try {
        const url = `https://raw.githubusercontent.com/${GITHUB_USER}/${name}/${branch}/${targetPath}?t=${Date.now()}`;
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const buffer = await resp.arrayBuffer();
        const md = new TextDecoder('utf-8').decode(buffer);
        return marked.parse(md);
      } catch (_) {}
    }
    return null;
  }

  function bindInternalDocLinks(repoName) {
    const container = document.getElementById('readmeContent');
    if (!container) return;
    container.querySelectorAll('a').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('#') || href.startsWith('mailto:')) {
        if (href.startsWith('http://') || href.startsWith('https://')) {
          link.setAttribute('target', '_blank');
          link.setAttribute('rel', 'noopener noreferrer');
        }
        return;
      }
      const cleanPath = href.replace(/^\.?\//, '');
      if (cleanPath.toLowerCase().endsWith('.md')) {
        link.style.color = 'var(--neon)';
        link.addEventListener('click', (e) => {
          e.preventDefault();
          location.hash = `#/repo/${encodeURIComponent(repoName)}/doc/${encodeURIComponent(cleanPath)}`;
        });
      }
    });
  }

  async function showRepoDetail(name, docPath = null) {
    listView.classList.add('hidden');
    detailView.classList.remove('hidden');
    projectDetail.innerHTML = '<p style="color:var(--muted)">Cargando proyecto...</p>';
    try {
      const repo = await fetchRepoData(name);
      const html = await fetchMarkdownHTML(name, docPath);
      const isAndenLibre = name.toLowerCase() === 'andenlibre';

      const quickGuidesBar = isAndenLibre ? `
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;padding:12px;border:1px solid rgba(255,255,255,0.08);border-radius:10px;">
          <a href="#/repo/${encodeURIComponent(name)}" style="color:${!docPath ? 'var(--neon)' : 'var(--muted)'};text-decoration:none;font-size:14px;font-weight:600;">📄 README</a>
          <span style="color:var(--muted)">•</span>
          <a href="#/repo/${encodeURIComponent(name)}/doc/${encodeURIComponent('docs/INSTALACION_IOS.md')}" style="color:${docPath === 'docs/INSTALACION_IOS.md' ? 'var(--neon)' : 'var(--muted)'};text-decoration:none;font-size:14px;font-weight:600;">🍎 Guía iOS (AltStore Classic)</a>
          <span style="color:var(--muted)">•</span>
          <a href="#/repo/${encodeURIComponent(name)}/doc/${encodeURIComponent('docs/INSTALACION_ANDROID.md')}" style="color:${docPath === 'docs/INSTALACION_ANDROID.md' ? 'var(--neon)' : 'var(--muted)'};text-decoration:none;font-size:14px;font-weight:600;">🤖 Guía Android (Obtainium / APK)</a>
        </div>
      ` : '';

      projectDetail.innerHTML = `
        <h2 style="color:var(--neon);">${repo.full_name}</h2>
        <p style="color:var(--muted);">${repo.description || ''}</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin:12px 0">
          <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" style="color:var(--neon)">Ver en GitHub</a>
          ${repo.homepage ? `<a href="${repo.homepage}" target="_blank" rel="noopener noreferrer" style="color:var(--neon)">Demo</a>` : ''}
          <span style="color:var(--muted)">• ${repo.language || '—'}</span>
          <span style="color:var(--muted)">• ${repo.stargazers_count} ★</span>
        </div>
        ${quickGuidesBar}
        ${docPath ? `<p style="margin:8px 0 14px;"><a href="#/repo/${encodeURIComponent(name)}" style="color:var(--neon);font-size:14px;">← Volver ao README principal</a></p>` : ''}
        <div id="readmeContent">${html || '<p style="color:var(--muted)">No hay documentación disponible.</p>'}</div>
      `;
      bindInternalDocLinks(name);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      projectDetail.innerHTML = '<p style="color:var(--muted)">No se pudo cargar el proyecto.</p>';
    }
  }

  function handleHash() {
    const hash = location.hash || '';
    const docMatch = hash.match(/^#\/repo\/([^/]+)\/doc\/(.+)$/);
    if (docMatch) {
      const name = decodeURIComponent(docMatch[1]);
      const docPath = decodeURIComponent(docMatch[2]);
      showRepoDetail(name, docPath);
      return;
    }
    const match = hash.match(/^#\/repo\/(.+)$/);
    if (match) {
      const name = decodeURIComponent(match[1]);
      showRepoDetail(name, null);
    } else {
      detailView.classList.add('hidden');
      listView.classList.remove('hidden');
    }
  }

  backBtn.addEventListener('click', () => { location.hash = ''; });
  window.addEventListener('hashchange', handleHash);

  await loadProjects();
  handleHash();
})();