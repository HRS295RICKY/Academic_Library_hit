(function () {
  const qs = (s, root = document) => root.querySelector(s);
  const qsa = (s, root = document) => Array.from(root.querySelectorAll(s));

  const els = {
    year: qs('#year'),
    search: qs('#search'),
    semester: qs('#semesterFilter'),
    type: qs('#typeFilter'),
    subjects: qs('#subjects'),
    themeToggle: qs('#themeToggle'),
    openFavorites: qs('#openFavorites'),
    favoritesModal: qs('#favoritesModal'),
    favoritesList: qs('#favoritesList'),
    clearFavorites: qs('#clearFavorites'),
    exportJson: qs('#exportJson'),
    importJson: qs('#importJson'),
    importFile: qs('#importFile'),
  };

  // Utilities
  const storage = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
  };

  const state = {
    favorites: storage.get('acadlib:favorites', []), // array of {subject,label,url,type}
    favSubjects: storage.get('acadlib:favSubjects', []), // array of subject ids
    theme: storage.get('acadlib:theme', null),
  };

  // Proxy configuration
  const ENABLE_PROXY = false; // disable proxy by default for static site
  const PROXY_PREFIX = '/proxy?url='; // change to your proxy route if different
  function toProxy(u) {
    try {
      const url = new URL(u, location.origin);
      return PROXY_PREFIX + encodeURIComponent(url.href);
    } catch { return u; }
  }
  function isAlreadyProxied(href) {
    return href.startsWith(PROXY_PREFIX) || href.includes(PROXY_PREFIX);
  }
  function isExternal(href) {
    try {
      const url = new URL(href, location.origin);
      return url.origin !== location.origin;
    } catch { return false; }
  }
  function shouldSkip(href) {
    return href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('data:');
  }
  function rewriteAllLinksToProxy(root = document) {
    if (!ENABLE_PROXY) return; // no-op when proxy disabled
    const anchors = qsa('a[href]', root);
    anchors.forEach(a => {
      const href = a.getAttribute('href') || '';
      if (!href || shouldSkip(href)) return;
      const abs = (() => { try { return new URL(href, location.origin).href; } catch { return href; }})();
      if (isAlreadyProxied(href) || isAlreadyProxied(abs)) return;
      if (isExternal(abs)) {
        a.setAttribute('href', toProxy(abs));
      }
    });
  }

  // Init year
  if (els.year) els.year.textContent = String(new Date().getFullYear());

  // Theme handling
  function applyTheme(theme) {
    if (!theme) return;
    document.documentElement.setAttribute('data-theme', theme);
    els.themeToggle.textContent = theme === 'light' ? '🌞' : '🌙';
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    storage.set('acadlib:theme', next);
    applyTheme(next);
  }
  applyTheme(state.theme || 'dark');
  els.themeToggle?.addEventListener('click', toggleTheme);

  // Subject expand/collapse and favorites
  function setupSubjects() {
    qsa('.subject').forEach(subject => {
      const toggle = qs('.subject-toggle', subject);
      const panel = qs('.subject-panel', subject);
      const favBtn = qs('.favorite-subject', subject);
      const id = subject.getAttribute('data-subject');

      // Restore fav state
      if (state.favSubjects.includes(id)) {
        favBtn.classList.add('active');
        favBtn.textContent = '★';
        favBtn.setAttribute('aria-pressed', 'true');
      }

      toggle?.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });

  // Clicking a semester card or a special link in the syllabus section
  const syllabus = document.getElementById('syllabus');
  syllabus?.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[data-scroll-to-subject]');
    if (anchor) {
      e.preventDefault();
      const subjectId = anchor.dataset.scrollToSubject;
      const targetSubject = qs(`.subject[data-subject="${subjectId}"]`);
      if (targetSubject) {
        targetSubject.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const toggle = qs('.subject-toggle', targetSubject);
        if (toggle && toggle.getAttribute('aria-expanded') === 'false') {
          setTimeout(() => toggle.click(), 300); // Click after scroll settles
        }
      }
      return;
    }

    const btn = e.target.closest('.subject-toggle');
    if (btn) {
      const subject = btn.closest('.subject');
      const sem = subject?.getAttribute('data-semester');
      if (!sem) return;
      if (els.semester) {
        els.semester.value = sem;
        applyFilters();
      }
      const target = document.getElementById('subjects');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

      favBtn?.addEventListener('click', () => {
        const idx = state.favSubjects.indexOf(id);
        if (idx >= 0) { state.favSubjects.splice(idx, 1); }
        else { state.favSubjects.push(id); }
        storage.set('acadlib:favSubjects', state.favSubjects);
        favBtn.classList.toggle('active');
        favBtn.textContent = favBtn.classList.contains('active') ? '★' : '☆';
      });

      // Link-level favorites
      qsa('ul.links li', subject).forEach(li => {
        const a = qs('a', li);
        const save = qs('.save', li);
        const url = a?.href;
        const sLabel = a?.textContent?.trim() || a?.getAttribute('href') || '';
        const type = a?.dataset.type || '';

        if (!a || !save) return;

        // Set initial star if already favorited
        const existing = state.favorites.find(f => f.url === url);
        if (existing) save.classList.add('active');
        save.textContent = save.classList.contains('active') ? '★' : '☆';

        save.addEventListener('click', () => {
          const pos = state.favorites.findIndex(f => f.url === url);
          if (pos >= 0) {
            state.favorites.splice(pos, 1);
          } else {
            state.favorites.push({ subject: id, label: sLabel, url, type });
          }
          storage.set('acadlib:favorites', state.favorites);
          save.classList.toggle('active');
          save.textContent = save.classList.contains('active') ? '★' : '☆';
        });
      });
    });
  }

  function normalize(str) {
    return (str || '').toLowerCase();
  }

  // Search and filters
  function applyFilters() {
    const term = normalize(els.search?.value);
    const sem = els.semester?.value || '';
    const type = els.type?.value || '';

    qsa('.subject').forEach(subject => {
      const tags = normalize(subject.getAttribute('data-tags'));
      const title = normalize(qs('h2', subject)?.textContent || '');

      // Filter by semester
      const semOk = !sem || subject.getAttribute('data-semester') === sem;

      // Filter by text: subject title or tags or any link text
      let textOk = true;
      if (term) {
        textOk = title.includes(term) || tags.includes(term);
        if (!textOk) {
          textOk = qsa('a', subject).some(a => normalize(a.textContent).includes(term));
        }
      }

      // Filter by link type: at least one link must match type
      let typeOk = true;
      if (type) {
        typeOk = qsa('a', subject).some(a => (a.dataset.type || '') === type);
      }

      subject.style.display = (semOk && textOk && typeOk) ? '' : 'none';
    });
  }

  els.search?.addEventListener('input', applyFilters);
  els.semester?.addEventListener('change', applyFilters);
  els.type?.addEventListener('change', applyFilters);

  // Favorites modal
  function renderFavorites() {
    if (!els.favoritesList) return;
    els.favoritesList.innerHTML = '';
    state.favorites.forEach(f => {
      const li = document.createElement('li');
      li.innerHTML = `
        <a href="${f.url}" target="_blank" rel="noopener" data-type="${f.type || ''}">${f.label}</a>
        <button class="btn small remove">Remove</button>
      `;
      const btn = qs('.remove', li);
      btn.addEventListener('click', () => {
        const idx = state.favorites.findIndex(x => x.url === f.url);
        if (idx >= 0) state.favorites.splice(idx, 1);
        storage.set('acadlib:favorites', state.favorites);
        renderFavorites();
        // Update stars on main list
        qsa('.links .save').forEach(s => {
          const a = s.parentElement?.querySelector('a');
          if (a && a.href === f.url) {
            s.classList.remove('active');
            s.textContent = '☆';
          }
        });
      });
      els.favoritesList.appendChild(li);
    });
    if (state.favorites.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No favorites yet. Click ★ next to a link to save it here.';
      els.favoritesList.appendChild(empty);
    }
  }

  els.openFavorites?.addEventListener('click', (e) => {
    e.preventDefault();
    renderFavorites();
    els.favoritesModal?.showModal();
  });
  els.clearFavorites?.addEventListener('click', () => {
    state.favorites = [];
    storage.set('acadlib:favorites', state.favorites);
    renderFavorites();
    // Reset stars on main list
    qsa('.links .save').forEach(s => { s.classList.remove('active'); s.textContent = '☆'; });
  });

  // Export / Import favorites JSON
  els.exportJson?.addEventListener('click', (e) => {
    e.preventDefault();
    const data = { favorites: state.favorites, favSubjects: state.favSubjects };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'academic-library-favorites.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  els.importJson?.addEventListener('click', (e) => {
    e.preventDefault();
    els.importFile?.click();
  });
  els.importFile?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      if (Array.isArray(json?.favorites)) {
        state.favorites = json.favorites;
        storage.set('acadlib:favorites', state.favorites);
      }
      if (Array.isArray(json?.favSubjects)) {
        state.favSubjects = json.favSubjects;
        storage.set('acadlib:favSubjects', state.favSubjects);
      }
      renderFavorites();
      // Reflect subject favorites
      qsa('.favorite-subject').forEach(btn => {
        const subject = btn.closest('.subject');
        const id = subject?.getAttribute('data-subject');
        if (!id) return;
        const active = state.favSubjects.includes(id);
        btn.classList.toggle('active', active);
        btn.textContent = active ? '★' : '☆';
      });
    } catch (err) {
      alert('Invalid JSON file.');
    } finally {
      e.target.value = '';
    }
  });

  // Keyboard navigation improvements
  els.subjects?.addEventListener('keydown', (e) => {
    const current = e.target.closest('.subject');
    if (!current) return;
    if (e.key === 'Enter' || e.key === ' ') {
      const toggle = qs('.subject-toggle', current);
      if (document.activeElement === toggle) {
        e.preventDefault();
        toggle.click();
      }
    }
  });

  // Mount
  // Proxy external links first so favorites use proxied URLs (if enabled)
  rewriteAllLinksToProxy();
  setupSubjects();
  applyFilters();
})();
