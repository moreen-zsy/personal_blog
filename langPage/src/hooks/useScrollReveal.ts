import { useEffect } from 'react';

/**
 * Progressive-enhancement scroll reveal.
 *
 * When native scroll-driven animations are supported, CSS handles the effect.
 * Otherwise an IntersectionObserver adds reveal classes, but only to entries
 * that start below the fold (avoiding an initial flash).
 * Decorative-only: content is always visible when motion is reduced.
 */
export function useScrollReveal() {
  useEffect(() => {
    if (
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)')
    ) {
      return;
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('.entry'),
    );
    if (targets.length === 0) return;

    const viewportHeight = window.innerHeight;

    const animated = targets.filter((el) => {
      if (el.getBoundingClientRect().top > viewportHeight * 0.85) {
        el.classList.add('reveal-pending');
        return true;
      }
      return false;
    });

    if (animated.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );

    animated.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}
