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
const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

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
