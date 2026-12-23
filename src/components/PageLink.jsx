import { Link, useNavigate } from 'react-router-dom';
import { animate } from 'animejs';
import { getWorld } from '../world/director';
import { prefersReducedMotion } from '../lib/motion';

// A route link that lets the text leave and the camera start moving before the
// next page takes over the same field.
export default function PageLink({ to, onClick, ...props }) {
  const navigate = useNavigate();

  const go = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (prefersReducedMotion()) return;
    e.preventDefault();
    const main = document.getElementById('main');
    getWorld()?.dive();
    animate(main, {
      opacity: 0,
      duration: 260,
      ease: 'out(2)',
      onComplete: () => {
        navigate(to);
        main.style.opacity = '';
      },
    });
  };

  return <Link to={to} onClick={go} {...props} />;
}
