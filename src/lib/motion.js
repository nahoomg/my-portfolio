import Lenis from 'lenis';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

export const startSmoothScroll = () => {
  if (prefersReducedMotion()) return () => {};
  lenis = new Lenis({ autoRaf: true, lerp: 0.12 });
  return () => {
    lenis.destroy();
    lenis = null;
  };
};

export const scrollTo = (target, { immediate = false } = {}) => {
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  if (lenis) lenis.scrollTo(y, { immediate, force: true, duration: 1.3 });
  else window.scrollTo(0, y);
};
