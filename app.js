// ─── State ────────────────────────────────────────────────────────────────────

const S = {
  text: '',
  size: 42,
  weight: 400,
  speed: 60,        // px/s
  view: 'settings', // 'settings' | 'prompter'
  playing: false,
  scrollY: 0,
};

const RL = 33; // reading line position in vh from top

// ─── Scroll engine ────────────────────────────────────────────────────────────

let lastTs = null;
let rafId = null;

function tick(ts) {
  if (!lastTs) lastTs = ts;
  S.scrollY += S.speed * (ts - lastTs) / 1000;
  lastTs = ts;
  applyScroll();
  if (S.playing) rafId = requestAnimationFrame(tick);
}

function applyScroll() {
  const g = document.getElementById('g-layer');
  const w = document.getElementById('w-inner');
  if (!g || !w) return;
  const t = `translateY(-${S.scrollY}px)`;
  g.style.transform = t;
  w.style.transform = t;
  const scrubber = document.getElementById('scrubber');
  if (scrubber) scrubber.value = S.scrollY;
}

function play() {
  S.playing = true;
  lastTs = null;
  rafId = requestAnimationFrame(tick);
}

function pause() {
  S.playing = false;
  cancelAnimationFrame(rafId);
}

function toggle() {
  S.playing ? pause() : play();
  const btn = document.getElementById('playbtn');
  if (btn) btn.textContent = S.playing ? '⏸' : '▶';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function esc(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function layerCSS(color) {
  return [
    'position:absolute;top:0;left:0;right:0;',
    `padding:${RL}vh 10vw 70vh;`,
    `font-size:${S.size}px;`,
    `font-weight:${S.weight};`,
    `line-height:1.75;`,
    `font-family:'Noto Sans',sans-serif;`,
    `color:${color};`,
  ].join('');
}

function slider(id, label, min, max, step, val, disp) {
  return `
    <div>
      <div class="flex justify-between mb-3">
        <span class="text-xs uppercase tracking-[0.2em] text-gray-600">${label}</span>
        <span id="${id}v" class="text-xs text-gray-500">${disp}</span>
      </div>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">
    </div>`;
}

const LOREM = `Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.

Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Vestibulum tortor quam, feugiat vitae, ultricies eget, tempor sit amet, ante. Donec eu libero sit amet quam egestas semper.

Aenean ultricies mi vitae est. Mauris placerat eleifend leo. Quisque sit amet est et sapien ullamcorper pharetra. Vestibulum erat wisi, condimentum sed, commodo vitae, ornare sit amet, wisi.`;

// ─── Settings view ────────────────────────────────────────────────────────────

function settingsHTML() {
  return `
<div class="min-h-screen bg-black flex flex-col items-center justify-center p-8">
  <p class="text-xs uppercase tracking-[0.5em] text-gray-700 mb-12">Prompteur</p>

  <div class="w-full max-w-lg space-y-8">

    <div>
      <div class="flex justify-between items-baseline mb-2">
        <span class="text-xs uppercase tracking-[0.2em] text-gray-600">Texte</span>
        <button id="lorembtn" class="text-xs text-gray-700 hover:text-gray-400 uppercase tracking-widest transition-colors">+ Lorem</button>
      </div>
      <textarea id="tinput"
        class="w-full h-52 bg-black border border-gray-800 p-4 text-white text-sm resize-y focus:outline-none focus:border-gray-600 font-mono leading-relaxed"
        placeholder="Collez votre texte ici…"
      >${esc(S.text)}</textarea>
    </div>

    ${slider('sz', 'Taille',    20,  120,  1,  S.size,   S.size + ' px')}
    ${slider('wt', 'Épaisseur', 100, 900,  50, S.weight, S.weight)}
    ${slider('sp', 'Vitesse',   5,   200,  5,  S.speed,  S.speed + ' px/s')}

    <button id="gobtn"
      class="w-full mt-2 py-4 bg-white text-black text-xs font-bold uppercase tracking-[0.4em] hover:bg-gray-100 transition-colors">
      Commencer →
    </button>
  </div>
</div>`;
}

// ─── Prompter view ────────────────────────────────────────────────────────────

function prompterHTML() {
  const body = `<pre style="font-family:inherit;white-space:pre-wrap;word-break:break-word;margin:0;">${esc(S.text)}</pre>`;

  return `
<div id="proot" class="fixed inset-0 bg-black overflow-hidden" tabindex="0">

  <!-- Gray layer — upcoming text -->
  <div id="g-layer" style="${layerCSS('rgba(255,255,255,0.25)')}">
    ${body}
  </div>

  <!-- White layer — already read, clipped to top ${RL}vh -->
  <div style="position:fixed;top:0;left:0;right:0;height:${RL}vh;overflow:hidden;pointer-events:none;z-index:2;">
    <div id="w-inner" style="${layerCSS('rgba(255,255,255,1)')}">
      ${body}
    </div>
  </div>

  <!-- Reading line -->
  <div style="position:fixed;top:${RL}vh;left:0;right:0;height:1px;background:rgba(255,255,255,0.1);pointer-events:none;z-index:5;"></div>

  <!-- Top fade (hides already-read text) -->
  <div style="position:fixed;top:0;left:0;right:0;height:12vh;background:linear-gradient(to bottom,#000 0%,transparent 100%);pointer-events:none;z-index:10;"></div>

  <!-- Bottom fade (softens incoming text) -->
  <div style="position:fixed;bottom:0;left:0;right:0;height:25vh;background:linear-gradient(to top,#000 0%,transparent 100%);pointer-events:none;z-index:10;"></div>

  <!-- Controls -->
  <div class="fixed inset-x-0 flex justify-center items-center gap-10 z-20" style="bottom:3rem;">
    <button id="backbtn"
      class="text-gray-700 hover:text-gray-400 text-xs uppercase tracking-widest transition-colors">
      ← Réglages
    </button>
    <button id="playbtn"
      class="text-2xl text-white w-11 h-11 flex items-center justify-center border border-gray-800 hover:border-gray-500 rounded-full transition-colors">
      ▶
    </button>
  </div>

  <!-- Scrubber -->
  <div style="position:fixed;bottom:0;left:0;right:0;z-index:30;padding-bottom:6px;">
    <input id="scrubber" type="range" min="0" max="1000" value="0"
      style="width:100%;display:block;height:2px;background:rgba(255,255,255,0.08);margin:0;">
  </div>
</div>`;
}

// ─── Render & events ──────────────────────────────────────────────────────────

function render() {
  document.getElementById('app').innerHTML =
    S.view === 'settings' ? settingsHTML() : prompterHTML();

  if (S.view === 'settings') {
    document.getElementById('tinput').addEventListener('input', e => {
      S.text = e.target.value;
    });

    document.getElementById('lorembtn').addEventListener('click', () => {
      S.text = LOREM;
      document.getElementById('tinput').value = LOREM;
    });

    const bind = (id, key, suffix) => {
      document.getElementById(id).addEventListener('input', e => {
        S[key] = +e.target.value;
        document.getElementById(id + 'v').textContent = S[key] + (suffix || '');
      });
    };
    bind('sz', 'size',   ' px');
    bind('wt', 'weight', '');
    bind('sp', 'speed',  ' px/s');

    document.getElementById('gobtn').addEventListener('click', () => {
      S.text = document.getElementById('tinput').value;
      S.scrollY = 0;
      S.view = 'prompter';
      render();
    });

  } else {
    applyScroll();
    document.getElementById('proot')?.focus();

    document.getElementById('playbtn').addEventListener('click', toggle);
    document.getElementById('backbtn').addEventListener('click', () => {
      pause();
      S.view = 'settings';
      render();
    });

    requestAnimationFrame(() => {
      const g = document.getElementById('g-layer');
      const scrubber = document.getElementById('scrubber');
      if (!g || !scrubber) return;
      const rlPx = RL / 100 * window.innerHeight;
      scrubber.max = Math.max(0, g.offsetHeight - rlPx - window.innerHeight * 0.70);
      scrubber.value = S.scrollY;
      scrubber.addEventListener('input', e => {
        S.scrollY = +e.target.value;
        applyScroll();
      });
    });
  }
}

// ─── Global keyboard & wheel ──────────────────────────────────────────────────

document.addEventListener('keydown', e => {
  if (S.view !== 'prompter') return;
  if (e.code === 'Space')     { e.preventDefault(); toggle(); }
  if (e.code === 'Escape')    { pause(); S.view = 'settings'; render(); }
  if (e.code === 'ArrowUp')   { S.scrollY = Math.max(0, S.scrollY - 60); applyScroll(); }
  if (e.code === 'ArrowDown') { S.scrollY += 60; applyScroll(); }
});

document.addEventListener('wheel', e => {
  if (S.view !== 'prompter') return;
  S.scrollY = Math.max(0, S.scrollY + e.deltaY * 0.6);
  applyScroll();
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

render();
