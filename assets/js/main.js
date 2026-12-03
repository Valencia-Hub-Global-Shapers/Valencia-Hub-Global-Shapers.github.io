/**
 * main.js
 * Handles: loading team.json / projects.json, rendering language-aware
 * cards, the team bio modal, the project status filter, the ticker,
 * mobile nav, sticky-nav shadow, the animated stat counters, the scroll
 * reveals, the homepage previews of ongoing projects and team faces, and
 * the endless photo mosaic on the team page.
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
  // photo in team.json flows through an endless strip that drifts left to
  // right. New blocks of randomly sized tiles are added on the left as old
  // ones leave on the right, so the layout never quite repeats. Hovering
  // slows the strip to a stop and spotlights a person; clicking opens
  // their bio.
  const MOSAIC_SHAPES = [
    { w: 1, h: 1, weight: 5 },
    { w: 2, h: 1, weight: 2 },
    { w: 1, h: 2, weight: 3 },
    { w: 2, h: 2, weight: 2 }
  ];
  const MOSAIC_SPEED = 28; // px per second
  const MOSAIC_GAP = 3; // px, keep in sync with .team-mosaic gap
  const mosaic = {
    members: [],
    deck: [],
    recent: [],
    blocks: [],
    rows: 3,
    cell: 150,
    offset: 0,
    speed: MOSAIC_SPEED,
    hovering: false,
    activeNode: null,
    visible: true,
    lastTime: 0
  };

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

  // Packs a cols x rows block with no holes: at each empty cell, choose a
  // random shape that still fits.
  function packMosaic(cols, rows) {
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
    const slots = [];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (taken[r][c]) continue;
        const shape = pickWeighted(MOSAIC_SHAPES.filter((s) => fits(r, c, s)));
        for (let dr = 0; dr < shape.h; dr++) {
          for (let dc = 0; dc < shape.w; dc++) taken[r + dr][c + dc] = true;
        }
        slots.push({ row: r, col: c, w: shape.w, h: shape.h });
      }
    }
    return slots;
  }

  // Deals members from a shuffled deck, skipping anyone shown in the last
  // few tiles so the same face never sits next to itself.
  function nextMember() {
    const spacing = Math.min(mosaic.members.length - 1, 8);
    for (let tries = 0; tries < mosaic.members.length * 2; tries++) {
      if (!mosaic.deck.length) mosaic.deck = shuffled(mosaic.members);
      const member = mosaic.deck.shift();
      if (!mosaic.recent.slice(-spacing).includes(member)) {
        mosaic.recent.push(member);
        if (mosaic.recent.length > 16) mosaic.recent.shift();
        return member;
      }
      mosaic.deck.push(member);
    }
    return mosaic.deck.shift();
  }

  function fillTile(node, member) {
    const lang = window.i18n.getLang();
    node.member = member;
    const img = node.querySelector('img');
    img.src = member.photo;
    img.style.objectPosition = member.photoPosition || 'center';
    node.querySelector('.mosaic-name').innerHTML =
      `${escapeHtml(member.name)}<small>${escapeHtml(localized(member.role, lang))}</small>`;
  }

  function makeBlock() {
    const cols = 2 + Math.floor(Math.random() * 2);
    const width = cols * mosaic.cell + (cols - 1) * MOSAIC_GAP;
    const block = document.createElement('div');
    block.className = 'mosaic-block';
    block.style.width = `${width}px`;
    block.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    block.style.gridTemplateRows = `repeat(${mosaic.rows}, 1fr)`;
    packMosaic(cols, mosaic.rows).forEach((slot) => {
      const node = document.createElement('div');
      node.className = 'mosaic-tile';
      node.style.gridColumn = `${slot.col + 1} / span ${slot.w}`;
      node.style.gridRow = `${slot.row + 1} / span ${slot.h}`;
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      const label = document.createElement('span');
      label.className = 'mosaic-name';
      node.append(img, label);
      fillTile(node, nextMember());
      block.appendChild(node);
    });
    return { el: block, width };
  }

  // Adds blocks on the left until the strip covers the viewport, and drops
  // the ones that have fully drifted out on the right.
  function topUpMosaic(track, viewWidth) {
    while (mosaic.offset > -mosaic.cell) {
      const block = makeBlock();
      track.prepend(block.el);
      mosaic.blocks.unshift(block);
      mosaic.offset -= block.width + MOSAIC_GAP;
    }
    let right = mosaic.offset;
    mosaic.blocks.forEach((b) => (right += b.width + MOSAIC_GAP));
    while (mosaic.blocks.length > 1) {
      const last = mosaic.blocks[mosaic.blocks.length - 1];
      if (right - last.width - MOSAIC_GAP < viewWidth) break;
      right -= last.width + MOSAIC_GAP;
      last.el.remove();
      mosaic.blocks.pop();
    }
    // Keep enough on the right to cover the view (first build only).
    while (right < viewWidth) {
      const block = makeBlock();
      track.appendChild(block.el);
      mosaic.blocks.push(block);
      right += block.width + MOSAIC_GAP;
    }
    track.style.transform = `translate3d(${mosaic.offset}px, 0, 0)`;
  }

  function buildMosaic(el, track) {
    const height = el.clientHeight || 360;
    mosaic.rows = height < 330 ? 2 : 3;
    mosaic.cell = (height - (mosaic.rows - 1) * MOSAIC_GAP) / mosaic.rows;
    if (el.clientWidth < 620) mosaic.cell *= 0.62; // narrower tiles on phones
    track.innerHTML = '';
    mosaic.blocks = [];
    mosaic.offset = 0;
    setActiveTile(el, null);
    topUpMosaic(track, el.clientWidth);
    requestAnimationFrame(() => el.classList.add('is-ready'));
  }

  function setActiveTile(el, node) {
    if (mosaic.activeNode && mosaic.activeNode !== node) {
      mosaic.activeNode.classList.remove('is-active');
    }
    mosaic.activeNode = node;
    if (node) node.classList.add('is-active');
    el.classList.toggle('has-active', !!node);
  }

  function runMosaic(el, track) {
    const step = (now) => {
      const dt = Math.min((now - (mosaic.lastTime || now)) / 1000, 0.1);
      mosaic.lastTime = now;
      // Ease towards the target speed: stop while hovered or spotlighted.
      const target = mosaic.hovering || mosaic.activeNode ? 0 : MOSAIC_SPEED;
      mosaic.speed += (target - mosaic.speed) * Math.min(1, dt * 4);
      if (mosaic.visible && mosaic.speed > 0.05) {
        mosaic.offset += mosaic.speed * dt;
        topUpMosaic(track, el.clientWidth);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function initMosaicInteraction(el) {
    // Mouse: the strip slows to a stop and the spotlight follows the cursor.
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') mosaic.hovering = true;
    });
    el.addEventListener('pointerover', (e) => {
      // Ignore the thin gaps between tiles so the spotlight doesn't flicker.
      const node = e.target.closest('.mosaic-tile');
      if (e.pointerType === 'mouse' && node) setActiveTile(el, node);
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      mosaic.hovering = false;
      setActiveTile(el, null);
    });

    // Touch: the first tap spotlights a face (and holds the strip), a
    // second tap on the same face opens the bio. Mouse clicks open it at once.
    let lastPointer = 'mouse';
    el.addEventListener('pointerdown', (e) => {
      lastPointer = e.pointerType || 'mouse';
    });
    el.addEventListener('click', (e) => {
      const node = e.target.closest('.mosaic-tile');
      if (!node) return;
      if (lastPointer !== 'mouse' && mosaic.activeNode !== node) {
        setActiveTile(el, node);
        return;
      }
      openTeamModal(node.member);
    });
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' && !el.contains(e.target)) setActiveTile(el, null);
    });
  }

  function renderTeamMosaic() {
    const el = document.getElementById('teamMosaic');
    const figure = document.getElementById('teamMosaicFigure');
    if (!el) return;

    // Keep only members whose photo actually loads.
    const checks = teamData
      .filter((m) => m.photo)
      .map(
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
      const track = document.createElement('div');
      track.className = 'mosaic-track';
      el.appendChild(track);
      buildMosaic(el, track);
      initMosaicInteraction(el);

      let lastWidth = el.clientWidth;
      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          if (el.clientWidth === lastWidth) return; // e.g. mobile URL bar
          lastWidth = el.clientWidth;
          buildMosaic(el, track);
        }, 200);
      });

      // Names/roles follow the language switch.
      window.addEventListener('languagechange', () => {
        el.querySelectorAll('.mosaic-tile').forEach((n) => fillTile(n, n.member));
      });

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          mosaic.visible = entries[0].isIntersecting;
        }).observe(el);
      }
      runMosaic(el, track);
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
