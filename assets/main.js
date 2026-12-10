// Menu mobile
const body = document.body;
const burger = document.querySelector('.burger');
if (burger) {
  const setMenu = open => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  // Échap ferme le menu et rend le focus au bouton
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
  });
}

// Apparition au défilement
// Le contenu reste visible si ce script ne s'exécute pas : l'état caché n'existe que sous .reveal-ready
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => {
    // déjà à l'écran au chargement : affiché tout de suite, sans animation
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
    else io.observe(el);
  });
  document.documentElement.classList.add('reveal-ready');
}

// Formulaire de contact : ouvre la messagerie avec le message pré-rempli
const form = document.querySelector('#contact-form');
if (form) {
  const status = form.querySelector('.form-status');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = d.get('objet') || 'Demande depuis le site';
    const text = `${d.get('message')}\n\n${d.get('nom')} — ${d.get('email')}`;
    location.href = `mailto:espaceformephysique@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    if (status) status.textContent = "Votre messagerie s'ouvre avec le message pré-rempli. Si rien ne s'ouvre, écrivez-nous à espaceformephysique@gmail.com ou appelez le 04 67 87 17 03.";
  });
}

// Défilement doux vers les ancres internes (hors lien d'évitement)
const calme = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(a => a.addEventListener('click', e => {
  const cible = document.querySelector(a.getAttribute('href'));
  if (!cible || calme.matches) return;
  e.preventDefault();
  cible.scrollIntoView({ behavior: 'smooth' });
  history.pushState(null, '', a.getAttribute('href'));
}));

// Agenda des compétitions : lu via /api/agenda (agenda Google du club)
const agenda = document.querySelector('#agenda');
if (agenda) {
  const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const jour = iso => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
  const quand = (s, e) => {
    const a = jour(s), b = jour(e);
    if (s === e) return `${a.d} ${mois[a.m - 1]} ${a.y}`;
    if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${mois[a.m - 1]} ${a.y}`;
    return `${a.d} ${mois[a.m - 1]} – ${b.d} ${mois[b.m - 1]} ${b.y}`;
  };
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; };
  fetch('/api/agenda').then(r => r.ok ? r.json() : Promise.reject()).then(({ events }) => {
    if (!events || !events.length) return; // garde le message Instagram
    agenda.replaceChildren(...events.map(ev => {
      const li = el('li');
      const t = el('time', 'r-date', quand(ev.start, ev.end)); t.dateTime = ev.start;
      const main = el('span', 'r-main', ev.title);
      if (ev.description) main.append(el('span', 'r-desc', ev.description));
      li.append(t, main, el('span', 'r-side', ev.location));
      return li;
    }));
  }).catch(() => {});
}
