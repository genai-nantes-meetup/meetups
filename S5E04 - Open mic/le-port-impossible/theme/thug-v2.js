// thug-v2 · petit complément à thug-kit.js pour le deck test v2
// click-stages révèle un élément en posant un style inline (opacity 1/0) : on observe ce style
// et on pose .is-in, pour que le CSS joue les gestes à l'arrivée (tampon plaqué, vitre qui casse).
function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const sync = (el) => {
    const on = el.style.opacity === '1' || (el.style.opacity === '' && getComputedStyle(el).opacity !== '0');
    el.classList.toggle('is-in', on);
  };
  const els = root.querySelectorAll('[data-click], [data-click-children] > *');
  const mo = new MutationObserver((recs) => recs.forEach((r) => sync(r.target)));
  els.forEach((el) => { mo.observe(el, { attributes: true, attributeFilter: ['style'] }); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
