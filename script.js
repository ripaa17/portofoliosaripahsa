const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Entrance animation; elements stay visible if it never runs
function animateIn(el, delay = 0) {
  if (calm || !el.animate) return;
  el.animate(
    [{ opacity: 0, translate: '0 36px', scale: 0.96 }, { opacity: 1, translate: '0 0', scale: 1 }],
    { duration: 650, delay, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }
  );
}

// Mobile menu
const menu = $('#menu');
const menuBtn = $('.menu-btn');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

// Highlight the menu item for the section on screen, and animate sections in
if ('IntersectionObserver' in window) {
  const links = $$('.menu a');
  const spy = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach(e => {
      links.forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

}

// Project filter
$$('.filters button').forEach(btn => btn.addEventListener('click', () => {
  $$('.filters button').forEach(b => b.setAttribute('aria-pressed', b === btn));
  const f = btn.dataset.filter;
  $$('[data-category]').forEach(c => {
    c.hidden = f !== 'all' && c.dataset.category !== f;
    if (!c.hidden) animateIn(c);
  });
}));

// Show all certificates
const certs = $('.certs');
const more = $('.more');
certs.classList.add('collapsed');
more.addEventListener('click', () => {
  const collapsed = certs.classList.toggle('collapsed');
  more.setAttribute('aria-expanded', !collapsed);
  if (!collapsed) $$('.extra', certs).forEach((el, i) => animateIn(el, i * 60));
  more.textContent = collapsed ? 'Show all 15 certificates' : 'Show fewer certificates';
});

// Lightbox
const box = $('.lightbox');
const boxImg = $('img', box);
const caption = $('figcaption', box);
let group = [], index = 0, title = '', captions = [];
function show(i) {
  index = (i + group.length) % group.length;
  boxImg.src = group[index];
  const name = captions[index] || title;
  boxImg.alt = name;
  caption.textContent = group.length > 1 ? `${name} (${index + 1} / ${group.length})` : name;
  $('.prev', box).hidden = $('.next', box).hidden = group.length < 2;
}
$$('.zoom').forEach(el => el.addEventListener('click', () => {
  group = el.dataset.group.split(',');
  title = el.dataset.caption;
  captions = el.dataset.captions ? el.dataset.captions.split('|') : [];
  show(Number(el.dataset.index || 0));
  box.showModal();
}));
$('.prev', box).addEventListener('click', () => show(index - 1));
$('.next', box).addEventListener('click', () => show(index + 1));
$('.close', box).addEventListener('click', () => box.close());
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(index - 1);
  if (e.key === 'ArrowRight') show(index + 1);
});

// Copy contact details
$$('.copy').forEach(btn => btn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    btn.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(btn.previousElementSibling);
    btn.textContent = 'Selected';
  }
  setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
}));

$('#year').textContent = new Date().getFullYear();

// Reveal items one after another while scrolling, and count up the numbers
function countUp(el) {
  const end = Number(el.dataset.count);
  if (calm) return;
  const start = performance.now();
  (function tick(now) {
    const t = Math.min(Math.max((now - start) / 1200, 0), 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}
if ('IntersectionObserver' in window) {
  const items = $$('h2, .about > *, .timeline li, .duo img, .jobs article, .skills > div, .chips li, .feature, .card, .cert, .contacts li, .stack img, .thanks .wrap > *, .stats li');
  const seen = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      animateIn(e.target, Math.min(i * 70, 560));
      const number = $('[data-count]', e.target);
      if (number) countUp(number);
      seen.unobserve(e.target);
    });
  }, { threshold: 0.1 });
  items.forEach(el => seen.observe(el));
}

// Hero entrance
$$('.hero .split > div:first-child > *, .hex-float').forEach((el, i) => animateIn(el, i * 110));

// Scroll progress bar and back-to-top button
const bar = $('.progress');
const top_ = $('.to-top');
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  top_.hidden = scrollY < 600;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// 3D tilt that follows the mouse
if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  $$('.card, .cert, .tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(800px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg) translateY(-4px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

// Typing effect in the hero
const typed = $('.typed span');
if (!calm) {
  const words = typed.dataset.words.split('|');
  let w = 0, n = words[0].length, step = -1;
  (function type() {
    n += step;
    typed.textContent = words[w].slice(0, n);
    let wait = step > 0 ? 80 : 40;
    if (n === 0) { step = 1; w = (w + 1) % words.length; wait = 300; }
    else if (step > 0 && n === words[w].length) { step = -1; wait = 1800; }
    setTimeout(type, wait);
  })();
}

// Featured app: slideshow of the screens
const phone = $('.phone');
const phoneImg = $('img', phone);
const steps = $$('.step');
const play = $('.play');
let current = 0, playing = !calm, onScreen = false, timer;
function showStep(i) {
  current = (i + steps.length) % steps.length;
  const btn = steps[current];
  phoneImg.src = btn.dataset.src;
  phoneImg.alt = `Tomato disease detection app: ${btn.textContent} screen`;
  phone.dataset.index = current;
  $('.step-text').textContent = btn.dataset.text;
  steps.forEach(b => b.setAttribute('aria-pressed', b === btn));
  if (!calm) phoneImg.animate([{ opacity: 0, translate: '24px 0' }, { opacity: 1, translate: '0 0' }], { duration: 400, easing: 'ease-out' });
}
function schedule() {
  clearInterval(timer);
  play.textContent = playing ? 'Pause slideshow' : 'Play slideshow';
  play.setAttribute('aria-pressed', !playing);
  if (playing) timer = setInterval(() => { if (onScreen && !box.open) showStep(current + 1); }, 3000);
}
steps.forEach((b, i) => b.addEventListener('click', () => { showStep(i); playing = false; schedule(); }));
play.addEventListener('click', () => { playing = !playing; schedule(); });
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(phone);
} else onScreen = true;
schedule();

// Floating hexagons behind the hero, nudged by the mouse
const canvas = $('.hexfield');
const ctx = canvas.getContext('2d');
const hero = $('.hero');
let hexes = [], W = 0, H = 0, mx = 0, my = 0, heroSeen = true, frame;
function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  W = hero.clientWidth; H = hero.clientHeight;
  canvas.width = W * ratio; canvas.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  hexes = Array.from({ length: Math.round(Math.min(W / 40, 32)) }, (_, i) => ({
    x: Math.random() * W, y: Math.random() * H, r: 8 + Math.random() * 34,
    v: 0.15 + Math.random() * 0.45, a: Math.random() * 6, gold: i % 4 === 0
  }));
  draw();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  hexes.forEach(h => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const ang = h.a + k * Math.PI / 3;
      ctx.lineTo(h.x + mx * h.r + h.r * Math.cos(ang), h.y + my * h.r + h.r * Math.sin(ang));
    }
    ctx.closePath();
    ctx.strokeStyle = h.gold ? 'rgba(255,203,18,.4)' : 'rgba(210,214,228,.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
}
function loop() {
  hexes.forEach(h => {
    h.y -= h.v; h.a += 0.003;
    if (h.y < -h.r * 2) { h.y = H + h.r * 2; h.x = Math.random() * W; }
  });
  draw();
  frame = requestAnimationFrame(loop);
}
addEventListener('resize', resize);
hero.addEventListener('pointermove', e => {
  const r = hero.getBoundingClientRect();
  mx = (e.clientX - r.left) / r.width - 0.5;
  my = (e.clientY - r.top) / r.height - 0.5;
});
resize();
if (!calm && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting) loop();
  }).observe(hero);
}
