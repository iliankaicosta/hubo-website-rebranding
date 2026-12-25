// The tape measure of step 2 in the style of the iPhone timer (feedback 22 dec, evening): few marks and numbers,
// a roll that runs on, and hold it still to set the size per centimeter.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { createTape, marksInView, HOLD_MS, COARSE_PX, FINE_PX } from '../src/js/size-tape.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const css = read('css/styles.css');

// A window whose clock only moves when the test says so.
function clock(w) {
  let now = 0;
  let id = 0;
  const frames = new Map();
  const timers = new Map();
  w.requestAnimationFrame = (fn) => { frames.set(++id, fn); return id; };
  w.cancelAnimationFrame = (n) => frames.delete(n);
  w.setTimeout = (fn, ms = 0) => { timers.set(++id, { fn, at: now + ms }); return id; };
  w.clearTimeout = (n) => timers.delete(n);
  w.performance.now = () => now;
  return {
    now: () => now,
    run(ms) {
      for (const end = now + ms; now < end;) {
        now += 16;
        for (const [n, t] of [...timers]) if (t.at <= now) { timers.delete(n); t.fn(); }
        for (const [n, fn] of [...frames]) { frames.delete(n); fn(now); }
      }
    },
  };
}

function finger(w, target, time) {
  const fire = (type, x, y = 0) => {
    const e = new w.Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(e, { clientX: { value: x }, clientY: { value: y }, pointerId: { value: 1 }, button: { value: 0 }, isPrimary: { value: true }, timeStamp: { value: time.now() } });
    target.dispatchEvent(e);
  };
  return { down: (x) => fire('pointerdown', x), move: (x) => fire('pointermove', x), up: (x) => fire('pointerup', x), cancel: (x) => fire('pointercancel', x) };
}

function tape(value = 400) {
  const w = new JSDOM('<main></main>', { pretendToBeVisual: true }).window;
  const time = clock(w);
  const picked = [];
  const t = createTape(w.document, { min: 50, max: 800, onPick: (cm) => picked.push(cm) });
  w.document.querySelector('main').append(t.element);
  t.show(value);
  return { w, t, picked, time, hand: finger(w, t.element, time) };
}
// Pull slowly and rest before letting go, so nothing rolls on.
const pull = ({ hand, time }, by) => {
  hand.down(200);
  time.run(32);
  hand.move(200 + by / 2);
  time.run(32);
  hand.move(200 + by);
  time.run(160);
  hand.up(200 + by);
  time.run(1500);
};

describe('pulling the tape', () => {
  it('goes per 10 cm: to the left is more, to the right is less', () => {
    const a = tape(400);
    pull(a, -30 * COARSE_PX);
    expect(a.picked.at(-1)).toBe(430);
    const b = tape(400);
    pull(b, 50 * COARSE_PX);
    expect(b.picked.at(-1)).toBe(350);
    expect(b.picked.every((cm) => cm % 10 === 0)).toBe(true);
  });
  it('a quick flick rolls on in the same direction and ends on a mark', () => {
    const s = tape(300);
    s.hand.down(300);
    for (const x of [280, 260, 240]) { s.time.run(16); s.hand.move(x); }
    const atRelease = s.picked.at(-1);
    s.hand.up(240);
    s.time.run(4000);
    expect(s.picked.at(-1)).toBeGreaterThan(atRelease + 20);
    expect(s.picked.at(-1) % 10).toBe(0);
  });
  it('a new touch stops the roll at once', () => {
    const s = tape(200);
    s.hand.down(300);
    for (const x of [270, 240, 210]) { s.time.run(16); s.hand.move(x); }
    s.hand.up(210);
    s.time.run(48);
    s.hand.down(200);
    const count = s.picked.length;
    s.time.run(200);
    expect(s.picked).toHaveLength(count);
  });
  it('stays inside its limits', () => {
    const s = tape(780);
    pull(s, -400);
    expect(Math.max(...s.picked)).toBe(800);
    const t = tape(70);
    pull(t, 400);
    expect(Math.min(...t.picked)).toBe(50);
  });
  it('touching it without pulling keeps an exact size, and so does scrolling the page over it', () => {
    const s = tape(403);
    s.hand.down(200);
    s.time.run(48);
    s.hand.up(200);
    s.time.run(1000);
    s.hand.down(200);
    s.hand.cancel(200);
    s.time.run(1000);
    expect(s.picked).toEqual([]);
  });
});

