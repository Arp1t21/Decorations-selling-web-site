import { useEffect } from 'react';

// Плавное появление блоков при прокрутке.
// Любой элемент с атрибутом data-reveal получает класс is-visible,
// когда впервые попадает в экран. Один наблюдатель на весь сайт:
// MutationObserver подхватывает блоки, которые появились позже (после загрузки товаров).
export function useRevealOnScroll() {
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      const showAll = () =>
        document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
      showAll();
      const mo = new MutationObserver(showAll);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    const watched = new WeakSet();
    const scan = () => {
      document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => {
        if (!watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);
}
