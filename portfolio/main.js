import './style.css';

import { categories, escapeHtml, initialContent, renderData } from './site-data.js';

const editingPreview = window.parent !== window && new URLSearchParams(location.search).has('editing');
let projects;
let explorations;
let badgeProfile;

function renderSite(content) {
const data = renderData(content);
const { profile, rawProfile, grid } = data;
({ projects, explorations } = data);
badgeProfile = rawProfile;
const initials = [...rawProfile.name].filter((character) => character.trim());
const firstLetter = escapeHtml(initials[0] || 'R');
const lastLetter = escapeHtml(initials.at(-1) || 'X');
const shortName = escapeHtml(initials.slice(0, -1).join('') || initials[0] || 'Reachable');

const projectRows = projects.map((project, index) => {
  const employer = project.employer ? `<span class="employer-label"><strong>${project.employer}</strong><span>工作经历</span></span>` : '';
  const previews = project.previews.map((label, imageIndex) => `<div class="project-preview preview-${imageIndex} experience-poster theme-${index}"><span>${project.employer ? `${project.employer}` : `0${imageIndex + 1}`}</span><strong>${label}</strong><small>${project.previewCaptions?.[imageIndex] || 'REACHABLEX / DEMO'}</small></div>`).join('');
  const slides = project.previews.map((label, imageIndex) => `<button class="mobile-slide" type="button" data-detail="${index}" aria-label="查看${project.employer ? `${project.employer}·${label}` : project.name}详情"><span class="mobile-poster theme-${index}"><i>${project.employer ? `${project.employer}` : `0${imageIndex + 1}`}</i><strong>${label}</strong><small>${project.previewCaptions?.[imageIndex] || 'REACHABLEX / DEMO'}</small></span></button>`).join('');
  const dots = project.previews.map((_, imageIndex) => `<span class="${imageIndex === 0 ? 'on' : ''}"></span>`).join('');
  return `
    <button type="button" class="project-row" data-project="${index}" data-detail="${index}">
      <div class="project-label">
        <h2>${project.name}</h2>
        ${employer}
        <p>${project.description}</p>
        <p class="date">${project.date}</p>
      </div>
      <div class="project-previews ${project.employer ? 'department-previews' : ''}" aria-hidden="true">${previews}</div>
    </button>
    <article class="mobile-project" aria-labelledby="${project.slug}-title">
      <header><h2 id="${project.slug}-title"><button class="mobile-title" type="button" data-detail="${index}">${project.name}</button></h2><p class="date">${project.date}</p></header>
      ${employer}
      <div class="mobile-strip">${slides}</div>
      <div class="mobile-dots" aria-hidden="true">${dots}</div>
      <p class="mobile-description">${project.description}</p>
      <button type="button" class="read-case" data-detail="${index}">查看经历详情 <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </article>`;
}).join('');

const categoryMarkup = categories.map((category) =>
  `<button type="button" class="category" data-category="${category.id}" aria-pressed="false"><span class="category-pill ${category.color}">${category.label}</span></button>`
).join(" ");

const explorationCards = explorations.map((item, index) => {
  const cover = item.cover
    ? `<img class="post-cover" src="${escapeHtml(item.cover)}" alt="" loading="lazy">`
    : `<span class="post-cover sample-cover ${item.tone}"><small>${item.label}</small><strong>${item.title}</strong></span>`;
  const media = item.url
    ? `<a class="exploration-media" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${item.title}" style="aspect-ratio:3/4">${cover}</a>`
    : `<div class="exploration-media" style="aspect-ratio:3/4">${cover}</div>`;
  return `
  <li class="exploration-card ${item.kind}" data-index="${index}" data-category="${item.category}" style="--left:${item.left}%;--top:${item.top}px;--rotate:${item.rotate}deg;--z:${index + 1}">
    ${media}
    <span class="pin sample-pin ${item.color}" aria-hidden="true"></span>
  </li>`;
}).join('');

const portrait = profile.photo ? `<img class="badge-photo" alt="" src="${escapeHtml(profile.photo)}">` : '<span class="badge-photo identity-art" aria-hidden="true"></span>';
const badgeFace = `<span class="badge-strap" aria-hidden="true"></span><span class="custom-badge-card">${portrait}<span class="badge-person"><b>${firstLetter}</b><b>${lastLetter}</b></span><span class="badge-role"><i>${profile.name}</i><strong>${profile.role}</strong><small>${profile.subtitle}</small></span></span>`;
document.title = `${rawProfile.name} · ${rawProfile.title}`;
document.querySelector('#app').innerHTML = `
  <a class="skip-link" href="#work">跳到经历与项目</a>
  <main>
    <section class="hero" id="home" aria-label="Introduction">
      <p class="hero-intro">${profile.title}<br>${profile.subtitle} <button type="button" class="more" data-open-about aria-haspopup="dialog">关于本站</button></p>
      <p class="hero-education">${profile.name}<br>${profile.role}</p>
      <h1>${initials.length > 1 ? `${shortName}<span>${lastLetter}</span>` : profile.name}</h1>
      <div class="badge-stage">
        <div class="badge-rig" role="img" tabindex="0" aria-label="作品集胸卡，可拖动">
          <span class="badge-shadow" aria-hidden="true"></span>
          ${badgeFace}
        </div>
      </div>
      <div class="mobile-lanyard">
        <div class="mobile-lanyard-visual" role="img" aria-label="作品集胸卡">${badgeFace}</div>
      </div>
      <div class="mobile-hero-copy">
        <p class="lead">${profile.name} · ${profile.title}</p>
        <p class="meta">${profile.subtitle} <button type="button" class="more" data-open-about aria-haspopup="dialog">关于本站</button></p>
      </div>
    </section>

    <section id="work" class="work" aria-label="Selected work">${projectRows}</section>

    <section class="explorations" id="works" aria-labelledby="explorations-title">
      <div class="explorations-head">
        <h2 id="explorations-title">作品墙</h2>
        <p>${categoryMarkup}</p>
      </div>
      <ul class="explorations-board${grid ? ' works-grid' : ''}">${explorationCards}</ul>
    </section>
  </main>

  <footer class="footer">
    <h2>${profile.name}</h2>
    ${profile.github ? `<p><a class="social" href="${escapeHtml(profile.github)}"><span class="social-pill email">GitHub ↗</span></a></p>` : ''}
  </footer>

  <dialog id="about-dialog" class="about-dialog" aria-labelledby="about-title">
    <div class="about-panel">
      <div class="about-drag">
        <div class="about-grab" aria-hidden="true"><span></span></div>
        <header><h2 id="about-title">About</h2><button type="button" class="about-close" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
      </div>
      <div class="about-body">
        <div class="bio">${profile.about.split(/\r?\n/).filter(Boolean).map((line) => `<p>${line}</p>`).join('')}</div>
        ${profile.photo
          ? `<div class="headshot"><img alt="${profile.name}" src="${escapeHtml(profile.photo)}"></div>`
          : `<div class="headshot identity-art" role="img" aria-label="头像占位图"><span aria-hidden="true">${firstLetter}${lastLetter}</span></div>`}
      </div>
    </div>
  </dialog>

  <dialog id="detail-dialog" class="detail-dialog" aria-labelledby="detail-title">
    <div class="detail-panel">
      <header><div><span id="detail-meta"></span><h2 id="detail-title"></h2></div><button type="button" class="detail-close" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
      <div id="detail-content" class="detail-content"></div>
    </div>
  </dialog>
`;
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobileQuery = window.matchMedia('(max-width: 700px)');

function setupBadge() {
  const stage = document.querySelector('.badge-stage');
  let scene;
  let loading = false;
  let disposed = false;

  async function load() {
    if (mobileQuery.matches || scene || loading || disposed) return;
    loading = true;
    try {
      const { createBadgeScene } = await import('./badge-scene.js');
      if (disposed) return;
      scene = await createBadgeScene(stage, { reducedMotion, mobileQuery, profile: badgeProfile });
      if (disposed) scene.dispose();
    } catch (error) {
      console.error('Could not initialize the interactive badge:', error);
      stage.dataset.renderer = 'fallback';
    } finally {
      loading = false;
    }
  }

  mobileQuery.addEventListener('change', load);
  load();
  if (import.meta.hot) import.meta.hot.dispose(() => {
    disposed = true;
    mobileQuery.removeEventListener('change', load);
    scene?.dispose();
  });
}

function setupMobileLanyard() {
  const image = document.querySelector('.mobile-lanyard-visual');
  let angle = 0;
  let velocity = reducedMotion.matches ? 0 : -0.35;
  let lastScroll = window.scrollY;
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(2, (now - last) / 16.67);
    last = now;
    if (!reducedMotion.matches) {
      velocity += -angle * 0.028 * dt;
      velocity *= Math.pow(0.9, dt);
      angle += velocity * dt;
      angle = Math.max(-6, Math.min(6, angle));
      image.style.transform = `rotate(${angle.toFixed(3)}deg)`;
    }
    requestAnimationFrame(tick);
  }
  image.addEventListener('pointerdown', () => {
    if (mobileQuery.matches && !reducedMotion.matches) velocity += 7.5;
  });
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    if (mobileQuery.matches && window.scrollY < window.innerHeight && !reducedMotion.matches) velocity -= Math.max(-3, Math.min(3, delta * 0.045));
  }, { passive: true });
  requestAnimationFrame(tick);
}

