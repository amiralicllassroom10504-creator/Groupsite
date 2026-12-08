
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

const progress = $('.scroll-progress');
const glow = $('.cursor-glow');
let scrollTick = false;

window.addEventListener('scroll', () => {
  if (scrollTick) return;
  scrollTick = true;

  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;

    progress.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;

    const hero = $('.hero');

    if (hero) {
      const p = Math.min(scrollY / Math.max(hero.offsetHeight, 1), 1);
      const visual = $('.hero-visual');

      visual.style.transform =
        `translateY(calc(-47% + ${p * 95}px)) scale(${1 - p * .12})`;

      visual.style.opacity = String(1 - p * .55);

      $('.hero-copy').style.transform = `translateY(${p * 55}px)`;
    }

    scrollTick = false;
  });
}, {passive:true});

window.addEventListener('pointermove', e => {
  if (matchMedia('(pointer:fine)').matches) {
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
  }
});

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, {threshold:.12});

$$('.reveal').forEach(el => observer.observe(el));

// Theme switch — the tiny character walks to the well, dives in,
// then the page changes theme. On the return trip, it climbs out and walks back.
const themeToggle = $('#themeToggle');
const savedTheme = localStorage.getItem('neura-theme');
let themeTransitionRunning = false;

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.body.classList.toggle('light', isLight);
  if (themeToggle) {
    themeToggle.setAttribute('aria-checked', String(isLight));
    themeToggle.setAttribute(
      'aria-label',
      isLight ? 'Switch to dark mode' : 'Switch to light mode'
    );
  }

  localStorage.setItem('neura-theme', isLight ? 'light' : 'dark');
}

applyTheme(savedTheme === 'light' ? 'light' : 'dark');
if (savedTheme !== 'light') themeToggle?.classList.add('walker-hidden');

themeToggle?.addEventListener('click', () => {
  if (themeTransitionRunning) return;

  themeTransitionRunning = true;
  const isCurrentlyLight = document.body.classList.contains('light');
  const nextTheme = isCurrentlyLight ? 'dark' : 'light';
  const animationClass = isCurrentlyLight ? 'to-dark' : 'to-light';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    themeToggle.classList.toggle('walker-hidden', nextTheme === 'dark');
    applyTheme(nextTheme);
    themeTransitionRunning = false;
    return;
  }

  themeToggle.classList.remove('to-dark', 'to-light');
  // Reveal the character at the well before the climb-out animation.
  if (isCurrentlyLight) themeToggle.classList.remove('walker-hidden');
  // Force a style refresh so repeated clicks replay the animation.
  void themeToggle.offsetWidth;
  themeToggle.classList.add(animationClass);
  themeToggle.setAttribute('aria-busy', 'true');

  const themeChangeDelay = isCurrentlyLight ? 1080 : 1350;
  const animationDuration = 1580;

  window.setTimeout(() => applyTheme(nextTheme), themeChangeDelay);
  window.setTimeout(() => {
    themeToggle.classList.remove(animationClass);
    if (animationClass === 'to-dark') themeToggle.classList.add('walker-hidden');
    themeToggle.removeAttribute('aria-busy');
    themeTransitionRunning = false;
  }, animationDuration);
});

// Mobile navigation
$('#menuToggle').addEventListener('click', () =>
  $('.main-nav').classList.toggle('open')
);

$$('.main-nav a').forEach(a =>
  a.addEventListener('click', () =>
    $('.main-nav').classList.remove('open')
  )
);

// AI News RSS feeds
const feeds = [
  {name:'OpenAI', url:'https://openai.com/news/rss.xml', category:'models'},
  {name:'Google DeepMind', url:'https://deepmind.google/blog/rss.xml', category:'research'},
  {name:'Hugging Face', url:'https://huggingface.co/blog/feed.xml', category:'models'},
  {name:'NVIDIA', url:'https://blogs.nvidia.com/feed/', category:'industry'},
  {name:'Google AI', url:'https://blog.google/technology/ai/rss/', category:'industry'},
  {name:'arXiv AI', url:'https://rss.arxiv.org/rss/cs.AI', category:'research'}
];

