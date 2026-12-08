// thug-riso · petit kit d'exécution (repris du principe de clever-kit.js, sans la charte Clever)
// - scène fixe 1920×1080 (bandes si la fenêtre n'est pas en 16:9)
// - numéro de page sur chaque slide (data-page)
// - impression / export PDF : rien à faire de plus, click-stages déplie les apparitions
function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const slides = root.querySelectorAll(':scope > *');
  slides.forEach((s, i) => s.setAttribute('data-page', String(i + 1).padStart(2, '0')));
  // Scène fixe 1920×1080 : toutes les slides sont composées à cette taille.
  // Une fenêtre qui n'est pas en 16:9 (Arc, écran 16:10) a des bandes au lieu de texte rogné.
  // La scène remplit la fenêtre sans bandes : jamais moins de 1920×1080,
  // on agrandit la hauteur (fenêtre plus haute que 16:9) ou la largeur (plus large).
  // Rien n'est donc rogné ; seul le fond de la slide s'étend.
  const fit = () => {
    const r = innerWidth / innerHeight;
    const w = r < 16 / 9 ? 1920 : Math.round(1080 * r);
    const h = r < 16 / 9 ? Math.round(1920 / r) : 1080;
    root.setAttribute('width', String(w));
    root.setAttribute('height', String(h));
  };
  fit();
  addEventListener('resize', fit);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
