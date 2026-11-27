/* =========================================================
   CareerX – Student Profile  |  script.js
   Themes, validation, photo preview, localStorage, summary
   ========================================================= */
'use strict';

const STORE_KEY = 'careerxProfile';
const THEME_KEY = 'careerxTheme';

/* ---------- 8 selectable themes (id matches data-theme in CSS) ---------- */
const THEMES = [
  { id: 'purple',   name: 'Purple & Blue',     c: ['#7c3aed', '#3b82f6'] },
  { id: 'ocean',    name: 'Ocean Blue',        c: ['#0369a1', '#06b6d4'] },
  { id: 'emerald',  name: 'Emerald Green',     c: ['#047857', '#34d399'] },
  { id: 'sunset',   name: 'Sunset Orange',     c: ['#ea580c', '#e11d48'] },
  { id: 'pink',     name: 'Pink & Purple',     c: ['#db2777', '#8b5cf6'] },
  { id: 'dark',     name: 'Dark Professional', c: ['#6366f1', '#0f172a'] },
  { id: 'gold',     name: 'Royal Gold',        c: ['#92400e', '#f5b301'] },
  { id: 'midnight', name: 'Midnight Black',    c: ['#22d3ee', '#000000'] }
];

const $ = (sel) => document.querySelector(sel);
const form = $('#formView');
const summary = $('#summaryView');
const toastEl = $('#toast');
let photoData = '';          // profile picture as a data URL

/* ---------- Safe localStorage helpers ---------- */
const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const store = (key, val) => { try { localStorage.setItem(key, val); return true; } catch { return false; } };

/* ---------- Escape text before putting it in HTML ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Toast notification ---------- */
let toastTimer;
function toast(message, type = 'success') {
  toastEl.textContent = message;
  toastEl.className = 'toast show' + (type === 'error' ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3500);
}

/* =========================================================
   THEMES
   ========================================================= */
function setTheme(id) {
  document.documentElement.dataset.theme = id;
  store(THEME_KEY, id);
  document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
}

function buildThemeSwitcher() {
  const box = $('#themes');
  THEMES.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.dataset.id = t.id;
    b.title = t.name;
    b.setAttribute('aria-label', t.name + ' theme');
    b.style.background = `linear-gradient(135deg, ${t.c[0]}, ${t.c[1]})`;
    b.addEventListener('click', () => setTheme(t.id));
    box.appendChild(b);
  });
  const saved = localStorage.getItem(THEME_KEY);
  setTheme(THEMES.some((t) => t.id === saved) ? saved : 'purple');
}

/* =========================================================
   VALIDATION
   ========================================================= */
const required = (label) => (v) => (v.trim() ? '' : `Please ${label}.`);

const rules = {
  fullName: (v) => /^[A-Za-z][A-Za-z .'-]{2,}$/.test(v.trim()) ? '' : 'Enter your full name (letters only, at least 3 characters).',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email, like name@example.com.',
  mobile: (v) => /^[6-9]\d{9}$/.test(v.trim()) ? '' : 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.',
  dob: (v) => {
    if (!v) return 'Select your date of birth.';
    const d = new Date(v), now = new Date();
    if (d > now) return 'Date of birth cannot be in the future.';
    const age = now.getFullYear() - d.getFullYear();
    return age < 14 || age > 60 ? 'Enter a valid date of birth.' : '';
  },
  gender: required('select your gender'),
  college: required('enter your college name'),
  university: required('enter your university name'),
  department: required('enter your department'),
  year: required('select your year of study')
};

/* Validate one field and show/hide its error message */
function validateField(name) {
  const input = form.elements[name];
  const msg = rules[name](input.value);
  form.querySelector(`[data-err="${name}"]`).textContent = msg;
  input.classList.toggle('invalid', !!msg);
  input.setAttribute('aria-invalid', !!msg);
  return !msg;
}

/* Validate every field; focus the first invalid one */
function validateAll() {
  const bad = Object.keys(rules).filter((n) => !validateField(n));
  if (bad.length) form.elements[bad[0]].focus();
  return bad.length === 0;
}

/* Live feedback: re-check a field once it has been marked invalid, or when the user leaves it */
form.addEventListener('focusout', (e) => { if (rules[e.target.name]) validateField(e.target.name); });
form.addEventListener('input', (e) => { if (rules[e.target.name] && e.target.classList.contains('invalid')) validateField(e.target.name); });
form.elements.mobile.addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); }); // digits only