const fallbackStories = [
  {
    title:'OpenAI — explore the latest research and product announcements',
    description:'Updates from the team building and researching advanced AI systems.',
    link:'https://openai.com/news/',
    source:'OpenAI',
    category:'models',
    date:new Date()
  },
  {
    title:'Google DeepMind — discoveries at the frontier of AI',
    description:'Research, science and model updates from Google DeepMind.',
    link:'https://deepmind.google/discover/blog/',
    source:'Google DeepMind',
    category:'research',
    date:new Date()
  },
  {
    title:'Hugging Face — open models, tools and community research',
    description:'Explore the open-source ecosystem shaping machine learning.',
    link:'https://huggingface.co/blog',
    source:'Hugging Face',
    category:'models',
    date:new Date()
  },
  {
    title:'NVIDIA — the infrastructure behind accelerated computing',
    description:'News on AI infrastructure, computing and developer platforms.',
    link:'https://blogs.nvidia.com/',
    source:'NVIDIA',
    category:'industry',
    date:new Date()
  },
  {
    title:'Google AI — product updates and applied artificial intelligence',
    description:'The latest AI announcements and applications from Google.',
    link:'https://blog.google/technology/ai/',
    source:'Google AI',
    category:'industry',
    date:new Date()
  },
  {
    title:'arXiv — new research in artificial intelligence',
    description:'Browse recent academic papers and emerging research directions.',
    link:'https://arxiv.org/list/cs.AI/recent',
    source:'arXiv',
    category:'research',
    date:new Date()
  }
];

let allStories = [];
let activeFilter = 'all';

const escapeHTML = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));

function cleanText(html='') {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  return (doc.body.textContent || '')
    .replace(/\s+/g,' ')
    .trim()
    .slice(0,190);
}

function formatDate(date) {
  const d = new Date(date);

  if (Number.isNaN(d.getTime())) return 'LATEST';

  return new Intl.DateTimeFormat('en', {
    month:'short',
    day:'numeric',
    year:'numeric'
  }).format(d);
}

// Render news cards
function renderNews() {
  const query = $('#newsSearch').value.trim().toLowerCase();

  const filtered = allStories.filter(item =>
    (activeFilter === 'all' || item.category === activeFilter) &&
    `${item.title} ${item.description} ${item.source}`
      .toLowerCase()
      .includes(query)
  );

  const grid = $('#newsGrid');

  if (!filtered.length) {
    grid.innerHTML =
      '<div class="loading-card"><p>No matching signals. Try another search.</p></div>';
    return;
  }

  grid.innerHTML = filtered.slice(0,18).map((item,i) => {
    const key = btoa(unescape(encodeURIComponent(item.link)))
      .replace(/[^a-z0-9]/gi,'')
      .slice(0,32);

    const saved = (
      JSON.parse(localStorage.getItem('neura-saved') || '[]')
    ).includes(item.link);

    return `
      <article class="news-card">
        <div class="news-card-top">
          <span class="news-category">
            ${escapeHTML(item.category.toUpperCase())}
            /
            ${escapeHTML(item.source)}
          </span>

          <button
            class="save-btn ${saved?'saved':''}"
            data-save="${escapeHTML(item.link)}"
            aria-label="Save article"
          >
            ${saved?'♥':'♡'}
          </button>
        </div>

        <h3>${escapeHTML(item.title)}</h3>

        <p>
          ${escapeHTML(item.description || 'Open the original publication for the full story and details.')}
        </p>

        <div class="news-card-bottom">
          <span>${formatDate(item.date)}</span>

          <a href="${escapeHTML(item.link)}"
             target="_blank"
             rel="noopener">
            Read story ↗
          </a>
        </div>
      </article>
    `;
  }).join('');

  $$('[data-save]',grid).forEach(btn =>
    btn.addEventListener('click', () => {
      const saved = JSON.parse(
        localStorage.getItem('neura-saved') || '[]'
      );

      const url = btn.dataset.save;

      const next = saved.includes(url)
        ? saved.filter(x=>x!==url)
        : [...saved,url];

      localStorage.setItem('neura-saved', JSON.stringify(next));

      btn.classList.toggle('saved', next.includes(url));

      btn.textContent = next.includes(url) ? '♥' : '♡';
    })
  );
}

