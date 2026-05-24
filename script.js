/* ═══════════════════════════════════════════════════
   SONY WH-1000XM6 — SCROLL ENGINE
   Canvas image-sequence · Storytelling beats · Navbar
   ═══════════════════════════════════════════════════ */

'use strict';

/* ─── CONFIG ─── */
const TOTAL_FRAMES  = 120;
const FRAME_PATH    = (n) => `public/frames/ezgif-frame-${String(n * 2).padStart(3,'0')}.jpg`;

// Scroll progress thresholds (0–1)
const BEATS = {
  hero:    { start: 0.00, end: 0.15 },
  eng:     { start: 0.16, end: 0.35 },
  noise:   { start: 0.36, end: 0.55 },
  sound:   { start: 0.56, end: 0.75 },
  cta:     { start: 0.76, end: 1.00 },
};

/* ─── STATE ─── */
const images   = [];
let   loaded   = 0;
let   ready    = false;
let   currentFrame = 0;
let   rafId    = null;
let   targetFrame  = 0;

/* ─── DOM REFS ─── */
const canvas        = document.getElementById('heroCanvas');
const ctx           = canvas.getContext('2d');
const loadScreen    = document.getElementById('loadingScreen');
const loadBar       = document.getElementById('loadingBar');
const loadPct       = document.getElementById('loadingPct');
const navbar        = document.getElementById('navbar');
const beat1         = document.getElementById('beat1');
const beat2         = document.getElementById('beat2');
const beat3         = document.getElementById('beat3');
const beat4         = document.getElementById('beat4');
const beat5         = document.getElementById('beat5');
const canvasGlow    = document.getElementById('canvasGlow');
const canvasSection = document.getElementById('canvasSection');

/* ════════════════════════════════════════════
   1. CANVAS SIZING
   ════════════════════════════════════════════ */
function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  if (ready && images[currentFrame]?.complete) {
    drawFrame(currentFrame);
  }
}

/* ════════════════════════════════════════════
   2. DRAW A FRAME (centered, contain)
   ════════════════════════════════════════════ */
function drawFrame(index) {
  const img = images[index];
  if (!img || !img.complete || !img.naturalWidth) return;

  const cw = canvas.width;
  const ch = canvas.height;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = cw / ch;

  let dw, dh, dx, dy;
  if (ir > cr) {
    dw = cw;
    dh = cw / ir;
  } else {
    dh = ch;
    dw = ch * ir;
  }
  dx = (cw - dw) / 2;
  dy = (ch - dh) / 2;

  ctx.clearRect(0, 0, cw, ch);
  // Fill background exactly matching image bg
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

/* ════════════════════════════════════════════
   3. PRELOAD ALL FRAMES
   ════════════════════════════════════════════ */
function preloadFrames() {
  // Batch preload: first load frames 1,60,120,180,240 immediately (key frames)
  // then fill in the rest
  const priorityFrames = [1, 15, 30, 45, 60, 75, 90, 105, 120];

  function loadSingle(n) {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = FRAME_PATH(n);
      img.onload = img.onerror = () => {
        loaded++;
        const pct = Math.round((loaded / TOTAL_FRAMES) * 100);
        loadBar.style.width = pct + '%';
        loadPct.textContent  = pct + '%';

        // Draw first frame as soon as it arrives
        if (n === 1 && img.complete) {
          resizeCanvas();
          drawFrame(0);
        }
        resolve();
      };
      images[n - 1] = img;
    });
  }

  // Sequential batched loading — priority frames first
  const allIndices = Array.from({length: TOTAL_FRAMES}, (_, i) => i + 1);
  const ordered    = [
    ...priorityFrames,
    ...allIndices.filter(i => !priorityFrames.includes(i))
  ];

  let chain = Promise.resolve();
  const BATCH = 12; // parallel batch size
  for (let i = 0; i < ordered.length; i += BATCH) {
    const batch = ordered.slice(i, i + BATCH);
    chain = chain.then(() => Promise.all(batch.map(loadSingle)));
  }

  chain.then(() => {
    ready = true;
    setTimeout(() => {
      loadScreen.classList.add('hidden');
      beat1.classList.add('visible');
      startRenderLoop();
    }, 400);
  });
}

/* ════════════════════════════════════════════
   4. RENDER LOOP — smooth interpolation
   ════════════════════════════════════════════ */
function startRenderLoop() {
  function loop() {
    // Lerp toward target
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) > 0.1) {
      currentFrame += diff * 0.08;
    } else {
      currentFrame = targetFrame;
    }
    drawFrame(Math.round(currentFrame));
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);
}

/* ════════════════════════════════════════════
   5. SCROLL LOGIC
   ════════════════════════════════════════════ */
function getScrollProgress() {
  const rect   = canvasSection.getBoundingClientRect();
  const total  = canvasSection.offsetHeight - window.innerHeight;
  const scrolled = -rect.top;
  return Math.max(0, Math.min(1, scrolled / total));
}

function mapRange(value, inMin, inMax, outMin, outMax) {
  const clamped = Math.max(inMin, Math.min(inMax, value));
  return outMin + ((clamped - inMin) / (inMax - inMin)) * (outMax - outMin);
}