describe('holding it still', () => {
  it('opens the tape: from then on it goes per centimeter', () => {
    const s = tape(400);
    s.hand.down(200);
    expect(s.t.element.hasAttribute('data-fine')).toBe(false);
    s.time.run(HOLD_MS + 400);
    expect(s.t.element.hasAttribute('data-fine')).toBe(true);
    s.hand.move(200 - 3 * FINE_PX);
    s.time.run(160);
    s.hand.up(200 - 3 * FINE_PX);
    s.time.run(3000);
    expect(s.picked.at(-1)).toBe(403);
    expect(s.t.element.hasAttribute('data-fine')).toBe(false);
  });
  it('works in the middle of a pull too: pull close, hold, set exactly', () => {
    const s = tape(400);
    s.hand.down(200);
    s.hand.move(200 - 20 * COARSE_PX);
    s.time.run(HOLD_MS + 400);
    const x = 200 - 20 * COARSE_PX;
    s.hand.move(x + 2 * FINE_PX);
    s.time.run(160);
    s.hand.up(x + 2 * FINE_PX);
    s.time.run(3000);
    expect(s.picked.at(-1)).toBe(418);
  });
  it('stays open for a moment, so you can pull again per centimeter', () => {
    const s = tape(400);
    s.hand.down(200);
    s.time.run(HOLD_MS + 400);
    s.hand.up(200);
    s.time.run(300);
    s.hand.down(200);
    s.hand.move(200 - FINE_PX);
    s.time.run(160);
    s.hand.up(200 - FINE_PX);
    s.time.run(3000);
    expect(s.picked.at(-1)).toBe(401);
  });
  it('says what holding does', () => {
    const { t } = tape();
    expect(t.element.querySelector('.tape-hint').textContent).toBe('Houd vast: preciezer');
  });
});

describe('found in the review of 22 dec', () => {
  const flick = (s, xs) => {
    s.hand.down(300);
    for (const x of xs) { s.time.run(16); s.hand.move(x); }
    s.hand.up(xs.at(-1));
  };
  it('a tap on another button (Volgende) while it rolls sets the final size at once, and nothing changes after it', () => {
    const s = tape(300);
    flick(s, [280, 260, 240]);
    s.time.run(32);
    s.w.document.body.dispatchEvent(new s.w.Event('pointerdown', { bubbles: true }));
    const end = s.picked.at(-1);
    expect(end).toBeGreaterThan(400);
    const count = s.picked.length;
    s.time.run(3000);
    expect(s.picked).toHaveLength(count);
  });
  it('picks nothing any more once it is off the page', () => {
    const s = tape(300);
    flick(s, [280, 260, 240]);
    s.t.element.remove();
    const count = s.picked.length;
    s.time.run(3000);
    expect(s.picked).toHaveLength(count);
  });
  it('scrolling the page over it puts the size back, also when the finger went a little sideways', () => {
    const s = tape(250);
    s.hand.down(200);
    s.time.run(16);
    s.hand.move(192);
    s.time.run(16);
    s.hand.move(186);
    s.hand.cancel(186);
    s.time.run(3000);
    expect(s.picked.at(-1)).toBe(250);
    expect(s.t.value()).toBe(250);
  });
  it('a flick per centimeter ends on a centimeter, however long it rolls', () => {
    const s = tape(250);
    s.hand.down(300);
    s.time.run(HOLD_MS + 400);
    for (const x of [288, 276, 264, 250]) { s.time.run(16); s.hand.move(x); }
    s.hand.up(250);
    s.time.run(5000);
    // Every pick is one centimeter further: no jump to a mark of 10 cm at the end.
    expect(s.picked.length).toBeGreaterThan(10);
    expect(s.picked.slice(-3).every((cm, i, all) => i === 0 || cm - all[i - 1] === 1)).toBe(true);
    expect(s.picked.at(-1) % 10).not.toBe(0);
    expect(s.t.element.hasAttribute('data-fine')).toBe(false);
  });
});

describe('a size from elsewhere', () => {
  it('rolls the tape there and picks nothing', () => {
    const s = tape(400);
    s.t.show(255);
    s.time.run(3000);
    expect(s.picked).toEqual([]);
    expect(s.t.value()).toBe(255);
  });
});

describe('what you see', () => {
  const labels = (marks) => marks.filter((m) => m.label && m.labelStrength > 0.5).map((m) => m.label);
  it('per 10 cm there is a mark, and a number only every half meter', () => {
    const marks = marksInView({ pos: 400, scale: COARSE_PX, width: 300, min: 50, max: 800 }).filter((m) => m.strength > 0);
    expect(marks.every((m) => m.cm % 10 === 0)).toBe(true);
    expect(marks.length).toBeLessThan(35);
    expect(labels(marks)).toEqual(['2,5', '3', '3,5', '4', '4,5', '5', '5,5']);
  });
  it('opened up there is a mark per centimeter, and a number every 5 cm', () => {
    const marks = marksInView({ pos: 400, scale: FINE_PX, width: 300, min: 50, max: 800 });
    expect(marks.length).toBeLessThan(35);
    expect(labels(marks)).toEqual(['3,85', '3,9', '3,95', '4', '4,05', '4,1', '4,15']);
  });
  it('has no marks outside the limits', () => {
    const marks = marksInView({ pos: 50, scale: COARSE_PX, width: 300, min: 50, max: 800 });
    expect(marks[0].cm).toBe(50);
  });
  it('is hidden for screen readers: they and the keyboard use the slider', () => {
    const { t } = tape();
    expect(t.element.getAttribute('aria-hidden')).toBe('true');
    expect(t.element.querySelector('[tabindex]')).toBeNull();
  });
});

