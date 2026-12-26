import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { register } from '../world/director';
import { prefersReducedMotion, scrollTo } from '../lib/motion';

const useShot = (ref, kind, shot, onChange, version) => {
  const latest = useRef(onChange);
  latest.current = onChange;
  useLayoutEffect(
    () => register({ el: ref.current, kind, shot, onChange: (on) => latest.current?.(on) }),
    // A shot is fixed until its `version` changes; pages remount per route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  );
};

// A pinned full-screen moment: the text holds still while the pins change behind
// it, then hands over to the next stage. `still` is a stage with nothing after it. Children marked `data-rise` come in one
// after the other.
export function Stage({ form, view, tone, first = false, overlap = true, still = false, version, className = '', children, ...rest }) {
  const outer = useRef(null);
  const inner = useRef(null);

  const toggle = (on) => {
    const el = inner.current;
    if (!el) return;
    el.style.pointerEvents = on ? 'auto' : 'none';
    const reduced = prefersReducedMotion();
    if (!on) {
      animate(el, { opacity: 0, duration: reduced ? 1 : 240, ease: 'out(2)' });
      return;
    }
    animate(el, { opacity: 1, duration: reduced ? 1 : 200, ease: 'linear' });
    if (reduced) return;
    const parts = el.querySelectorAll('[data-rise]');
    const words = el.querySelectorAll('.word > span');
    if (words.length) {
      animate(words, {
        translateY: ['105%', '0%'],
        duration: 1000,
        delay: stagger(45, { start: 80 }),
        ease: 'out(4)',
      });
    }
    if (parts.length) {
      animate(parts, {
        translateY: ['1.6rem', '0rem'],
        opacity: [0, 1],
        duration: 900,
        delay: stagger(70, { start: 140 }),
        ease: 'out(4)',
      });
    }
  };

  useShot(outer, 'stage', { form, view, tone }, toggle, version);

  // Links in a stage that isn't showing can still be tabbed to; bring it on.
  useEffect(() => {
    const el = inner.current;
    const onFocus = () => {
      if (el.style.pointerEvents === 'none') scrollTo(outer.current, { immediate: true });
    };
    el.addEventListener('focusin', onFocus);
    return () => el.removeEventListener('focusin', onFocus);
  }, []);

  return (
    <section
      ref={outer}
      className={`pointer-events-none relative ${still ? 'h-svh' : 'h-[200svh]'} ${!first && overlap ? '-mt-[100svh]' : ''}`}
      {...rest}
    >
      <div ref={inner} style={{ opacity: 0, pointerEvents: 'none' }} className={`sticky top-0 h-svh px-gutter ${className}`}>
        {children}
      </div>
    </section>
  );
}

// Ordinary scrolling content on a flat field.
export function Panel({ form = 'flat', view, tone, className = '', children, ...rest }) {
  const ref = useRef(null);
  useShot(ref, 'panel', { form, view, tone });
  return (
    <section ref={ref} className={`relative px-gutter ${className}`} {...rest}>
      {children}
    </section>
  );
}

// Text whose words slide up out of a mask when its stage starts.
export const Words = ({ children }) => (
  <>
    <span className="sr-only">{children}</span>
    <span aria-hidden="true">
      {children.split(' ').map((w, i) => (
        <span key={i}>
          <span className="word">
            <span>{w}</span>
          </span>{' '}
        </span>
      ))}
    </span>
  </>
);
