import { useEffect } from 'react';

// Плавное появление при прокрутке — один наблюдатель на весь сайт.
//  • [data-reveal]        — блок мягко проявляется (заголовки по строкам — data-reveal="lines");
//  • [data-reveal-card]   — фото карточки открывается снизу вверх, как шторка; карточки одного
//                           ряда идут друг за другом с небольшой задержкой;
//  • [data-parallax]      — фото внутри рамки чуть медленнее прокрутки (глубина).
// MutationObserver подхватывает блоки, которые появились позже (после загрузки товаров).
const SELECTOR = '[data-reveal]:not(.is-visible), [data-reveal-card]:not(.is-visible)';

export function useRevealOnScroll() {
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      const showAll = () => document.querySelectorAll(SELECTOR).forEach((el) => el.classList.add('is-visible'));
      showAll();
      const mo = new MutationObserver(showAll);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    // Пока скрипт не запущен, всё видно; прячем до появления только когда наблюдатель готов
    document.documentElement.classList.add('reveal-ready');

    const io = new IntersectionObserver(
      (entries) => {
        const cards = [];
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          if (entry.target.hasAttribute('data-reveal-card')) cards.push(entry.target);
          else entry.target.classList.add('is-visible');
        });
        // карточки, появившиеся вместе, раскрываются слева направо и сверху вниз
        cards
          .sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            return Math.round(ra.top - rb.top) || ra.left - rb.left;
          })
          .forEach((el, i) => {
            el.style.setProperty('--card-delay', `${Math.min(i, 6) * 90}ms`);
            el.classList.add('is-visible');
            // после раскрытия возвращаем карточке её обычное поведение (приближение при наведении)
            setTimeout(() => el.classList.add('revealed'), 1700 + Math.min(i, 6) * 90);
          });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    const watched = new WeakSet();
    const parallax = new Set();
    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (!watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      });
      parallax.clear();
      document.querySelectorAll('[data-parallax]').forEach((el) => parallax.add(el));
      schedule();
    };

    // Параллакс: смещение до ±6% высоты рамки, только для видимых фото
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      parallax.forEach((el) => {
        const box = el.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) return;
        const progress = (box.top + box.height / 2 - vh / 2) / (vh / 2 + box.height / 2);
        el.style.setProperty('--py', `${(-progress * box.height * 0.06).toFixed(1)}px`);
      });
    };
    const schedule = () => {
      if (!frame && parallax.size) frame = requestAnimationFrame(update);
    };

    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      mo.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
      document.documentElement.classList.remove('reveal-ready');
    };
  }, []);
}