describe('the tape in step 2', () => {
  const data = JSON.parse(read('data/mockdata.json'));
  async function step2() {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=laminaat-leggen', pretendToBeVisual: true }).window;
    const time = clock(w);
    const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    initPlanner({ document: w.document, data, search: '?project=laminaat-leggen' });
    [...w.document.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Volgende').click();
    return { w, time };
  }
  it('pulling the tape fills in the field and the slider', async () => {
    const { w, time } = await step2();
    const tapes = w.document.querySelectorAll('.size-control .size-tape');
    expect(tapes).toHaveLength(2);
    pull({ hand: finger(w, tapes[0], time), time }, -100 * COARSE_PX);
    expect(w.document.querySelector('#breedte').value).toBe('5,00');
    expect(w.document.querySelector('#breedte-schuif').value).toBe('500');
  });
  it('an exact size stays exact in the field', async () => {
    const { w, time } = await step2();
    const hand = finger(w, w.document.querySelector('.size-tape'), time);
    hand.down(200);
    time.run(HOLD_MS + 400);
    hand.move(200 - 3 * FINE_PX);
    time.run(160);
    hand.up(200 - 3 * FINE_PX);
    time.run(3000);
    expect(w.document.querySelector('#breedte').value).toBe('4,03');
  });
  it('typing 12,5 (longer than the tape) keeps what you typed', async () => {
    const { w, time } = await step2();
    const field = w.document.querySelector('#breedte');
    field.value = '12,5';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    time.run(3000);
    expect(field.value).toBe('12,5');
  });
});

describe('styles', () => {
  const body = (selector) => css.split(`\n${selector} {`)[1]?.split('}')[0] ?? '';
  it('a finger pulls the tape sideways and still scrolls the page up and down', () => {
    expect(body('.size-tape')).toMatch(/touch-action: pan-y/);
    expect(body('.size-tape')).toMatch(/-webkit-touch-callout: none/);
  });
  it('is a HUBO blue card with the colours of the brand', () => {
    expect(body('.size-row')).toMatch(/background: var\(--color-blue\)/);
    expect(body('.size-row')).toMatch(/color: var\(--color-white\)/);
  });
  it('has the red of HUBO on the pointer and on the mark above it', () => {
    expect(body('.tape-pointer')).toMatch(/background: var\(--color-accent\)/);
    expect(body('.tape-now')).toMatch(/background: var\(--color-accent\)/);
  });
  it('has the same air around the words and the size on every side', () => {
    expect(body('.size-row')).toMatch(/--air: 16px;.*padding: var\(--top\) 0 var\(--air\)/);
    expect(body('.size-head')).toMatch(/padding: 0 var\(--air\)/);
    expect(body('.tape-hint')).toMatch(/left: var\(--air\); bottom: var\(--air\)/);
  });
  it('shows where the keyboard is', () => {
    expect(css).toMatch(/\.size-row:has\(\.size-slider:focus-visible\) \{[^}]*outline: 3px solid var\(--color-blue\)/);
  });
  it('on a phone the furniture part comes after the sizes', () => {
    expect(css).toMatch(/\.is-sizes \.planner-nav, \.is-sizes \.planner-furniture, \.is-sizes \.planner-help \{ order: 4; \}/);
  });
});

// Feedback Ilian, 25 Dec: a small version beside the size fields of "Klopt je kamer?".
describe('the small tape', () => {
  function small(options, value) {
    const w = new JSDOM('<main></main>', { pretendToBeVisual: true }).window;
    const time = clock(w);
    const picked = [];
    const t = createTape(w.document, { min: 10, max: 2000, small: true, onPick: (v) => { picked.push(v); return options.accept?.(v); }, ...options });
    w.document.querySelector('main').append(t.element);
    t.show(value);
    return { w, t, picked, time, hand: finger(w, t.element, time) };
  }
  it('has no text of its own and goes per 5 cm', () => {
    const s = small({}, 243);
    expect(s.t.element.classList.contains('is-small')).toBe(true);
    expect(s.t.element.textContent).toBe('');
    pull(s, -40);
    expect(s.picked.length).toBeGreaterThan(0);
    expect(s.picked.every((cm) => cm % 5 === 0)).toBe(true);
    expect(s.picked.at(-1)).toBeGreaterThan(243);
  });
  it('held still it goes per centimeter', () => {
    const s = small({}, 240);
    s.hand.down(200);
    s.time.run(HOLD_MS + 100);
    s.hand.move(190);
    s.hand.move(170);
    expect(s.picked.at(-1)).toBe(243);
  });
  it('for degrees it goes per degree', () => {
    const s = small({ min: 4, max: 85, coarse: 1 }, 45);
    pull(s, -40);
    expect([s.picked.at(-1), s.picked.every(Number.isInteger)]).toEqual([49, true]);
  });
  it('stops at a size that is refused', () => {
    const s = small({ accept: (v) => v <= 260 }, 240);
    pull(s, -200);
    expect(s.t.value()).toBe(260);
  });
});
