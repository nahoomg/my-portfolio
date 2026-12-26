import { useEffect, useRef, useState } from 'react';
import { setWorld } from './director';

const isPortrait = () => window.innerWidth / window.innerHeight < 0.85;

// Mounts the 3D field behind the page. three.js loads after the text is on
// screen, and if WebGL is missing the page simply stays flat.
export default function Canvas({ dark }) {
  const ref = useRef(null);
  const [portrait, setPortrait] = useState(isPortrait);
  const [ready, setReady] = useState(false);
  const initialDark = useRef(dark);
  initialDark.current = dark;

  useEffect(() => {
    let world;
    let gone = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onResize = () => {
      world?.resize();
      setPortrait(isPortrait()); // turning a phone gets a differently shaped field
    };

    (async () => {
      try {
        const [{ default: World }] = await Promise.all([
          import('./World'),
          document.fonts.load("900 expanded 100px 'Archivo Variable'").catch(() => {}),
        ]);
        if (gone) return;
        world = new World(ref.current, { reduced, dark: initialDark.current });
        if (import.meta.env.DEV) window.world = world;
        setWorld(world);
        setReady(true);
      } catch (error) {
        console.warn('3D background unavailable:', error);
      }
    })();

    window.addEventListener('resize', onResize);
    return () => {
      gone = true;
      window.removeEventListener('resize', onResize);
      setWorld(null);
      world?.dispose();
    };
  }, [portrait]);

  return (
    <canvas
      key={portrait ? 'tall' : 'wide'}
      ref={ref}
      aria-hidden="true"
      className={`fixed inset-x-0 top-0 -z-10 h-[100lvh] w-full transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
