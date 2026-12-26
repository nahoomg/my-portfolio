import { useLocation } from 'react-router-dom';
import PageLink from './PageLink';
import { scrollTo } from '../lib/motion';

const LINKS = [
  ['Work', 'work'],
  ['About', 'about'],
  ['Contact', 'contact'],
];

export default function Nav({ dark, onToggle }) {
  const { pathname } = useLocation();
  const home = pathname === '/';

  // On the home page these scroll; elsewhere they go home first.
  const jump = (id) => (e) => {
    if (!home) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, '', id ? `/#${id}` : '/');
    scrollTo(id ? document.getElementById(id) : 0);
  };

  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-gutter py-5 text-[0.9375rem] font-medium max-[379px]:text-[0.8125rem] [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
      <PageLink to="/" onClick={jump('')} className="link whitespace-nowrap py-1 font-bold">
        Nahom<span className="hidden sm:inline"> Getachew</span>
      </PageLink>
      <nav aria-label="Main" className="flex items-center gap-3.5 max-[379px]:gap-2.5 sm:gap-7">
        {LINKS.map(([label, id]) => (
          <PageLink key={id} to={`/#${id}`} onClick={jump(id)} className="link py-1">
            {label}
          </PageLink>
        ))}
        <PageLink to="/play" aria-current={pathname === '/play' ? 'page' : undefined} className="link py-1 aria-[current]:bg-[length:100%_1.5px]">
          Play
        </PageLink>
        <button
          type="button"
          role="switch"
          aria-checked={!dark}
          aria-label="Lights"
          title={dark ? 'Turn the lights on' : 'Turn the lights off'}
          onClick={onToggle}
          className="switch"
        >
          <span />
        </button>
      </nav>
    </header>
  );
}