// Load live news
async function loadFeed() {
  const status = $('#feedStatus');
  const grid = $('#newsGrid');

  status.innerHTML =
    '<span class="status-pulse"></span> Connecting to the AI news stream…';

  grid.innerHTML =
    '<div class="loading-card"><span class="loader"></span><p>Gathering the latest signals…</p></div>';

  const requests = feeds.map(async feed => {
    const endpoint =
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;

    const response = await fetch(endpoint, {
      signal:AbortSignal.timeout(9000)
    });

    if (!response.ok) throw new Error('Feed unavailable');

    const json = await response.json();

    if (json.status !== 'ok') throw new Error('Feed parse failed');

    return (json.items || []).slice(0,8).map(item => ({
      title:cleanText(item.title),
      description:cleanText(item.description || item.content),
      link:item.link,
      source:feed.name,
      category:feed.category,
      date:item.pubDate
    })).filter(item => item.title && item.link);
  });

  const results = await Promise.allSettled(requests);

  const live = results
    .filter(r=>r.status==='fulfilled')
    .flatMap(r=>r.value);

  const unique = [
    ...new Map(live.map(x=>[x.link,x])).values()
  ].sort((a,b)=>new Date(b.date)-new Date(a.date));

  allStories = unique.length ? unique : fallbackStories;

  renderNews();

  const liveCount = results.filter(
    r=>r.status==='fulfilled'
  ).length;

  status.innerHTML = liveCount
    ? `<span class="status-pulse"></span> ${liveCount} LIVE SOURCES CONNECTED · ${allStories.length} STORIES FOUND`
    : '<span class="status-pulse"></span> LIVE FEED IS UNAVAILABLE RIGHT NOW · SHOWING SOURCE SHORTCUTS';

  $('#lastUpdated').textContent =
    `UPDATED ${new Date().toLocaleTimeString([], {
      hour:'2-digit',
      minute:'2-digit'
    })}`;
}

// News filters
$$('.filter-btn').forEach(btn =>
  btn.addEventListener('click', () => {
    $$('.filter-btn').forEach(b=>b.classList.remove('active'));

    btn.classList.add('active');
    activeFilter = btn.dataset.filter;

    renderNews();
  })
);

// Search and refresh
$('#newsSearch').addEventListener('input', renderNews);
$('#refreshNews').addEventListener('click', loadFeed);

loadFeed();

setInterval(loadFeed, 15 * 60 * 1000);

// Newsletter
$('#newsletterForm').addEventListener('submit', e => {
  e.preventDefault();

  const email = $('#emailInput').value.trim();

  if (!email) return;

  $('#newsletterMessage').textContent =
    'Thanks for your interest — newsletter signup needs an email service connection.';

  $('#emailInput').value = '';
});

// Ambient particles
const ambient = document.createElement('div');

ambient.className = 'ambient-field';
ambient.setAttribute('aria-hidden','true');

for (let i=0;i<34;i++) {
  const particle = document.createElement('i');

  particle.className = 'ambient-particle';

  particle.style.left = `${(i*37.7)%100}%`;
  particle.style.top = `${(i*61.3)%100}%`;

  particle.style.setProperty(
    '--particle-opacity',
    `${.12 + (i%5)*.09}`
  );

  particle.style.setProperty(
    '--particle-duration',
    `${13 + (i%9)*2}s`
  );

  particle.style.setProperty(
    '--particle-delay',
    `${-(i%13)}s`
  );

  particle.style.setProperty(
    '--particle-x',
    `${(i%2?1:-1)*(12+(i%6)*9)}px`
  );

  particle.style.setProperty(
    '--particle-y',
    `${-18-(i%7)*10}px`
  );

  ambient.appendChild(particle);
}

document.body.prepend(ambient);

// Scroll atmosphere
let atmosphereTick = false;

const updateAtmosphere = () => {
  if (atmosphereTick) return;

  atmosphereTick = true;

  requestAnimationFrame(() => {
    const max = Math.max(
      1,
      document.documentElement.scrollHeight - innerHeight
    );

    const progressValue = Math.min(
      1,
      Math.max(0, scrollY / max)
    );

    document.body.style.setProperty(
      '--scene-progress',
      progressValue.toFixed(3)
    );

    const hue = 255 - Math.round(progressValue * 42);

    document.body.style.setProperty(
      '--scene-tint',
      `hsla(${hue}, 90%, 68%, .045)`
    );

    atmosphereTick = false;
  });
};

window.addEventListener('scroll', updateAtmosphere, {passive:true});
updateAtmosphere();

// 3D card interaction
const reduceMotion = matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