function setupProjects() {
  const work = document.querySelector('.work');
  const rows = [...document.querySelectorAll('.project-row')];
  const activate = (row) => {
    rows.forEach((candidate) => {
      candidate.classList.toggle('active', candidate === row);
      candidate.classList.toggle('muted', candidate !== row);
    });
  };
  const clear = () => rows.forEach((row) => row.classList.remove('active', 'muted'));
  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => activate(row));
    row.addEventListener('focus', () => activate(row));
    row.addEventListener('blur', clear);
  });
  work.addEventListener('pointerleave', clear);

  document.querySelectorAll('.mobile-strip').forEach((strip) => {
    const dots = [...strip.nextElementSibling.children];
    strip.addEventListener('scroll', () => {
      const slide = strip.firstElementChild;
      if (!slide) return;
      const index = Math.round(strip.scrollLeft / (slide.offsetWidth + 8));
      dots.forEach((dot, dotIndex) => dot.classList.toggle('on', dotIndex === index));
    }, { passive: true });
  });
}

function setupExplorations() {
  const board = document.querySelector('.explorations-board');
  const cards = [...document.querySelectorAll('.exploration-card')];
  const buttons = [...document.querySelectorAll('.category')];
  const grid = board.classList.contains('works-grid');
  let selected = null;
  let topZ = cards.length + 1;

  function applyFilter(category) {
    board.dataset.filter = category || '';
    cards.forEach((card, index) => {
      const matches = !category || card.dataset.category === category;
      card.classList.toggle('aside', !matches);
      card.style.setProperty('--filter-x', '0px');
      card.style.setProperty('--filter-y', '0px');
      card.style.setProperty('--filter-scale', '1');
      if (grid) return;
      if (category && matches && !mobileQuery.matches) {
        const peers = cards.filter((candidate) => candidate.dataset.category === category);
        const peerIndex = peers.indexOf(card);
        const rowWidth = Math.min(board.clientWidth * 0.7, peers.length * 300);
        const targetX = board.clientWidth / 2 - rowWidth / 2 + peerIndex * (rowWidth / Math.max(1, peers.length - 1)) - (parseFloat(getComputedStyle(card).left) || 0) - card.offsetWidth / 2;
        const targetY = board.clientHeight * 0.48 - (parseFloat(getComputedStyle(card).top) || 0) - card.offsetHeight / 2;
        card.style.setProperty('--filter-x', `${targetX}px`);
        card.style.setProperty('--filter-y', `${targetY}px`);
        card.style.setProperty('--filter-scale', '1');
        card.style.zIndex = `${topZ + index}`;
      } else if (category && !matches && !mobileQuery.matches) {
        const direction = index % 2 ? 1 : -1;
        card.style.setProperty('--filter-x', `${direction * (180 + index * 12)}px`);
        card.style.setProperty('--filter-y', `${(index % 3 - 1) * 60}px`);
        card.style.setProperty('--filter-scale', '.7');
      } else {
        card.style.zIndex = `${index + 1}`;
      }
    });
    buttons.forEach((button) => {
      button.classList.toggle('off', Boolean(category) && button.dataset.category !== category);
      button.setAttribute('aria-pressed', String(selected === button.dataset.category));
    });
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      selected = selected === button.dataset.category ? null : button.dataset.category;
      applyFilter(selected);
    });
    button.addEventListener('pointerenter', (event) => {
      if (!selected && event.pointerType === 'mouse') applyFilter(button.dataset.category);
    });
    button.addEventListener('pointerleave', (event) => {
      if (!selected && event.pointerType === 'mouse') applyFilter(null);
    });
  });

  cards.forEach((card, index) => {
    const media = card.querySelector('.exploration-media');
    let drag = null;
    let moved = false;
    let offsetX = 0;
    let offsetY = 0;
    let angle = explorations[index].rotate;

    function update() {
      card.style.setProperty('--drag-x', `${offsetX}px`);
      card.style.setProperty('--drag-y', `${offsetY}px`);
      card.style.setProperty('--drag-rotate', `${angle}deg`);
    }

    card.addEventListener('pointerdown', (event) => {
      moved = false;
      if (grid || mobileQuery.matches || event.button !== 0 || selected) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: offsetX, startY: offsetY };
      card.style.zIndex = `${++topZ}`;
    });
    window.addEventListener('pointermove', (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!moved) {
        if (Math.hypot(dx, dy) < 6) return;
        moved = true;
        // Capture only a real drag; capturing on pointerdown steals the link's click.
        card.setPointerCapture(event.pointerId);
        card.classList.add('held');
      }
      offsetX = drag.startX + dx;
      offsetY = drag.startY + dy;
      angle = Math.max(-10, Math.min(10, explorations[index].rotate + dx * 0.025));
      update();
    });
    const release = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      drag = null;
      card.classList.remove('held');
      if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
      if (event.type === 'pointercancel') moved = false;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    card.addEventListener('lostpointercapture', release);
    card.addEventListener('keydown', (event) => {
      const delta = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[event.key];
      if (!delta) return;
      event.preventDefault();
      offsetX += delta[0];
      offsetY += delta[1];
      update();
    });
    media.addEventListener('dragstart', (event) => event.preventDefault());
    card.addEventListener('click', (event) => {
      if (moved && event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      moved = false;
    }, true);
  });

  window.addEventListener('resize', () => applyFilter(selected));
}

