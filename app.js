const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ct-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ct-' + k, JSON.stringify(v)); } catch {} }
};

/* ---------- Theme and language ---------- */
const media = matchMedia('(prefers-color-scheme: dark)');
let theme = store.get('theme', 'light');
function applyTheme() {
  document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
  $$('[data-theme-choice]').forEach(b => b.classList.toggle('on', b.dataset.themeChoice === theme));
}
media.addEventListener('change', applyTheme);
$$('[data-theme-choice]').forEach(b => b.onclick = () => { theme = b.dataset.themeChoice; store.set('theme', theme); applyTheme(); });
applyTheme();

const words = {
  es: { reading:'Vista de lectura [Demo]', notes:'Limpiar mis notas', teacher:'Vista del profesor', tagline:'“Contenido web legible para cada mente”', installLink:'¡Haz clic para instalar la extensión!', light:'Claro', dark:'Oscuro', system:'Sistema', clean:'Limpiar notas', undo:'Deshacer', new:'Nuevo', score:'Puntuación de legibilidad:', fixes:'Mejoras sugeridas:', back:'Volver', install:'INSTALAR' },
  fr: { reading:'Mode lecture [Démo]', notes:'Nettoyer mes notes', teacher:'Aperçu enseignant', tagline:'« Un web lisible pour tous les esprits »', installLink:"Cliquez pour installer l'extension !", light:'Clair', dark:'Sombre', system:'Système', clean:'Nettoyer', undo:'Annuler', new:'Nouveau', score:'Score de lisibilité :', fixes:'Corrections suggérées :', back:'Retour', install:'INSTALLER' }
};
const english = {};
$$('[data-i18n]').forEach(el => english[el.dataset.i18n] = el.textContent);
function applyLanguage(lang) {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => el.textContent = words[lang]?.[el.dataset.i18n] ?? english[el.dataset.i18n]);
}
const language = $('#language');
if (language) {
  language.value = store.get('lang', 'en');
  language.onchange = () => { store.set('lang', language.value); applyLanguage(language.value); };
}
applyLanguage(store.get('lang', 'en'));

const gear = $('#gear');
if (gear) {
  gear.onclick = () => { const p = $('#settings'); p.hidden = !p.hidden; gear.setAttribute('aria-expanded', !p.hidden); };
  document.addEventListener('click', e => { if (!e.target.closest('#settings, #gear')) $('#settings').hidden = true; });
}

let toastTimer;
function toast(message, onUndo) {
  $('#toastText').textContent = message;
  const b = $('#toastUndo');
  b.hidden = !onUndo;
  b.onclick = () => { onUndo(); $('#toast').hidden = true; };
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  if (!onUndo) toastTimer = setTimeout(() => $('#toast').hidden = true, 6000);
}

const page = document.body.dataset.page;
if (page === 'store') $('#install').onclick = () => {
  toast('Demo only: nothing is installed. Opening Reading View...');
  setTimeout(() => location.href = 'reading.html', 1500);
};