if (
  matchMedia('(pointer:fine)').matches &&
  !reduceMotion
) {
  $$('.news-card, .lab-card, .feature-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      const tiltY = (x - .5) * 5;
      const tiltX = (.5 - y) * 5;

      card.style.transform =
        `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-4px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  // Magnetic buttons
  $$('.primary-btn, .header-cta, .outline-btn').forEach(button => {
    button.addEventListener('pointermove', event => {
      const rect = button.getBoundingClientRect();

      const dx =
        (event.clientX - rect.left - rect.width/2) * .07;

      const dy =
        (event.clientY - rect.top - rect.height/2) * .10;

      button.style.translate = `${dx}px ${dy}px`;
    });

    button.addEventListener('pointerleave', () => {
      button.style.translate = '';
    });
  });
}

// Vesper-inspired 3D particle sphere
(() => {
  const canvas = document.getElementById('heroParticleSphere');

  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });

  if (!ctx) return;

  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const pointerFine = window.matchMedia('(pointer:fine)').matches;

  const points = [];
  const count = 1450;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;

  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;

  let running = true;

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;

    points.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
      seed: (i * 17.13) % 6.28,
      size: .45 + ((i * 13) % 10) / 10
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();

    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);

    dpr = Math.min(window.devicePixelRatio || 1, 1.7);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(time = 0) {
    if (!running) return;

    if (!reduceMotion) frame = requestAnimationFrame(draw);

    if (!width || !height) resize();

    ctx.clearRect(0, 0, width, height);

    const t = reduceMotion ? 0 : time * .00022;

    pointerX += (targetX - pointerX) * .035;
    pointerY += (targetY - pointerY) * .035;

    const rotY = t + pointerX * .28;
    const rotX = -.22 + Math.sin(t * .7) * .12 + pointerY * .18;

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);

    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const scale = Math.min(width, height) * .355;
    const focal = 3.2;

    const projected = new Array(points.length);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];

      const wave = reduceMotion
        ? 0
        : Math.sin(t * 3 + p.seed) * .022 +
          Math.cos(t * 1.7 + p.seed * 2) * .012;

      const r = 1 + wave;

      const x0 = p.x * r;
      const y0 = p.y * r;
      const z0 = p.z * r;

      const x1 = x0 * cosY - z0 * sinY;
      const z1 = x0 * sinY + z0 * cosY;

      const y1 = y0 * cosX - z1 * sinX;
      const z2 = y0 * sinX + z1 * cosX;

      const perspective = focal / (focal - z2 * .72);

      projected[i] = {
        x: width * .5 + x1 * scale * perspective,
        y: height * .5 + y1 * scale * perspective,
        z: z2,
        a: Math.max(.12, Math.min(.95, .28 + (z2 + 1) * .34)),
        s: p.size * perspective
      };
    }

    // Connecting filaments
    ctx.lineWidth = .55;

    for (let i = 0; i < points.length; i += 2) {
      const a = projected[i];

      if (a.z < -.12) continue;

      for (let j = i + 1; j < Math.min(i + 9, points.length); j++) {
        const b = projected[j];

        if (b.z < -.12) continue;

        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = dx * dx + dy * dy;

        if (distance < 135) {
          ctx.strokeStyle =
            `rgba(111,225,198,${.085 * (1 - distance / 135) * a.a})`;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Points from back to front
    projected.sort((a, b) => a.z - b.z);

    for (const p of projected) {
      const front = (p.z + 1) * .5;
      const violet = Math.max(0, Math.min(1, (front - .34) * 1.5));

      const red = Math.round(101 + violet * 69);
      const green = Math.round(224 - violet * 73);
      const blue = Math.round(190 + violet * 55);

      ctx.fillStyle = `rgba(${red},${green},${blue},${p.a})`;

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(.45, p.s * 1.15), 0, Math.PI * 2);
      ctx.fill();
    }

    // Atmospheric halo
    const halo = ctx.createRadialGradient(
      width*.5, height*.5, scale*.12,
      width*.5, height*.5, scale*1.08
    );

    halo.addColorStop(0, 'rgba(77,205,174,.055)');
    halo.addColorStop(.55, 'rgba(104,91,190,.045)');
    halo.addColorStop(1, 'rgba(5,8,9,0)');

    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = halo;
    ctx.fillRect(0,0,width,height);

    ctx.globalCompositeOperation = 'source-over';
  }

  if (pointerFine) {
    canvas.addEventListener('pointermove', event => {
      const rect = canvas.getBoundingClientRect();

      targetX = ((event.clientX - rect.left) / rect.width - .5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - .5) * 2;
    }, { passive: true });

    canvas.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
    });
  }

  const sphereObserver = new IntersectionObserver(entries => {
    running = entries[0].isIntersecting;

    if (running && !frame && !reduceMotion) {
      frame = requestAnimationFrame(draw);
    }

    if (!running && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }, { threshold: 0 });

  sphereObserver.observe(canvas);

  window.addEventListener('resize', resize, { passive: true });

  resize();

  if (!reduceMotion) {
    frame = requestAnimationFrame(draw);
  } else {
    draw(0);
  }
})();