function updateBeats(progress) {
  const frameTarget = mapRange(progress, 0, 1, 0, TOTAL_FRAMES - 1);
  targetFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameTarget));

  function processBeat(beatObj, el) {
    if (progress >= beatObj.start && progress <= beatObj.end) {
      const beatProgress = (progress - beatObj.start) / (beatObj.end - beatObj.start);
      let opacity = 1;
      let yOffset = 0;

      // Smooth fade-in and slide-up (first 15%)
      if (beatProgress < 0.15) {
        const p = beatProgress / 0.15;
        // Ease-out mapping
        const easeP = 1 - Math.pow(1 - p, 3);
        opacity = p;
        yOffset = 30 * (1 - easeP);
      }
      // Smooth fade-out and slide-up (last 15%)
      else if (beatProgress > 0.85) {
        const p = (1 - beatProgress) / 0.15;
        const easeP = 1 - Math.pow(1 - p, 3);
        opacity = p;
        yOffset = -30 * (1 - easeP);
      }

      el.style.opacity = opacity;
      el.style.visibility = 'visible';
      el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';

      // Apply parallax transform
      const content = el.firstElementChild;
      if (content) {
        content.style.transform = `translateY(${yOffset}px)`;
      }
    } else {
      el.style.opacity = 0;
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
      if (el.firstElementChild) {
        el.firstElementChild.style.transform = `translateY(30px)`;
      }
    }
  }

  processBeat(BEATS.hero, beat1);
  processBeat(BEATS.eng, beat2);
  processBeat(BEATS.noise, beat3);
  processBeat(BEATS.sound, beat4);
  processBeat(BEATS.cta, beat5);

  const glowOpacity = progress < 0.1 ? progress * 10 :
                      progress > 0.9 ? (1 - progress) * 10 : 1;
  if (canvasGlow) canvasGlow.style.opacity = glowOpacity;
}

/* ════════════════════════════════════════════
   6. NAVBAR SCROLL BEHAVIOR
   ════════════════════════════════════════════ */
function updateNavbar() {
  if (window.scrollY > 40) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}

/* ════════════════════════════════════════════
   7. BELOW-FOLD SECTION ANIMATIONS
   ════════════════════════════════════════════ */
function initIntersectionObserver() {
  const cards = document.querySelectorAll('.spec-card, .buy-inner > *');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });

  cards.forEach((card, i) => {
    card.style.opacity   = '0';
    card.style.transform = 'translateY(24px)';
    card.style.transition = `opacity 0.6s ${i * 0.07}s cubic-bezier(0.16,1,0.3,1),
                              transform 0.6s ${i * 0.07}s cubic-bezier(0.16,1,0.3,1)`;
    io.observe(card);
  });
}

/* ════════════════════════════════════════════
   8. COLOR SWATCHES
   ════════════════════════════════════════════ */
function initSwatches() {
  const swatches = document.querySelectorAll('.swatch');
  swatches.forEach(sw => {
    sw.addEventListener('click', () => {
      swatches.forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
    });
  });
}

/* ════════════════════════════════════════════
   9. MOBILE NAV TOGGLE
   ════════════════════════════════════════════ */
function initMobileNav() {
  const hamburger = document.getElementById('navHamburger');
  const links     = document.getElementById('navLinks');
  hamburger.addEventListener('click', () => {
    const open = links.style.display === 'flex';
    if (open) {
      links.style.display = 'none';
    } else {
      links.style.display = 'flex';
      links.style.flexDirection = 'column';
      links.style.position = 'absolute';
      links.style.top = '60px';
      links.style.left = '0';
      links.style.right = '0';
      links.style.background = 'rgba(5,5,5,0.96)';
      links.style.padding = '1.5rem 2rem 2rem';
      links.style.backdropFilter = 'blur(20px)';
      links.style.borderBottom = '1px solid rgba(255,255,255,0.07)';
    }
  });
}

/* ════════════════════════════════════════════
   10. SCROLL PERFORMANCE — passive listener
   ════════════════════════════════════════════ */
function onScroll() {
  updateNavbar();
  if (!ready) return;
  const progress = getScrollProgress();
  updateBeats(progress);
}

/* ════════════════════════════════════════════
   11. SMOOTH ANCHOR SCROLLING
   ════════════════════════════════════════════ */
function initSmoothAnchors() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if (!el) return;

      // If it's a section inside the canvas, calculate position
      const isCanvasSection = ['overview','technology','noise'].includes(id);
      if (isCanvasSection) {
        e.preventDefault();
        const section = document.getElementById('canvasSection');
        const progress = id === 'overview' ? 0.05 :
                         id === 'technology' ? 0.25 : 0.50;
        const totalH = section.offsetHeight - window.innerHeight;
        const scrollTo = section.offsetTop + progress * totalH;
        window.scrollTo({ top: scrollTo, behavior: 'smooth' });
      }
    });
  });
}

/* ════════════════════════════════════════════
   12. PARALLAX MICRO-EFFECTS on canvas panels
   ════════════════════════════════════════════ */
function initParallax() {
  document.addEventListener('mousemove', (e) => {
    if (!ready) return;
    const x = (e.clientX / window.innerWidth  - 0.5) * 8;
    const y = (e.clientY / window.innerHeight - 0.5) * 6;
    canvasGlow.style.transform = `translate(${x}px, ${y}px)`;
  });
}

/* ════════════════════════════════════════════
   13. BOOT SEQUENCE
   ════════════════════════════════════════════ */
function init() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('scroll', onScroll,    { passive: true });

  initIntersectionObserver();
  initSwatches();
  initMobileNav();
  initSmoothAnchors();
  initParallax();

  // Start preloading
  preloadFrames();
}

document.addEventListener('DOMContentLoaded', init);