/* ---------- Reading view widget ---------- */
if (page === 'reading') {
  const defaults = { font:'lexend', size:16, letter:0, line:1.4, word:0, tint:'cream', color:'black', width:340, leftOnly:true };
  const presets = {
    default: defaults,
    compact: { ...defaults, size:14, line:1.2 },
    spacious: { ...defaults, size:18, letter:1.5, line:2, word:5, width:520 },
    night: { ...defaults, tint:'night', color:'light' },
    large: { ...defaults, size:24, line:1.7, width:640 }
  };
  const fonts = { dyslexic:'OpenDyslexic, sans-serif', verdana:'Verdana, sans-serif', lexend:'Lexend, sans-serif' };
  // Rosé Pine tints
  const tints = { white:'#fffaf3', cream:'#faf4ed', blue:'#dde9e8', gray:'#f2e9e1', yellow:'#fbebd0', night:'#191724' };
  const colors = { black:'#191724', darkgray:'#464261', navy:'#286983', light:'#e0def4' };
  let applied = { ...defaults, ...store.get('reading', {}) };
  let draft = { ...applied };

  function render() {
    const r = $('#reader'), p = r.querySelector('p');
    r.style.background = tints[applied.tint];
    r.style.color = colors[applied.color];
    Object.assign(p.style, { fontFamily:fonts[applied.font], fontSize:applied.size + 'px', letterSpacing:applied.letter + 'px', lineHeight:applied.line, wordSpacing:applied.word + 'px', maxWidth:applied.width + 'px', textAlign:applied.leftOnly ? 'left' : 'justify' });
  }
  function syncControls() {
    $$('button[data-key]').forEach(b => b.classList.toggle('on', draft[b.dataset.key] === b.dataset.value));
    $$('input[data-key]').forEach(i => i.value = draft[i.dataset.key]);
    $('#leftOnly').checked = draft.leftOnly;
  }
  // Widget history: one step per change, including Reset to Default
  let committed = { ...applied }, past = [], future = [];
  function preview() { applied = { ...draft }; store.set('reading', applied); syncControls(); render(); }
  function updateHistoryButtons() { $('#wUndo').disabled = !past.length; $('#wRedo').disabled = !future.length; }
  function apply() {
    preview();
    if (Object.keys(defaults).some(k => committed[k] !== applied[k])) {
      past.push(committed); committed = { ...applied }; future = [];
    }
    updateHistoryButtons();
  }
  function step(from, to) {
    if (!from.length) return;
    to.push(committed); committed = from.pop(); draft = { ...committed };
    $('#preset').value = ''; preview(); updateHistoryButtons();
  }
  $('#wUndo').onclick = () => step(past, future);
  $('#wRedo').onclick = () => step(future, past);
  updateHistoryButtons();
  function openWidget(open) {
    if (open) { draft = { ...applied }; syncControls(); $('#preset').value = ''; }
    $('#widget').hidden = !open;
    document.body.classList.toggle('widget-open', open);
    $('#ct').setAttribute('aria-expanded', open);
  }
  function showTab(name) {
    $$('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== name);
    $$('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  }
  $('#ct').onclick = () => openWidget($('#widget').hidden);
  $$('[data-tab]').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  $$('button[data-key]').forEach(b => b.onclick = () => { draft[b.dataset.key] = b.dataset.value; apply(); });
  $$('input[data-key]').forEach(i => { i.oninput = () => { draft[i.dataset.key] = Number(i.value); preview(); }; i.onchange = apply; });
  $('#leftOnly').onchange = e => { draft.leftOnly = e.target.checked; apply(); };
  $('#preset').onchange = e => { draft = { ...presets[e.target.value] }; apply(); };
  $('#reset').onclick = () => { draft = { ...defaults }; $('#preset').value = ''; apply(); };
  $('#done').onclick = () => openWidget(false);
  showTab('text');
  render();
}

/* ---------- Shared text input (notes and teacher) ---------- */
function textInput(onText) {
  const drop = $('#drop'), manual = $('#manual'), file = $('#file');
  const load = text => { if (text.trim()) onText(text); };
  const readFile = f => {
    if (!f) return;
    if (!/\.(txt|md)$/i.test(f.name) && f.type !== 'text/plain') return toast('Please use a .txt or .md file.');
    f.text().then(load);
  };
  const showManual = () => { $('#dropEmpty').hidden = true; manual.hidden = false; manual.focus(); };
  $('#pasteBtn').onclick = async () => {
    try { const t = await navigator.clipboard.readText(); t.trim() ? load(t) : showManual(); }
    catch { showManual(); }
  };
  drop.ondblclick = e => { if (!$('#dropEmpty').hidden && !e.target.closest('button')) showManual(); };
  $('#uploadBtn').onclick = () => file.click();
  file.onchange = () => { readFile(file.files[0]); file.value = ''; };
  manual.onchange = () => load(manual.value);
  document.addEventListener('paste', e => {
    if (e.target === manual || !$('#doc').hidden) return;
    load(e.clipboardData.getData('text/plain'));
  });
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => {
    e.preventDefault(); drop.classList.remove('over');
    e.dataTransfer.files.length ? readFile(e.dataTransfer.files[0]) : load(e.dataTransfer.getData('text/plain'));
  };
}
function showDoc(text) {
  $('#dropEmpty').hidden = !!text;
  $('#manual').hidden = true;
  $('#manual').value = '';
  $('#doc').hidden = !text;
  $('#doc').textContent = text;
}

/* Builds headings, paragraphs and lists using textContent (safe for pasted text) */
function formatClean(el, text) {
  el.textContent = '';
  let list = null;
  const lines = text.split(/\r?\n/).map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
  lines.forEach((line, i) => {
    const bullet = line.match(/^(?:[-*•·]|\d+[.)])\s+(.*)/);
    if (bullet) {
      if (!list) list = el.appendChild(document.createElement('ul'));
      list.appendChild(document.createElement('li')).textContent = bullet[1];
    } else {
      list = null;
      const heading = line.startsWith('#') || (i === 0 && line.length < 60 && lines.length > 1);
      el.appendChild(document.createElement(heading ? 'h3' : 'p')).textContent = line.replace(/^#+\s*/, '');
    }
  });
}

/* Undo history */
function history_(initial, render) {
  let state = initial, past = [];
  const api = {
    get: () => state,
    set(next) { past.push(state); state = next; update(); },
    undo() { if (past.length) { state = past.pop(); update(); } else toast('Nothing to undo yet.'); }
  };
  function update() { store.set(page, state); render(state); }
  $('#undo').onclick = api.undo;
  update();
  return api;
}

/* Confirm before clearing (error prevention). Returns a function that opens the dialog. */
function confirmDialog(question, onClear) {
  const dialog = document.body.appendChild(document.createElement('dialog'));
  dialog.className = 'confirm';
  dialog.setAttribute('aria-labelledby', 'confirmTitle');
  dialog.innerHTML = '<form method="dialog"><h2 id="confirmTitle"></h2><div><button class="btn" value="cancel" autofocus>Cancel</button><button class="btn danger" value="clear">Clear</button></div></form>';
  dialog.querySelector('h2').textContent = question;
  dialog.onclose = () => { if (dialog.returnValue === 'clear') onClear(); };
  return () => { dialog.returnValue = ''; dialog.showModal(); };
}

/* ---------- Clean My Notes ---------- */
if (page === 'notes') {
  const h = history_(store.get('notes', { text:'', clean:false }), s => {
    showDoc(s.text);
    $('#doc').className = 'doc ' + (s.clean ? 'clean' : 'raw');
    if (s.clean) formatClean($('#doc'), s.text);
  });
  textInput(text => { $('#toast').hidden = true; h.set({ text, clean:false }); });
  $('#clean').onclick = () => {
    const typed = $('#manual').value;
    const s = typed.trim() ? { text:typed, clean:false } : h.get();
    if (!s.text) return toast('Paste or upload some notes first.');
    if (s.clean) return toast('These notes are already clean.');
    h.set({ ...s, clean:true });
  };
  const ask = confirmDialog('Clear all notes?', () => {
    h.set({ text:'', clean:false });
    toast('Notes cleared.', h.undo);
  });
  $('#new').onclick = () => {
    if (!h.get().text && !$('#manual').value.trim()) { showDoc(''); return toast('Ready for new text.'); }
    // keep anything typed but not yet loaded, so Undo can restore it
    if (!h.get().text) h.set({ text:$('#manual').value, clean:false });
    ask();
  };
}

/* ---------- Teacher Preview ---------- */
if (page === 'teacher') {
  const fixes = [['size','Increase Font Size',26], ['cream','Use Cream Color Tint',21], ['font','Use Lexend Font',24]];
  const h = history_(store.get('teacher', { text:'', done:[] }), s => {
    showDoc(s.text);
    $('#doc').className = ['doc', 'hard', ...s.done].join(' ');
    const score = s.text ? fixes.reduce((n, [k,,v]) => n + (s.done.includes(k) ? v : 0), 29) : 0;
    $('#score').textContent = score + '%';
    $('#fill').style.width = score + '%';
    $('#fill').style.background = score < 50 ? '#eb6f92' : score < 100 ? '#f6c177' : '#9ccfd8';
    const box = $('#fixes');
    box.textContent = '';
    if (!s.text) return;
    fixes.filter(([k]) => !s.done.includes(k)).forEach(([key, label, value]) => {
      const b = box.appendChild(document.createElement('button'));
      b.appendChild(document.createElement('span')).textContent = '• ' + label;
      b.appendChild(document.createElement('b')).textContent = '+' + value + '%';
      b.onclick = e => { e.stopPropagation(); h.set({ ...h.get(), done:[...h.get().done, key] }); };
    });
    if (score === 100) box.innerHTML = '<span class="check" aria-label="All fixes applied">&#9745;&#65038;</span>';
  });
  textInput(text => { $('#toast').hidden = true; h.set({ text, done:[] }); });
  const ask = confirmDialog('Clear all text?', () => {
    h.set({ text:'', done:[] });
    toast('Preview cleared.', h.undo);
  });
  $('#new').onclick = () => {
    if (!h.get().text && !$('#manual').value.trim()) { showDoc(''); return toast('Ready for new text.'); }
    if (!h.get().text) h.set({ text:$('#manual').value, done:[] });
    ask();
  };
}