/* Date of birth cannot be picked in the future */
form.elements.dob.max = new Date().toISOString().split('T')[0];

/* =========================================================
   PROFILE PICTURE (preview + downscale to keep storage small)
   ========================================================= */
function setPhoto(dataUrl) {
  photoData = dataUrl;
  $('#photoPreview').innerHTML = dataUrl ? `<img src="${dataUrl}" alt="Profile picture preview">` : '<i class="fa-solid fa-user"></i>';
}

$('#photo').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('Please choose an image file (JPG or PNG).', 'error');
  if (file.size > 5 * 1024 * 1024) return toast('Image is too large. Choose one under 5 MB.', 'error');

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 300 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = img.width * scale; c.height = img.height * scale;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      setPhoto(c.toDataURL('image/jpeg', 0.85));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

/* =========================================================
   SUBMIT, SAVE, EDIT, CLEAR
   ========================================================= */
const checked = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((c) => c.value);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateAll()) return toast('Please fix the highlighted fields.', 'error');

  const profile = { photo: photoData, comm: checked('comm'), tech: checked('tech') };
  Object.keys(rules).forEach((n) => { profile[n] = form.elements[n].value.trim(); });

  if (!store(STORE_KEY, JSON.stringify(profile))) return toast('Could not save. Browser storage is full or blocked.', 'error');
  showSummary(profile);
  toast('Success! Your career profile has been created.');
});

/* Fill the form from a saved profile (used by Edit) */
function fillForm(p) {
  Object.keys(rules).forEach((n) => { form.elements[n].value = p[n] || ''; });
  form.querySelectorAll('input[name="comm"], input[name="tech"]').forEach((c) => {
    c.checked = (p[c.name] || []).includes(c.value);
  });
  setPhoto(p.photo || '');
}

function clearForm() {
  form.reset();
  setPhoto('');
  form.querySelectorAll('.err').forEach((el) => { el.textContent = ''; });
  form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}

$('#clearBtn').addEventListener('click', () => { clearForm(); toast('Form cleared.'); });

/* =========================================================
   PROFILE SUMMARY
   ========================================================= */
function showSummary(p) {
  const dob = new Date(p.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const avatar = p.photo ? `<img src="${p.photo}" alt="${esc(p.fullName)}">` : esc(p.fullName[0].toUpperCase());
  const item = (icon, label, value) => `<div><i class="fa-solid ${icon}"></i><dl><dt>${label}</dt><dd>${esc(value)}</dd></dl></div>`;
  const tags = (list) => list.length ? `<div class="tags">${list.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : '<p class="none">None selected.</p>';

  summary.innerHTML = `
    <div class="card sum-head">
      <div class="avatar">${avatar}</div>
      <div><h2>${esc(p.fullName)}</h2><p>${esc(p.department)} · ${esc(p.year)}</p></div>
      <button type="button" class="btn-soft" id="editBtn"><i class="fa-solid fa-pen-to-square"></i> Edit profile</button>
    </div>
    <section class="card"><h2><i class="fa-solid fa-user"></i> Personal Information</h2>
      <div class="dl">${item('fa-id-card', 'Full Name', p.fullName)}${item('fa-envelope', 'Email Address', p.email)}${item('fa-phone', 'Mobile Number', p.mobile)}${item('fa-cake-candles', 'Date of Birth', dob)}${item('fa-venus-mars', 'Gender', p.gender)}</div>
    </section>
    <section class="card"><h2><i class="fa-solid fa-graduation-cap"></i> Educational Information</h2>
      <div class="dl">${item('fa-school', 'College', p.college)}${item('fa-building-columns', 'University', p.university)}${item('fa-book-open', 'Department', p.department)}${item('fa-calendar-days', 'Year of Study', p.year)}</div>
    </section>
    <section class="card"><h2><i class="fa-solid fa-comments"></i> Communication Skills</h2>${tags(p.comm)}</section>
    <section class="card"><h2><i class="fa-solid fa-laptop-code"></i> Technical Skills</h2>${tags(p.tech)}</section>`;

  $('#editBtn').addEventListener('click', () => { fillForm(p); showForm(); });
  form.hidden = true;
  summary.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showForm() {
  summary.hidden = true;
  form.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* =========================================================
   START UP: restore theme, and show saved profile if any
   ========================================================= */
buildThemeSwitcher();
const saved = readJSON(STORE_KEY);
if (saved && saved.fullName) showSummary(saved);
