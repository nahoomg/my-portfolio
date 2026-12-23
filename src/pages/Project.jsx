import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Panel, Stage, Words } from '../components/Stage';
import PageLink from '../components/PageLink';
import NotFound from './NotFound';
import { findProject, fitName, formOf, nextProject } from '../data/projects';

const BESIDE = 'flex flex-col justify-end pb-14 md:justify-center md:pb-0';

const Links = ({ project, className = '' }) => {
  const links = [
    ['Visit the site', project.demo],
    ['Read the code', project.github],
    ['Watch the demo', project.video],
  ].filter(([, url]) => url);
  if (!links.length) return null;
  return (
    <div data-rise className={`flex flex-wrap items-center gap-x-7 gap-y-5 ${className}`}>
      {links.map(([label, url], i) => (
        <a key={label} href={url} target="_blank" rel="noopener noreferrer" className={i ? 'link on py-1 font-semibold' : 'btn'}>
          {label}
        </a>
      ))}
    </div>
  );
};

const ProjectPage = ({ project: p }) => {
  const next = nextProject(p.slug);
  const { tone, chapters = [], features = [], tags = [] } = p;

  useEffect(() => {
    document.title = `${p.name} by Nahom Getachew`;
  }, [p]);

  return (
    <>
      <Stage
        first
        form={formOf(p)}
        tone={tone}
        view={{ el: 36, az: 22, w: 0.56, h: 0.6, y: 0.26, phone: { el: 44, w: 0.9, h: 0.42, y: 0.34 } }}
        className="flex flex-col justify-end pb-10 sm:pb-12"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end lg:gap-16">
          <h1 className="display name-hero" style={fitName(p)}>
            <Words>{p.name}</Words>
          </h1>
          <div className="lg:w-[min(25rem,31vw)] lg:shrink-0 lg:pb-3">
            <p data-rise className="max-w-[26em] text-lg leading-snug sm:text-xl">
              {p.summary}
            </p>
            <Links project={p} className="mt-8" />
          </div>
        </div>
      </Stage>

      {chapters.map((c, i) => {
        const right = i % 2 === 0; // the form swaps sides, chapter by chapter
        return (
          <Stage
            key={c.title}
            form={c.form}
            tone={tone}
            view={{ x: right ? 0.42 : -0.42, w: 0.5, h: 0.7, el: 50, az: right ? -16 : 16 }}
            className={`${BESIDE} ${right ? '' : 'md:items-end'}`}
          >
            <div className="max-w-xl md:w-[38vw]">
              <h2 className="display text-[clamp(2.25rem,4.2vw,4.5rem)]">
                <Words>{c.title}</Words>
              </h2>
              <p data-rise className="mt-5 max-w-[24em] text-lg leading-snug sm:text-xl">
                {c.text}
              </p>
            </div>
          </Stage>
        );
      })}

      {p.image && (
        <Stage
          form={{ image: p.image, width: 100 }}
          tone={tone}
          view={{ el: 66, az: -9, w: 0.84, h: 0.84, y: -0.04, lean: 1.6, phone: { el: 70, az: -7, w: 0.94, h: 0.7, y: 0.05 } }}
        >
          <h2 className="sr-only">A look at {p.name}</h2>
          <img src={p.image} alt={`${p.name} interface`} className="sr-only" loading="lazy" />
        </Stage>
      )}

      <Panel tone={tone} className="pb-[30vh] pt-16">
        {p.about && (
          <p className="max-w-[30em] text-2xl font-semibold leading-snug tracking-tight sm:text-3xl sm:leading-snug">{p.about}</p>
        )}
        {features.length > 0 && (
          <>
            <h2 className="quiet mt-24 text-lg">What it does</h2>
            <ul className="mt-6 grid gap-x-16 md:grid-cols-2">
              {features.map((f) => (
                <li key={f} className="border-t border-[var(--line)] py-5 text-lg sm:text-xl">
                  {f}
                </li>
              ))}
            </ul>
          </>
        )}
        {tags.length > 0 && (
          <>
            <h2 className="quiet mt-20 text-lg">Built with</h2>
            <p className="mt-4 max-w-[34em] text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{tags.join(', ')}</p>
          </>
        )}
        <Links project={p} className="mt-14" />
      </Panel>

      {next.slug !== p.slug && (
        <Stage overlap={false} form={formOf(next)} tone={next.tone} view={{ x: 0.44, w: 0.5, h: 0.72, el: 50, az: -16 }} className={BESIDE}>
          <div className="max-w-xl md:max-w-[42vw]">
            <p data-rise className="text-lg">
              Next project
            </p>
            <h2 className="display name-side mt-3" style={fitName(next)}>
              <Words>{next.name}</Words>
            </h2>
            <div data-rise className="mt-9 flex items-center gap-7">
              <PageLink to={`/work/${next.slug}`} className="btn">
                Open project<span className="sr-only">: {next.name}</span>
              </PageLink>
              <PageLink to="/#work" className="link on py-1 font-semibold">
                All work
              </PageLink>
            </div>
          </div>
        </Stage>
      )}
    </>
  );
};

export default function Project() {
  const { slug } = useParams();
  const project = findProject(slug);
  // Keyed, so going from one project to the next builds a fresh set of shots.
  return project ? <ProjectPage key={slug} project={project} /> : <NotFound />;
}