function setupDetails() {
  const dialog = document.querySelector('#detail-dialog');
  const title = dialog.querySelector('#detail-title');
  const meta = dialog.querySelector('#detail-meta');
  const content = dialog.querySelector('#detail-content');

  function open(index) {
    const project = projects[index];
    if (!project || dialog.open) return;
    title.textContent = project.employer || project.name;
    meta.textContent = project.employer ? `${project.name} · ${project.date}` : project.date;
    content.innerHTML = project.detail;
    if (editingPreview) dialog.setAttribute('open', '');
    else dialog.showModal();
    document.documentElement.classList.add('modal-open');
    requestAnimationFrame(() => dialog.classList.add('shown'));
  }

  function close() {
    if (!dialog.open) return;
    dialog.classList.remove('shown');
    const finish = () => {
      dialog.close();
      document.documentElement.classList.remove('modal-open');
    };
    reducedMotion.matches ? finish() : window.setTimeout(finish, 420);
  }

  document.querySelectorAll('[data-detail]').forEach((button) => button.addEventListener('click', () => open(Number(button.dataset.detail))));
  dialog.querySelector('.detail-close').addEventListener('click', close);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
}

function setupAbout() {
  const dialog = document.querySelector('#about-dialog');
  const panel = dialog.querySelector('.about-panel');
  const dragArea = dialog.querySelector('.about-drag');
  let drag = null;

  function open() {
    if (dialog.open) return;
    if (editingPreview) dialog.setAttribute('open', '');
    else dialog.showModal();
    document.documentElement.classList.add('modal-open');
    requestAnimationFrame(() => dialog.classList.add('shown'));
  }
  function close() {
    if (!dialog.open) return;
    dialog.classList.remove('shown');
    panel.style.transform = '';
    dialog.style.backgroundColor = '';
    const finish = () => {
      dialog.close();
      document.documentElement.classList.remove('modal-open');
    };
    reducedMotion.matches ? finish() : window.setTimeout(finish, 500);
  }

  document.querySelectorAll('[data-open-about]').forEach((button) => button.addEventListener('click', open));
  dialog.querySelector('.about-close').addEventListener('click', close);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });

  dragArea.addEventListener('pointerdown', (event) => {
    if (!mobileQuery.matches || event.button !== 0 || event.target.closest('button')) return;
    drag = { id: event.pointerId, y: event.clientY, offset: 0, lastY: event.clientY, lastT: event.timeStamp, velocity: 0 };
    dragArea.setPointerCapture(event.pointerId);
    panel.classList.add('dragging');
  });
  dragArea.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const raw = event.clientY - drag.y;
    drag.offset = raw >= 0 ? raw : -6 * Math.sqrt(-raw);
    drag.velocity = (event.clientY - drag.lastY) / Math.max(1, event.timeStamp - drag.lastT);
    drag.lastY = event.clientY;
    drag.lastT = event.timeStamp;
    panel.style.transform = `translateY(${drag.offset}px)`;
    dialog.style.backgroundColor = `rgb(0 0 0 / ${Math.max(0, 0.18 * (1 - Math.max(0, drag.offset) / panel.offsetHeight))})`;
  });
  const release = (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const shouldClose = drag.offset > panel.offsetHeight / 4 || (drag.offset > 0 && drag.velocity > 0.4);
    drag = null;
    panel.classList.remove('dragging');
    panel.style.transform = '';
    dialog.style.backgroundColor = '';
    if (shouldClose) close();
  };
  dragArea.addEventListener('pointerup', release);
  dragArea.addEventListener('pointercancel', release);
  dialog.querySelector('.about-close').addEventListener('pointerdown', (event) => event.stopPropagation());
}

