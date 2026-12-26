import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Stage } from '../components/Stage';
import { update } from '../world/director';
import createMusic from '../play/music';
import createSnake from '../play/snake';
import createMirror from '../play/mirror';

const VIEW = { el: 58, az: -8, w: 0.82, h: 0.6, y: 0.19, lean: 0.6, phone: { el: 66, az: -4, w: 0.94, h: 0.56, y: 0.2 } };

// Each toy makes its own form for the pins and takes pointer and key input.
const useToy = (create, initial) => {
  const [state, setState] = useState(initial);
  const [toy] = useState(() => {
    const tall = window.innerWidth / window.innerHeight < 0.85;
    return create({ tall, onChange: (next) => setState((s) => ({ ...s, ...next })) });
  });

  useEffect(() => {
    const onUi = (e) => e.target.closest?.('a, button, input');
    const down = (e) => !onUi(e) && toy.down?.(e);
    const move = (e) => toy.move?.(e);
    const up = () => toy.up?.();
    const key = (e) => toy.key?.(e);
    const hide = () => document.hidden && toy.hide();
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', hide);
      toy.hide();
    };
  }, [toy]);

  return [toy, state];
};

const Panel = ({ title, children, actions }) => (
  <>
    <div data-rise className="max-w-[30em]">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      <p className="mt-2 text-lg leading-snug">{children}</p>
    </div>
    <div data-rise className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-1.5">{actions}</div>
  </>
);

const Music = ({ picker }) => {
  const [toy, { playing }] = useToy(createMusic, { playing: false });
  return (
    <Toy form={toy.form} picker={picker}>
      <Panel
        title="Raise a block, hear a note"
        actions={
          <>
            <button type="button" className="btn" onClick={toy.toggle}>{playing ? 'Stop' : 'Play'}</button>
            <button type="button" className="link on py-1 font-semibold" onClick={toy.shuffle}>New tune</button>
            <button type="button" className="link on py-1 font-semibold" onClick={toy.clear}>Clear</button>
          </>
        }
      >
        Tap or drag across the board. Every note belongs to tizita, an Ethiopian scale.
      </Panel>
    </Toy>
  );
};

const Snake = ({ picker }) => {
  const [toy, { state, score, best }] = useToy(createSnake, { state: 'ready', score: 0, best: 0 });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const label = { ready: 'Start', over: 'Play again', paused: 'Resume' }[state];
  return (
    <Toy form={toy.form} picker={picker}>
      <Panel
        title={state === 'over' ? `You ate ${score}` : 'Snake, on pins'}
        actions={
          <>
            {label && <button type="button" className="btn" onClick={toy.start}>{label}</button>}
            <p className="text-lg font-semibold tabular-nums" role="status">
              {state === 'ready' ? '' : `Score ${score}${best ? `, best ${best}` : ''}`}
            </p>
          </>
        }
      >
        {touch ? 'Swipe to turn.' : 'Arrow keys or WASD to turn.'} The edges wrap round.
      </Panel>
    </Toy>
  );
};

const Mirror = ({ picker }) => {
  const [toy, { on, error }] = useToy(createMirror, { on: false, error: '' });
  return (
    <Toy form={on ? toy.form : 'smile'} tone="ink" picker={picker}>
      <Panel
        title="See yourself in pins"
        actions={
          <>
            <button type="button" className="btn" onClick={on ? toy.stop : toy.start}>{on ? 'Turn camera off' : 'Turn camera on'}</button>
            {error && <p role="alert" className="max-w-[26em]">{error}</p>}
          </>
        }
      >
        Your camera picture is used only on this page. Nothing is recorded or sent.
      </Panel>
    </Toy>
  );
};

const Toy = ({ form, tone, picker, children }) => {
  // The page has only this one shot, so announce it whenever it is swapped.
  useLayoutEffect(update, [form]);
  return (
    <Stage first still version={form} form={form} tone={tone} view={VIEW} className="flex touch-none select-none flex-col justify-end pb-8 sm:pb-10">
      {picker}
      <div className="mt-6 flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-16">{children}</div>
    </Stage>
  );
};

const TOYS = [
  ['Music', Music],
  ['Snake', Snake],
  ['Mirror', Mirror],
];

export default function Play() {
  const [pick, setPick] = useState(0);
  const moved = useRef(false);
  const current = useRef(null);
  const Current = TOYS[pick][1];

  useEffect(() => {
    document.title = 'Play with Nahom Getachew’s pins';
  }, []);

  // Changing toy redraws the picker; keep keyboard focus on it.
  useEffect(() => {
    if (moved.current) current.current?.focus({ preventScroll: true });
  }, [pick]);

  const picker = (
    <div role="group" aria-label="Choose a toy" className="flex gap-6 text-lg font-semibold">
      {TOYS.map(([name], i) => (
        <button
          key={name}
          ref={i === pick ? current : undefined}
          type="button"
          aria-pressed={i === pick}
          className={`link py-1 ${i === pick ? 'on' : ''}`}
          onClick={() => {
            moved.current = true;
            setPick(i);
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <h1 className="sr-only">Play with the pins</h1>
      <Current key={pick} picker={picker} />
    </>
  );
}
