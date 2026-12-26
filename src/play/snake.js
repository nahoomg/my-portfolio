import { getWorld } from '../world/director';

const UNIT = 4; // pins per square
const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};

const readBest = () => {
  try {
    return Number(localStorage.getItem('snake-best')) || 0;
  } catch {
    return 0;
  }
};

// Snake, with edges that wrap round and pins for a board.
export default function createSnake({ tall, onChange }) {
  const cols = tall ? 16 : 27;
  const rows = tall ? 19 : 15;
  let best = readBest();
  let snake;
  let dir;
  let turns; // queued turns, so two quick presses both count
  let food;
  let state = 'ready'; // ready | playing | over
  let timer = 0;
  let touch = null;

  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const tell = () => onChange({ state, score: snake.length - 4, best });

  const drop = () => {
    const free = [];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) if (!snake.some((s) => same(s, [x, y]))) free.push([x, y]);
    food = free[Math.floor(Math.random() * free.length)];
  };

  const reset = () => {
    const y = Math.floor(rows / 2);
    snake = [0, 1, 2, 3].map((i) => [Math.floor(cols / 2) - i, y]);
    dir = [1, 0];
    turns = [];
    drop();
  };

  const tick = () => {
    dir = turns.shift() ?? dir;
    const head = [(snake[0][0] + dir[0] + cols) % cols, (snake[0][1] + dir[1] + rows) % rows];
    const eats = same(head, food);
    // The tail square is about to empty, so moving into it is fair.
    if (snake.slice(0, eats ? undefined : -1).some((s) => same(s, head))) {
      state = 'over';
      const score = snake.length - 4;
      if (score > best) {
        best = score;
        try {
          localStorage.setItem('snake-best', String(best));
        } catch { /* private mode: the best score just isn't kept */ }
      }
      splashAt(head, 90);
      tell();
      return;
    }
    snake.unshift(head);
    if (eats) {
      splashAt(head, 30);
      if (snake.length === cols * rows) state = 'over';
      else drop();
      tell();
    } else snake.pop();
    if (state === 'playing') timer = setTimeout(tick, Math.max(65, 145 - snake.length * 2.2));
  };

  const splashAt = ([x, y], amount) =>
    getWorld()?.splash((x + 0.5 - cols / 2) * UNIT, (y + 0.5 - rows / 2) * UNIT, amount, 3.4);

  const turn = (d) => {
    if (state !== 'playing') return;
    const last = turns.at(-1) ?? dir;
    if (last[0] === -d[0] && last[1] === -d[1]) return;
    if (!same(last, d) && turns.length < 3) turns.push(d);
  };

  const start = () => {
    clearTimeout(timer);
    reset();
    state = 'playing';
    tell();
    timer = setTimeout(tick, 350);
  };

  const pause = () => {
    if (state !== 'playing') return;
    clearTimeout(timer);
    state = 'paused';
    tell();
  };

  const resume = () => {
    state = 'playing';
    tell();
    timer = setTimeout(tick, 200);
  };

  reset();

  return {
    form: {
      box: [cols * UNIT + 4, rows * UNIT + 4],
      fps: 30,
      live: true,
      paint(c, ink, t) {
        const x0 = (-cols * UNIT) / 2;
        const y0 = (-rows * UNIT) / 2;
        // a low rim marks the board
        c.strokeStyle = ink(1.4, 1);
        c.lineWidth = 1;
        c.strokeRect(x0 - 1.5, y0 - 1.5, cols * UNIT + 3, rows * UNIT + 3);
        snake.forEach(([x, y], i) => {
          c.fillStyle = ink(i ? 5 - (i / snake.length) * 2 : 9, 1);
          c.fillRect(x0 + x * UNIT, y0 + y * UNIT, UNIT, UNIT);
        });
        if (food) {
          c.fillStyle = ink(6 + Math.sin(t * 5) * 2.5, 2);
          c.fillRect(x0 + food[0] * UNIT, y0 + food[1] * UNIT, UNIT, UNIT);
        }
      },
    },
    start: () => (state === 'paused' ? resume() : start()),
    key(e) {
      const d = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (!d || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (state === 'ready') start();
      else if (state === 'paused') resume();
      turn(d);
    },
    down(e) {
      touch = [e.clientX, e.clientY];
    },
    move(e) {
      if (!touch) return;
      const dx = e.clientX - touch[0];
      const dy = e.clientY - touch[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      touch = [e.clientX, e.clientY]; // one long drag can make several turns
      if (state === 'ready') start();
      turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
    },
    up() {
      touch = null;
    },
    hide: pause,
  };
}
