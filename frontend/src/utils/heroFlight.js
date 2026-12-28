// «Перелёт» фото: при нажатии на карточку её снимок плавно увеличивается
// и встаёт на место большого фото на странице изделия.
// Работает во всех браузерах: копия снимка летит поверх страницы, пока та меняется.
let flight = null;

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function cleanup(fade = true) {
  if (!flight) return;
  const { ghost, target } = flight;
  flight = null;
  if (target) target.style.visibility = '';
  if (!fade) {
    ghost.remove();
    return;
  }
  const a = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
  a.onfinish = () => ghost.remove();
}

export function startHeroFlight(img) {
  if (!img || reduce() || typeof img.animate !== 'function') return;
  cleanup(false);
  const r = img.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
  const ghost = img.cloneNode();
  ghost.removeAttribute('loading');
  ghost.removeAttribute('class');
  ghost.alt = '';
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    objectFit: 'cover',
    zIndex: '60',
    pointerEvents: 'none',
    margin: '0',
    willChange: 'transform',
  });
  document.body.appendChild(ghost);
  flight = { ghost, from: r, started: performance.now(), target: null };

  const find = () => {
    if (!flight || flight.ghost !== ghost) return;
    const el = [...document.querySelectorAll('[data-hero-target]')].find((n) => n.offsetParent !== null);
    if (el && el.complete && el.naturalWidth) {
      land(el);
      return;
    }
    if (performance.now() - flight.started > 1800) {
      cleanup();
      return;
    }
    requestAnimationFrame(find);
  };
  requestAnimationFrame(find);
}

function land(target) {
  const { ghost, from } = flight;
  flight.target = target;
  const to = target.getBoundingClientRect();
  target.style.visibility = 'hidden';
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const sx = to.width / from.width;
  const sy = to.height / from.height;
  ghost.style.transformOrigin = '0 0';
  const a = ghost.animate(
    [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }],
    { duration: 640, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
  );
  a.onfinish = () => {
    if (flight && flight.ghost === ghost) {
      target.style.visibility = '';
      flight = null;
      const f = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      f.onfinish = () => ghost.remove();
    }
  };
}