renderSite(initialContent);
if (editingPreview) {
  setupAbout();
  setupDetails();
  document.querySelector('#app').addEventListener('click', (event) => {
    const work = event.target.closest('.exploration-card');
    const project = event.target.closest('[data-detail]');
    let panel;
    let index;
    if (work) {
      event.preventDefault();
      panel = 'works';
      index = Number(work.dataset.index);
    } else if (project) {
      panel = 'projects';
      index = Number(project.dataset.detail);
    } else if (event.target.closest('[data-open-about], .about-body')) {
      panel = 'about';
    } else if (event.target.closest('.hero, .footer')) {
      panel = 'profile';
    }
    if (panel) window.parent.postMessage({ type: 'portfolio-select', panel, index }, location.origin);
  });
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'portfolio-preview') return;
    const scroll = window.scrollY;
    const aboutOpen = document.querySelector('#about-dialog').open;
    document.documentElement.classList.remove('modal-open');
    renderSite(event.data.content);
    setupAbout();
    setupDetails();
    window.scrollTo(0, scroll);
    if (event.data.section === 'about' || (aboutOpen && !event.data.section)) document.querySelector('[data-open-about]').click();
    if (event.data.section) document.getElementById(event.data.section)?.scrollIntoView({ block: 'start' });
  });
} else {
  setupBadge();
  setupMobileLanyard();
  setupProjects();
  setupExplorations();
  setupAbout();
  setupDetails();
}
