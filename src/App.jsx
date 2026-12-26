import { useEffect, useLayoutEffect, useState } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Canvas from './world/Canvas';
import { getWorld, setDark, update } from './world/director';
import { scrollTo, startSmoothScroll } from './lib/motion';
import Nav from './components/Nav';
import Home from './pages/Home';
import Project from './pages/Project';
import Play from './pages/Play';
import NotFound from './pages/NotFound';

// The first entry of a tab is always keyed "default", so only trust it on a reload.
const freshVisit = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
const savedScroll = (key) =>
  key === 'default' && freshVisit && !savedScroll.left ? 0 : Number(sessionStorage.getItem(`scroll:${key}`)) || 0;

// New pages start at the top (or at their #anchor); back and forward return to
// where you were.
const useScrollMemory = () => {
  const { key, hash, pathname } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
    const saved = type === 'POP' ? savedScroll(key) : 0;
    if (type === 'PUSH') savedScroll.left = true; // from here on, "default" means coming back
    const target = hash && document.getElementById(hash.slice(1));
    scrollTo(saved || target || 0, { immediate: true });
    update();
    const onScroll = () => {
      update();
      sessionStorage.setItem(`scroll:${key}`, String(Math.round(window.scrollY)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, pathname]);
};

export default function App() {
  const [dark, setDarkState] = useState(() => localStorage.getItem('lights') === 'off');

  useEffect(startSmoothScroll, []);
  useScrollMemory();

  useLayoutEffect(() => {
    setDark(dark);
    // Only on first render; later changes go through toggle, which knows where from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (e) => {
    const next = !dark;
    const r = e.currentTarget.getBoundingClientRect();
    setDarkState(next);
    localStorage.setItem('lights', next ? 'off' : 'on');
    setDark(next, getWorld()?.toField(r.left + r.width / 2, r.top + r.height / 2));
  };

  return (
    <>
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30">
        Skip to content
      </a>
      <Canvas dark={dark} />
      <Nav dark={dark} onToggle={toggle} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/work/:slug" element={<Project />} />
          <Route path="/play" element={<Play />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
