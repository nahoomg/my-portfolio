import { useEffect, useState } from 'react';
import AddisClock from '../components/AddisClock';
import { Panel, Stage, Words } from '../components/Stage';
import PageLink from '../components/PageLink';
import ContactForm from '../components/ContactForm';
import { getWorld } from '../world/director';
import { image, text } from '../world/forms';
import { fitName, formOf, projects } from '../data/projects';
import { EMAIL, PHOTO } from '../config/profile';
import { socialLinksData } from '../config/socialLinks';

const NAME = text('NAHOM', { width: 116, height: 34 });
const PORTRAIT = image(PHOTO, { width: 58, relief: 8, gray: true });

const SKILLS = [
  ['Languages and frameworks', 'Python, JavaScript, TypeScript, React, Next.js, Node.js, Flutter, Dart, Tailwind CSS'],
  ['Data and backend', 'MongoDB, MySQL, PostgreSQL, Telegram Bot API'],
  ['Tools and practice', 'Git, AI and ML concepts, AI automation, mobile development, UI/UX design'],
];

// Whatever is typed here is raised out of the field in place of the name.
const WriteOnTheField = () => {
  const [value, setValue] = useState('');
  return (
    <div data-rise className="w-full max-w-[15rem] shrink-0">
      <label htmlFor="write" className="text-[0.9375rem] font-medium">
        Write something in 3D
      </label>
      <input
        id="write"
        className="field"
        value={value}
        maxLength={9}
        autoComplete="off"
        spellCheck="false"
        placeholder="Your name"
        onChange={(e) => {
          setValue(e.target.value);
          getWorld()?.write(e.target.value.trim().toUpperCase());
        }}
      />
    </div>
  );
};

const CopyEmail = () => {
  const [note, setNote] = useState('Copy');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setNote('Copied');
    } catch {
      setNote('Copy failed');
    }
    setTimeout(() => setNote('Copy'), 2000);
  };
  return (
    <button type="button" onClick={copy} className="link quiet py-1" aria-live="polite">
      {note}
      <span className="sr-only"> email address</span>
    </button>
  );
};

const SIDE = { x: 0.44, w: 0.5, h: 0.72 };
const BESIDE = 'flex flex-col justify-end pb-14 md:justify-center md:pb-0';

export default function Home() {
  useEffect(() => {
    document.title = 'Nahom Getachew';
  }, []);

  return (
    <>
      <Stage
        first
        form={NAME}
        view={{ el: 50, az: -11, w: 0.9, h: 0.66, y: 0.16, swell: 0.7, phone: { el: 58, az: -16, w: 0.88, h: 0.5, y: 0.26 } }}
        className="flex flex-col justify-end pb-10 sm:pb-12"
      >
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <h1 data-rise className="max-w-[21em] text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            Nahom Getachew builds AI automation tools, full-stack apps and Telegram bots.
          </h1>
          <WriteOnTheField />
        </div>
      </Stage>

      <div id="work">
        {projects.map((p, i) => (
          <Stage key={p.slug} form={formOf(p)} tone={p.tone} view={{ ...SIDE, el: 50, az: i % 2 ? 16 : -16 }} className={BESIDE}>
            <div className="max-w-xl md:max-w-[42vw]">
              <h2 className="display name-side" style={fitName(p)}>
                <Words>{p.name}</Words>
              </h2>
              <p data-rise className="mt-5 max-w-[26em] text-lg leading-snug sm:text-xl">
                {p.summary}
              </p>
              <div data-rise className="mt-9 flex items-center gap-6">
                <PageLink to={`/work/${p.slug}`} className="btn">
                  Open project<span className="sr-only">: {p.name}</span>
                </PageLink>
                <span className="quiet">{[p.year, p.status?.toLowerCase()].filter(Boolean).join(', ')}</span>
              </div>
            </div>
          </Stage>
        ))}
      </div>

      <div id="about">
        <Stage form={PORTRAIT} view={{ ...SIDE, el: 58, az: -18, w: 0.44, h: 0.8 }} className={BESIDE}>
          <h2 className="sr-only">About</h2>
          <p className="max-w-xl text-2xl font-semibold leading-[1.2] tracking-tight sm:text-3xl md:max-w-[44vw] lg:text-[2.6rem]">
            <Words>
              I’m a third-year Information Science student working where artificial intelligence meets practical software.
            </Words>
          </p>
        </Stage>

        <Panel className="pb-[30vh] pt-16">
          <div className="grid gap-x-16 gap-y-6 text-lg leading-relaxed md:grid-cols-2 lg:text-xl lg:leading-relaxed">
            <p>
              It began with curiosity about how technology shapes the way we access, process and share information.
              That grew into building AI-driven automation tools, because the most useful technology solves real
              problems and makes complex tasks accessible to everyone.
            </p>
            <p>
              Through projects, hackathons and constant learning I’ve gone from understanding the theory to building
              applications that real people use. Each one teaches me something new about solving problems and
              designing systems well.
            </p>
          </div>
          <dl className="rows mt-24">
            {SKILLS.map(([label, items]) => (
              <div key={label} className="grid gap-2 py-7 md:grid-cols-[1fr_2fr] md:gap-16">
                <dt className="quiet text-lg">{label}</dt>
                <dd className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{items}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Stage overlap={false} form="timeline" tone="contrast" view={{ ...SIDE, el: 46, az: -20 }} className={BESIDE}>
          <div className="max-w-xl md:max-w-[38vw]">
            <h2 className="display text-[clamp(2.25rem,4.4vw,4.75rem)]">
              <Words>I edit video, too</Words>
            </h2>
            <p data-rise className="mt-5 max-w-[30em] text-lg leading-snug sm:text-xl">
              Cutting, colour grading and audio mixing. Debugging code and perfecting a transition take the same
              patience and attention to detail.
            </p>
          </div>
        </Stage>
      </div>

      <Stage form="clock" view={{ el: 46, az: -13, w: 0.8, h: 0.6, y: 0.2, phone: { el: 56, az: -14, w: 0.9, h: 0.45, y: 0.26 } }} className="flex flex-col justify-end pb-14">
        <AddisClock />
      </Stage>

      <div id="contact">
        <Stage
          form="selam"
          tone="accent"
          view={{ el: 44, az: 13, w: 0.78, h: 0.66, y: 0.18, swell: 0.7, phone: { el: 56, az: 14, w: 0.9, h: 0.45, y: 0.26 } }}
          className="flex flex-col justify-end pb-14"
        >
          <h2 className="display text-[clamp(2.25rem,5vw,5.5rem)]">
            <Words>Selam. Let’s build something.</Words>
          </h2>
        </Stage>

        <Panel tone="accent" className="pb-10 pt-16">
          <div className="grid gap-16 lg:grid-cols-[2fr_3fr]">
            <div>
              <p className="max-w-[24em] text-xl leading-snug">
                Write to me about collaborations, academic projects or a creative idea.
              </p>
              <div className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <a href={`mailto:${EMAIL}`} className="link break-all text-xl font-semibold tracking-tight">
                  {EMAIL}
                </a>
                <CopyEmail />
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-lg font-medium">
                {socialLinksData
                  .filter((s) => s.name !== 'Email')
                  .map((s) => (
                    <li key={s.name}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="link inline-block py-1">
                        {s.name}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
            <ContactForm />
          </div>
          <p className="mt-24">Nahom Getachew, Addis Ababa, Ethiopia</p>
        </Panel>
      </div>
    </>
  );
}
