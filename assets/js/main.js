/**
 * main.js
 * Handles: loading team.json / projects.json, rendering language-aware
 * cards, the team bio modal, the project status filter, the ticker,
 * mobile nav, sticky-nav shadow, the animated stat counters, the scroll
 * reveals, the homepage previews of ongoing projects and team faces, and
 * the shuffled photo mosaic on the team page.
 */
(function () {
  'use strict';

  let teamData = [];
  let projectsData = [];
  let alumniData = [];
  let activeFilter = 'all';
  let lastFocusedEl = null;

  // ---------- helpers ----------
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function initials(name) {
    return name
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  function localized(field, lang) {
    if (!field) return '';
    return field[lang] || field.en || field.es || Object.values(field)[0] || '';
  }

  // Fills a container with an initials fallback, then swaps in the real
  // photo only if it loads (repo ships without real /public assets).
  // `position` is a CSS object-position value (e.g. "center top", "50% 20%")
  // so individual portraits can be re-centered without cropping the source file.
  function setPhoto(container, photoPath, name, position) {
    container.textContent = initials(name);
    if (!photoPath) return;
    const img = new Image();
    img.alt = name;
    img.style.objectPosition = position || 'center';
    img.onload = () => {
      container.textContent = '';
      container.appendChild(img);
    };
    img.onerror = () => {
      /* keep initials fallback */
    };
    img.src = photoPath;
  }

  // ---------- data loading ----------
  // Only fetches what the current page actually renders. A failed fetch
  // leaves that list empty, so the rest of the page still works and the
  // stat counters fall back to the numbers written in the HTML.
  async function loadData() {
    const needs = (ids, source) =>
      ids.some((id) => document.getElementById(id)) ||
      !!document.querySelector(`[data-count-from="${source}"]`);
    const load = (url, assign) =>
      fetch(url)
        .then((r) => r.json())
        .then(assign)
        .catch(() => {});

    const jobs = [];
    if (needs(['teamGrid', 'teamFaces', 'teamMosaic'], 'team')) {
      jobs.push(load('data/team.json', (d) => (teamData = d)));
    }
    if (needs(['projectsGrid', 'projectsPreview'], 'projects')) {
      jobs.push(load('data/projects.json', (d) => (projectsData = d)));
    }
    if (document.getElementById('alumniList')) {
      jobs.push(load('data/alumni.json', (d) => (alumniData = d)));
    }
    await Promise.all(jobs);
  }

  // ---------- team ----------
  function renderTeam() {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    const lang = window.i18n.getLang();
    grid.innerHTML = '';

    teamData.forEach((member) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'team-card';
      card.innerHTML = `
        <div class="team-photo"></div>
        <div class="team-meta">
          <h3>${escapeHtml(member.name)}</h3>
          <p>${escapeHtml(localized(member.role, lang))}</p>
        </div>
      `;
      setPhoto(card.querySelector('.team-photo'), member.photo, member.name, member.photoPosition);
      card.addEventListener('click', () => openTeamModal(member));
      grid.appendChild(card);
    });
  }

  const LINK_ICONS = {
    linkedin:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="7.5" y1="10" x2="7.5" y2="17"/><circle cx="7.5" cy="6.8" r="1"/><path d="M11.5 17v-4.2c0-1.6 1-2.6 2.4-2.6 1.3 0 2.1.9 2.1 2.6V17"/></svg>',
    website:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg>',
    twitter:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M22 5.9c-.7.3-1.5.6-2.3.7a4 4 0 0 0 1.8-2.2 8 8 0 0 1-2.5 1 4 4 0 0 0-6.9 3.6A11.4 11.4 0 0 1 3.9 4.6a4 4 0 0 0 1.2 5.3c-.6 0-1.2-.2-1.7-.5v.1a4 4 0 0 0 3.2 3.9c-.6.2-1.2.2-1.8.1a4 4 0 0 0 3.7 2.8A8 8 0 0 1 2 18.4a11.3 11.3 0 0 0 6.1 1.8c7.4 0 11.4-6.1 11.4-11.4v-.5c.8-.6 1.4-1.3 2-2.1-.7.3-1.5.5-2.3.6Z"/></svg>'
  };

  function renderMemberLinks(container, links) {
    container.innerHTML = '';
    if (!links) return;
    Object.keys(LINK_ICONS).forEach((key) => {
      const url = links[key];
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', key.charAt(0).toUpperCase() + key.slice(1));
      a.innerHTML = LINK_ICONS[key];
      container.appendChild(a);
    });
  }

  function openTeamModal(member) {
    const lang = window.i18n.getLang();
    const overlay = document.getElementById('teamModal');
    document.getElementById('modalName').textContent = member.name;
    document.getElementById('modalRole').textContent = localized(member.role, lang);
    document.getElementById('modalBio').textContent = localized(member.bio, lang);
    renderMemberLinks(document.getElementById('modalLinks'), member.links);
    setPhoto(document.getElementById('modalPhotoInner'), member.photo, member.name, member.photoPosition);

    lastFocusedEl = document.activeElement;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    document.getElementById('modalClose').focus();
  }

  function closeTeamModal() {
    const overlay = document.getElementById('teamModal');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocusedEl) lastFocusedEl.focus();
  }

  function initModal() {
    const overlay = document.getElementById('teamModal');
    if (!overlay) return; // this page has no team modal (e.g. projects.html)
    document.getElementById('modalClose').addEventListener('click', closeTeamModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeTeamModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) closeTeamModal();
    });
  }

  // ---------- team mosaic (team page) ----------
  // Replaces a static group photo that would date quickly: every member
  // photo in team.json is packed into a random grid of mixed tile sizes,
  // so the band looks different on each visit. Hovering (or dragging a
  // finger across it) spotlights a person; clicking opens their bio. Tiles
  // also swap photos now and then while the band is on screen.
  const MOSAIC_SHAPES = [
    { w: 1, h: 1, weight: 5 },
    { w: 2, h: 1, weight: 2 },
    { w: 1, h: 2, weight: 3 },
    { w: 2, h: 2, weight: 2 }
  ];
  const MOSAIC_SWAP_MS = 2800;
  const mosaic = { members: [], tiles: [], cols: 0, rows: 0, timer: null, visible: false, paused: false };

  function shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function pickWeighted(options) {
    const total = options.reduce((sum, o) => sum + o.weight, 0);
    let roll = Math.random() * total;
    return options.find((o) => (roll -= o.weight) < 0) || options[0];
  }

  // Packs the grid column by column with no holes: at each empty cell,
  // choose a random shape that still fits. When there are more cells than
  // photos, bigger shapes get extra weight so faces repeat less often.
  function packMosaic(cols, rows, photoCount) {
    const taken = Array.from({ length: rows }, () => new Array(cols).fill(false));
    const fits = (r, c, shape) => {
      if (r + shape.h > rows || c + shape.w > cols) return false;
      for (let dr = 0; dr < shape.h; dr++) {
        for (let dc = 0; dc < shape.w; dc++) {
          if (taken[r + dr][c + dc]) return false;
        }
      }
      return true;
    };
    const crowded = cols * rows > photoCount * 1.3;
    // On narrow bands a 2x2 tile would swallow too much of the strip.
    const shapes = cols < 6 ? MOSAIC_SHAPES.filter((s) => s.w * s.h < 4) : MOSAIC_SHAPES;
    const slots = [];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (taken[r][c]) continue;
        const options = shapes.filter((s) => fits(r, c, s)).map((s) => ({
          ...s,
          weight: crowded && s.w * s.h > 1 ? s.weight * 2 : s.weight
        }));
        const shape = pickWeighted(options);
        for (let dr = 0; dr < shape.h; dr++) {
          for (let dc = 0; dc < shape.w; dc++) taken[r + dr][c + dc] = true;
        }
        slots.push({ row: r, col: c, w: shape.w, h: shape.h });
      }
    }
    return slots;
  }

  function mosaicGeometry(el) {
    const height = el.clientHeight || 360;
    const rows = height < 330 ? 2 : 3;
    const cell = height / rows;
    const cols = Math.max(5, Math.round(el.clientWidth / cell));
    return { cols, rows };
  }

  function setTilePhoto(tile, member) {
    const lang = window.i18n.getLang();
    tile.member = member;
    tile.img.src = member.photo;
    tile.img.alt = '';
    tile.img.style.objectPosition = member.photoPosition || 'center 30%';
    tile.label.innerHTML = `${escapeHtml(member.name)}<small>${escapeHtml(localized(member.role, lang))}</small>`;
  }

  function buildMosaic(animate) {
    const el = document.getElementById('teamMosaic');
    const { cols, rows } = mosaicGeometry(el);
    mosaic.cols = cols;
    mosaic.rows = rows;
    el.style.setProperty('--mosaic-cols', cols);
    el.style.setProperty('--mosaic-rows', rows);
    el.innerHTML = '';
    el.classList.remove('has-active');

    // Shuffle once, then cycle through the deck so repeats sit far apart.
    const deck = shuffled(mosaic.members);
    mosaic.tiles = packMosaic(cols, rows, deck.length).map((slot, i) => {
      const node = document.createElement('div');
      node.className = 'mosaic-tile';
      node.style.gridColumn = `${slot.col + 1} / span ${slot.w}`;
      node.style.gridRow = `${slot.row + 1} / span ${slot.h}`;
      const img = document.createElement('img');
      img.decoding = 'async';
      img.draggable = false;
      const label = document.createElement('span');
      label.className = 'mosaic-name';
      node.append(img, label);
      el.appendChild(node);

      const tile = { node, img, label, member: null };
      node.tile = tile;
      setTilePhoto(tile, deck[i % deck.length]);
      const delay = animate ? 60 + Math.random() * 520 : 0;
      setTimeout(() => node.classList.add('is-in'), delay);
      return tile;
    });
  }

  function setActiveTile(node) {
    const el = document.getElementById('teamMosaic');
    el.querySelectorAll('.mosaic-tile.is-active').forEach((t) => {
      if (t !== node) t.classList.remove('is-active');
    });
    if (node) node.classList.add('is-active');
    el.classList.toggle('has-active', !!node);
    mosaic.paused = !!node;
  }

  // Swaps one random tile to a face that is not on screen yet (or, when
  // everyone is already visible, trades photos between two tiles).
  function swapRandomTile() {
    if (mosaic.paused || !mosaic.visible || document.hidden || mosaic.tiles.length < 2) return;
    const shown = new Set(mosaic.tiles.map((t) => t.member));
    const hidden = mosaic.members.filter((m) => !shown.has(m));
    const tile = mosaic.tiles[Math.floor(Math.random() * mosaic.tiles.length)];
    let next;
    if (hidden.length) {
      next = hidden[Math.floor(Math.random() * hidden.length)];
    } else {
      const other = mosaic.tiles[Math.floor(Math.random() * mosaic.tiles.length)];
      if (other === tile) return;
      next = other.member;
      fadeSwap(other, tile.member);
    }
    fadeSwap(tile, next);
  }

  function fadeSwap(tile, member) {
    tile.img.classList.add('is-swapping');
    setTimeout(() => {
      setTilePhoto(tile, member);
      const show = () => tile.img.classList.remove('is-swapping');
      if (tile.img.complete) show();
      else tile.img.addEventListener('load', show, { once: true });
    }, 500);
  }

  function initMosaicInteraction(el) {
    const tileAt = (x, y) => {
      const hit = document.elementFromPoint(x, y);
      return hit && el.contains(hit) ? hit.closest('.mosaic-tile') : null;
    };

    // Mouse: spotlight follows the cursor.
    el.addEventListener('pointerover', (e) => {
      // Ignore the thin gaps between tiles so the spotlight doesn't flicker.
      const node = e.target.closest('.mosaic-tile');
      if (e.pointerType === 'mouse' && node) setActiveTile(node);
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') setActiveTile(null);
    });

    // Touch / pen: dragging a finger sideways sweeps the spotlight across
    // faces (vertical drags still scroll the page, see touch-action).
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.buttons) setActiveTile(tileAt(e.clientX, e.clientY));
    });

    // Mouse clicks open the bio straight away. On touch, the first tap
    // spotlights a face and a second tap on the same face opens it.
    let touchArmed = null;
    let lastPointer = 'mouse';
    el.addEventListener('click', (e) => {
      const node = e.target.closest('.mosaic-tile');
      if (!node) return;
      if (lastPointer !== 'mouse' && touchArmed !== node) {
        touchArmed = node;
        setActiveTile(node);
        return;
      }
      touchArmed = null;
      openTeamModal(node.tile.member);
    });
    el.addEventListener('pointerdown', (e) => {
      lastPointer = e.pointerType || 'mouse';
      if (lastPointer === 'mouse') touchArmed = null;
    });
    document.addEventListener('pointerdown', (e) => {
      if (!el.contains(e.target) && touchArmed) {
        touchArmed = null;
        setActiveTile(null);
      }
    });
  }

  function renderTeamMosaic() {
    const el = document.getElementById('teamMosaic');
    const figure = document.getElementById('teamMosaicFigure');
    if (!el) return;

    // Keep only members whose photo actually loads.
    const withPhoto = teamData.filter((m) => m.photo);
    const checks = withPhoto.map(
      (m) =>
        new Promise((resolve) => {
          const probe = new Image();
          probe.onload = () => resolve(m);
          probe.onerror = () => resolve(null);
          probe.src = m.photo;
        })
    );
    Promise.all(checks).then((results) => {
      mosaic.members = results.filter(Boolean);
      if (!mosaic.members.length) {
        figure.remove();
        return;
      }
      figure.classList.remove('no-photo');
      buildMosaic(true);
      initMosaicInteraction(el);

      document.getElementById('mosaicShuffle').addEventListener('click', () => {
        mosaic.tiles.forEach((t) => t.node.classList.remove('is-in'));
        setTimeout(() => buildMosaic(true), 280);
      });

      // Rebuild only when the number of columns or rows would change.
      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          const { cols, rows } = mosaicGeometry(el);
          if (cols !== mosaic.cols || rows !== mosaic.rows) buildMosaic(false);
        }, 200);
      });

      // Names/roles follow the language switch.
      window.addEventListener('languagechange', () => {
        mosaic.tiles.forEach((t) => setTilePhoto(t, t.member));
      });

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) return;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          mosaic.visible = entries[0].isIntersecting;
        }).observe(el);
      } else {
        mosaic.visible = true;
      }
      mosaic.timer = setInterval(swapRandomTile, MOSAIC_SWAP_MS);
    });
  }

  // ---------- alumni ----------
  function renderAlumni() {
    const list = document.getElementById('alumniList');
    if (!list) return;
    list.innerHTML = '';

    alumniData.forEach((person) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = person.link;
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = `
        <span>${escapeHtml(person.name)}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>
      `;
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  // ---------- projects ----------
  const STATUS_LABEL_KEY = {
    completed: 'projects.filterCompleted',
    ongoing: 'projects.filterOngoing',
    upcoming: 'projects.filterUpcoming',
  };

  function renderProjects() {
    const grid = document.getElementById('projectsGrid');
    if (!grid) return;
    const lang = window.i18n.getLang();
    const dict = window.i18n.getDict();
    grid.innerHTML = '';

    // Ongoing first, then upcoming, then completed; JSON order within each.
    const statusOrder = { ongoing: 0, upcoming: 1, completed: 2 };
    const visible = (
      activeFilter === 'all'
        ? projectsData.slice()
        : projectsData.filter((p) => p.status === activeFilter)
    ).sort((a, b) => (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3));

    visible.forEach((project) => grid.appendChild(buildProjectCard(project, lang, dict)));
  }

  // Homepage: the projects running now. With none running it falls back to
  // upcoming, then completed ones, relabelling the row to match; with no
  // data at all the row is hidden and only the "See all projects" link stays.
  const PREVIEW_LIMIT = 4;
  const PREVIEW_GROUPS = [
    { status: 'ongoing', labelKey: 'projects.runningNow', live: true },
    { status: 'upcoming', labelKey: 'projects.startingSoon', live: false },
    { status: 'completed', labelKey: 'projects.recentlyCompleted', live: false },
  ];

  function renderProjectsPreview() {
    const grid = document.getElementById('projectsPreview');
    const label = document.getElementById('projectsPreviewLabel');
    if (!grid || !label) return;
    const lang = window.i18n.getLang();
    const dict = window.i18n.getDict();
    grid.innerHTML = '';

    let group = null;
    let projects = [];
    for (const candidate of PREVIEW_GROUPS) {
      projects = projectsData.filter((p) => p.status === candidate.status);
      if (projects.length) {
        group = candidate;
        break;
      }
    }

    label.hidden = !group;
    if (!group) return;
    const text = label.querySelector('[data-i18n]');
    text.setAttribute('data-i18n', group.labelKey);
    text.textContent = getPath(dict, group.labelKey);
    label.classList.toggle('is-live', group.live);

    projects
      .slice(0, PREVIEW_LIMIT)
      .forEach((project) => grid.appendChild(buildProjectCard(project, lang, dict)));
  }

  function buildProjectCard(project, lang, dict) {
    const card = document.createElement('article');
    card.className = 'project-card';

    const statusLabel = STATUS_LABEL_KEY[project.status]
      ? getPath(dict, STATUS_LABEL_KEY[project.status])
      : project.status;

    const hasImpact = project.peopleImpacted !== null && project.peopleImpacted !== undefined;
    const hasLink = isHttpUrl(project.url);
    const impactHtml = hasImpact
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4.5 5-6 8-6s6.5 1.5 8 6"/></svg>
          <span>${escapeHtml(formatImpact(project.peopleImpacted, lang))} ${escapeHtml(getPath(dict, 'projects.impacted'))}</span>`
      : '';
    const footerHtml = hasImpact || hasLink
      ? `<div class="project-impact">${impactHtml}</div>`
      : '';

    card.innerHTML = `
      <div class="project-body">
        <span class="status-badge ${project.status}">${escapeHtml(statusLabel)}</span>
        <h3>${escapeHtml(localized(project.name, lang))}</h3>
        <p class="project-desc">${escapeHtml(localized(project.description, lang))}</p>
        ${footerHtml}
      </div>
    `;

    if (hasLink) {
      const link = document.createElement('a');
      link.className = 'project-link';
      link.href = project.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = getPath(dict, 'projects.visit');
      card.querySelector('.project-impact').appendChild(link);
    }

    return card;
  }

  function isHttpUrl(value) {
    return typeof value === 'string' && /^https?:\/\//.test(value);
  }

  // Numbers are localised; strings (e.g. "+100") are shown as written.
  function formatImpact(value, lang) {
    if (typeof value === 'string') return value;
    return Number(value).toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES');
  }

  function getPath(obj, path) {
    return path
      .split('.')
      .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
  }

  function initFilters() {
    const row = document.getElementById('filterRow');
    if (!row) return; // this page has no project filter (e.g. team.html)
    row.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-filter');
      row.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderProjects();
    });
  }

  // ---------- team faces (homepage) ----------
  const MAX_FACES = 7;

  function renderTeamFaces() {
    const stack = document.getElementById('teamFaces');
    if (!stack || !teamData.length) return;
    stack.innerHTML = '';
    teamData.slice(0, MAX_FACES).forEach((member) => {
      const face = document.createElement('span');
      face.className = 'face';
      setPhoto(face, member.photo, member.name, member.photoPosition);
      stack.appendChild(face);
    });
    const rest = teamData.length - MAX_FACES;
    if (rest > 0) {
      const more = document.createElement('span');
      more.className = 'face face-more';
      more.textContent = `+${rest}`;
      stack.appendChild(more);
    }
  }

  // ---------- ticker ----------
  function renderTicker() {
    const track = document.getElementById('tickerTrack');
    if (!track) return;
    const dict = window.i18n.getDict();
    const phrases = [dict.ticker.phrase1, dict.ticker.phrase2, dict.ticker.phrase3];
    const sequence = [...phrases, ...phrases, ...phrases];
    track.innerHTML = sequence.map((p) => `<span>${escapeHtml(p)}</span>`).join('') +
      sequence.map((p) => `<span>${escapeHtml(p)}</span>`).join(''); // doubled for seamless loop
  }

  // ---------- stat counters ----------
  // Counters marked data-count-from="team" / "projects" show the length of
  // that data file, so they never drift from the Team and Projects pages.
  function initStatCounters() {
    const items = document.querySelectorAll('.stat-number[data-count]');
    if (!items.length) return;

    const sources = { team: teamData, projects: projectsData };
    items.forEach((el) => {
      const data = sources[el.getAttribute('data-count-from')];
      if (data && data.length) el.setAttribute('data-count', data.length);
    });

    const animate = (el) => {
      if (el.getAttribute('data-no-anim') === 'true') return;
      const target = parseInt(el.getAttribute('data-count'), 10) || 0;
      const duration = 1200;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      }
      requestAnimationFrame(tick);
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      items.forEach((el) => (el.textContent = el.getAttribute('data-count')));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animate(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    items.forEach((el) => observer.observe(el));
  }

  // ---------- scroll reveals ----------
  // Marks every [data-reveal] element with data-visible once it scrolls
  // into view, which plays its entrance transition (see MOTION in style.css).
  function initReveals() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.setAttribute('data-visible', ''));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute('data-visible', '');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    items.forEach((el) => observer.observe(el));
  }

  // ---------- nav ----------
  function initNav() {
    const nav = document.getElementById('siteNav');
    const toggle = document.getElementById('navToggle');

    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    nav.querySelectorAll('.nav-links a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---------- init ----------
  document.getElementById('year').textContent = new Date().getFullYear();
  initModal();
  initFilters();
  initNav();
  initReveals();

  loadData().then(() => {
    renderAlumni();
    renderTeamFaces();
    renderTeamMosaic();
    initStatCounters();

    // First paint waits for i18n's initial languagechange event so team/
    // project copy renders in the right language from the start.
    window.addEventListener('languagechange', () => {
      renderTeam();
      renderProjects();
      renderProjectsPreview();
      renderTicker();
    });
    // In case languagechange already fired before data finished loading.
    if (window.i18n.getDict()) {
      renderTeam();
      renderProjects();
      renderProjectsPreview();
      renderTicker();
    }
  });
})();
