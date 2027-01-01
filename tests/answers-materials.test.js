// Feedback Ilian, 1 Jan: the material and the price follow what you choose in step 3 and 4.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials, buildPlan, getStepQuestions, patternOf, productsOf, stepsFor, wallText } from '../src/js/planner-logic.js';
import { findTool } from '../src/js/tools-list.js';
import { planMaterials } from '../src/js/cart-contents.js';
import { finishOf, surfacesFor } from '../src/js/room-scene.js';
import { initPlanner } from '../src/js/planner.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const nameOf = (id) => data.products.find((p) => p.id === id).name;
const list = (project, answers, [w, h] = [400, 300], level = 'Gemiddeld', room = null) => buildMaterials(project, w, h, data, level, room, answers);
const amounts = (result) => Object.fromEntries(result.lines.map((line) => [line.name.replace(/ \d.*$/, ''), line.quantity]));
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

describe('painting follows the wall', () => {
  const wall = (answer3, answer4) => amounts(list('muur-schilderen', { answer3, answer4 }));
  it('a smooth wall, or no answer yet, is the basic list', () => {
    expect(list('muur-schilderen', { answer3: 'Een gladde, gepleisterde muur', answer4: 'Mat' }).lines).toEqual(list('muur-schilderen').lines);
  });
  it('a rough wall needs filler and a second primer', () => {
    expect(wall('Een ruwe of beschadigde muur')).toMatchObject({ Muurvuller: 1, 'Voorstrijk muren': 2 });
  });
  it('a painted wall needs a cleaner and no primer', () => {
    const now = wall('Een muur met oude verf');
    expect(now).toHaveProperty('Verfreiniger', 1);
    expect(now).not.toHaveProperty('Voorstrijk muren');
  });
  it('your own words count too', () => {
    expect(wall('Er zitten gaten in, ze is beschadigd')).toHaveProperty('Muurvuller');
    expect(wall('Behang')).toEqual(wall(''));
  });
  it('says why', () => {
    expect(list('muur-schilderen', { answer3: 'Een ruwe of beschadigde muur' }).reasons.join(' ')).toMatch(/vul/i);
    expect(list('muur-schilderen').reasons).toEqual([]);
    const why = (answer4) => list('muur-schilderen', { answer3: 'Een muur met oude verf', answer4 }).reasons.join(' ');
    expect(why('Mat')).toMatch(/geen voorstrijk/);
    expect(why('Kalkverf')).not.toMatch(/geen voorstrijk/); // it does need one
  });
});

describe('painting follows the finish', () => {
  const { options } = getStepQuestions('muur-schilderen').step4;
  it('gives five finishes, each with its own paint and its own price', () => {
    expect(options).toEqual(['Mat', 'Zijdeglans', 'Hoogglans', 'Kalkverf', 'Betonlook']);
    const totals = options.map((answer4) => list('muur-schilderen', { answer4 }).total);
    expect(new Set(totals).size).toBe(5);
    const paints = options.map((answer4) => list('muur-schilderen', { answer4 }).lines.find((line) => /verf .*(wit|mat)|kalkverf|betonlook/i.test(line.name))?.name);
    expect(new Set(paints).size).toBe(5);
  });
  it('lime and concrete look bring their own tool, and always a primer', () => {
    const lime = amounts(list('muur-schilderen', { answer3: 'Een muur met oude verf', answer4: 'Kalkverf' }));
    expect(lime).toMatchObject({ Blokkwast: 1, 'Voorstrijk muren': 1, 'Verfroller': 1 });
    expect(amounts(list('muur-schilderen', { answer4: 'Betonlook' }))).toHaveProperty('Inox spaan', 1);
  });
  it('a bigger wall needs more of it', () => {
    const buckets = (size) => list('muur-schilderen', { answer4: 'Betonlook' }, size).lines.find((line) => /betonlook/i.test(line.name)).quantity;
    expect(buckets([800, 300])).toBeGreaterThan(buckets([300, 250]));
  });
  it('every finish is a look of its own on the wall', () => {
    const looks = options.map((finish) => surfacesFor({ projectId: 'muur-schilderen', paintHex: '#123456', finish }).walls);
    expect(looks.map((look) => look.finish)).toEqual(['mat', 'zijdeglans', 'hoogglans', 'kalkverf', 'betonlook']);
    expect(finishOf('Liefst kalkverf')).toBe('kalkverf');
  });
});

describe('the other jobs', () => {
  it('a floor follows what lies there and the pattern', () => {
    const floor = (answer3, answer4) => amounts(list('laminaat-leggen', { answer3, answer4 }, [500, 400]));
    expect(floor('Kale betonvloer')).toEqual(floor('')); // the basic list
    expect(floor('Oude vloerbekleding')).toHaveProperty('Puinzakken', 1);
    expect(floor('Tegels')).toHaveProperty('Egaliseermiddel', 2);
    const herring = list('laminaat-leggen', { answer4: 'Schuin, in een visgraatpatroon' }, [500, 400]);
    expect(herring.lines.find((line) => /visgraat/i.test(line.name)).quantity).toBe(20); // 20 m2 and 15% for sawing, 1.2 m2 a pack
    expect(herring.lines.some((line) => line.id === 'p06')).toBe(false);
    expect(buildPlan('laminaat-leggen', 500, 400, data, null, { answer4: 'Schuin, in een visgraatpatroon' })).toMatchObject({ unit: 'pak', quantity: 20 });
  });
  it('a rack follows the wall and the weight', () => {
    const rack = (answer3, answer4, level) => list('rek-ophangen', { answer3, answer4 }, [160, 250], level).lines.map((line) => line.name).join();
    expect(rack('Gipsplaten muur')).toMatch(/Hollewandpluggen/);
    expect(rack('Gipsplaten muur')).not.toMatch(/Schroeven en pluggen/);
    expect(rack('Houten wand')).toMatch(/Houtschroeven/);
    expect(rack('Bakstenen of betonnen muur', 'Zware spullen, zoals bokalen en gereedschap')).toMatch(/steunen/i);
    expect(rack('Gipsplaten muur', '', 'Gevorderd')).not.toMatch(/pluggen/i); // brings their own
  });
  it('a bathroom follows the part and the joints', () => {
    const bath = (answer3, answer4, room) => list('badkamer-betegelen', { answer3, answer4 }, [300, 250], 'Gemiddeld', room);
    const wall = bath('Alleen de wand', 'Grijs');
    const both = bath('De wand en de vloer', 'Grijs');
    expect(amounts(both)).toHaveProperty('Vloertegel grijs antislip', 7); // 3 x 2 m and 10%
    expect(both.reasons.join()).toMatch(/3,00 × 2,00 m/);
    expect(both.lines.find((line) => line.id === 'p12').quantity).toBeGreaterThan(wall.lines.find((line) => line.id === 'p12').quantity);
    expect(bath('Enkel rond de douche', 'Grijs').lines.map((line) => line.name).join()).toMatch(/waterdicht|afdicht/i);
    expect(bath('Alleen de wand', 'Zwart').lines.map((line) => line.name).join()).toMatch(/Voegmortel zwart/);
    expect(bath('Alleen de wand', 'Wit').lines.map((line) => line.name).join()).toMatch(/Voegmortel wit/);
    // A scan knows the real floor.
    const room = { width: 3, length: 4, wall: 3, height: 2.5, corners: [[0, 0], [3, 0], [3, 4], [0, 4]] };
    expect(amounts(bath('De wand en de vloer', 'Grijs', room))).toHaveProperty('Vloertegel grijs antislip', 14);
  });
  it('every product of a job is in its filter, and has a place, a reason and a picture', () => {
    for (const { id } of data.projects) {
      const { step3, step4 } = getStepQuestions(id);
      for (const answer3 of step3.options) for (const answer4 of step4.options) for (const line of list(id, { answer3, answer4 }).lines) expect(productsOf(id), line.name).toContain(line.id);
    }
    const all = new Set(data.projects.flatMap(({ id }) => productsOf(id)));
    expect([...all].sort()).toEqual(data.products.map((p) => p.id).sort());
    for (const p of data.products) {
      expect(p.why, p.id).toBeTruthy();
      expect(existsSync(resolve(process.cwd(), `src/assets/images/products/${p.id}.jpg`)), p.id).toBe(true);
      const sum = [...p.barcode.slice(0, 12)].reduce((total, digit, i) => total + digit * (i % 2 ? 3 : 1), 0);
      expect(Number(p.barcode[12]), nameOf(p.id)).toBe((10 - (sum % 10)) % 10);
    }
    expect(new Set(data.products.map((p) => `${p.aisle}${p.shelf}`)).size).toBe(data.products.length);
  });
});

describe('your own words (review 1 Jan)', () => {
  const ids = (project, answers, level) => list(project, answers, [400, 300], level).lines.map((line) => line.id);
  it.each([
    ['muur-schilderen', { answer3: 'Nog nooit geschilderd' }],
    ['badkamer-betegelen', { answer3: 'Alleen de muur, niet de vloer' }],
    ['rek-ophangen', { answer3: 'Baksteen, geen gips' }],
    ['rek-ophangen', { answer4: 'Niet zwaar' }],
    ['muur-schilderen', { answer4: 'Niet hoogglans, gewoon mat' }],
    ['laminaat-leggen', { answer4: 'Geen visgraat' }],
  ])('%s: what you do not have or want does not count (%o)', (project, answers) => {
    expect(ids(project, answers)).toEqual(ids(project));
  });
  it('what comes after the "no" still counts', () => {
    expect(ids('muur-schilderen', { answer3: 'Niet glad maar ruw' })).toContain('p15');
    expect(finishOf('Niet hoogglans, gewoon mat')).toBe('mat');
  });
  it('two things in one answer both count', () => {
    const old = list('muur-schilderen', { answer3: 'Oude verf met barsten' });
    expect(old.lines.map((line) => line.id)).toEqual(expect.arrayContaining(['p15', 'p16', 'p02']));
    expect(old.reasons.join(' ')).not.toMatch(/geen voorstrijk/);
    expect(ids('badkamer-betegelen', { answer3: 'Vloer en douche' })).toEqual(expect.arrayContaining(['p29', 'p30']));
    expect(ids('laminaat-leggen', { answer3: 'Oude tegels met vinyl erop' })).toEqual(expect.arrayContaining(['p23', 'p24']));
  });
  it('"visgraat" in your own words is also drawn that way', () => {
    expect(patternOf('Visgraat')).toBe('visgraat');
    expect(patternOf('Geen visgraat')).toBe('recht');
  });
});

describe('the words fit the list (review 1 Jan)', () => {
  it('Gevorderd brings their own plugs, and the reason says so', () => {
    expect(list('rek-ophangen', { answer3: 'Gipsplaten muur' }, [160, 250], 'Gevorderd').reasons.join()).toMatch(/Neem je eigen hollewandpluggen/);
  });
  it('a bathroom with the floor is more than one wall', () => {
    expect(wallText('badkamer-betegelen', { answer3: 'De wand en de vloer' })).toBe('1 muur en de vloer');
    expect(wallText('badkamer-betegelen', { answer3: 'Alleen de wand' })).toBe('1 muur');
    expect(wallText('laminaat-leggen', {})).toBe('');
    // 12 m2 wall and 8 m2 floor, each with 10% extra
    expect(buildPlan('badkamer-betegelen', 400, 300, data, null, { answer3: 'De wand en de vloer' }).quantity).toBe(23);
  });
  it('the steps follow the answers', () => {
    const job = (id) => data.projects.find((p) => p.id === id);
    const words = (id, answers) => JSON.stringify(stepsFor(job(id), answers));
    expect(stepsFor(job('muur-schilderen'), {})).toEqual(job('muur-schilderen').steps);
    expect(words('muur-schilderen', { answer3: 'Een muur met oude verf' })).not.toMatch(/voorstrijk/i);
    expect(words('muur-schilderen', { answer3: 'Een muur met oude verf', answer4: 'Kalkverf' })).toMatch(/voorstrijk.*blokkwast/i);
    expect(words('muur-schilderen', { answer4: 'Betonlook' })).toMatch(/spaan/);
    expect(words('rek-ophangen', { answer3: 'Houten wand' })).not.toMatch(/Duw of tik de pluggen/);
    for (const { id } of data.projects) {
      const { step3, step4 } = getStepQuestions(id);
      for (const answer3 of step3.options) for (const answer4 of step4.options) expect(stepsFor(job(id), { answer3, answer4 })).toHaveLength(job(id).steps.length);
    }
    expect(read('js/klusplan.js')).toMatch(/stepsFor\(project, plan\)/);
  });
  it('filler is not advised twice', () => {
    expect(findTool('vulmes').name).toBe('Vulmes');
  });
});

describe('the planner shows it while you choose', () => {
  function open() {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=muur-schilderen' }).window;
    initPlanner({ document: w.document, data, search: '?project=muur-schilderen' });
    const $ = (sel) => w.document.querySelector(sel);
    return {
      w, $, price: () => flat($('.planner-price').textContent), list: () => flat($('.plan-result').textContent),
      next: () => [...w.document.querySelectorAll('.planner-main button')].find((b) => flat(b.textContent) === 'Volgende').click(),
      pick(value) {
        const radio = [...w.document.querySelectorAll('.planner-main input[type="radio"]')].find((r) => r.value === value);
        radio.checked = true;
        radio.dispatchEvent(new w.Event('change', { bubbles: true }));
      },
    };
  }
  const total = (answers) => euro(buildMaterials('muur-schilderen', 400, 300, data, '', null, answers).total);
  it('in step 3 and step 4: the price, the list and the reason', () => {
    const p = open();
    p.next();
    p.next();
    const rough = { answer3: 'Een ruwe of beschadigde muur', answer4: '' };
    expect(p.list()).not.toMatch(/Muurvuller/);
    p.pick(rough.answer3);
    expect(p.price()).toContain(total(rough));
    expect(p.list()).toMatch(/Muurvuller/);
    expect(p.list()).toContain(total(rough));
    expect(p.list()).toMatch(/Je muur is ruw/);
    p.pick('Een muur met oude verf');
    expect(p.list()).not.toMatch(/Muurvuller/);
    p.pick(rough.answer3);
    p.next();
    p.pick('Betonlook');
    const both = { ...rough, answer4: 'Betonlook' };
    expect(p.price()).toContain(total(both));
    expect(p.list()).toMatch(/Muurvuller.*betonlook.*Inox spaan/i);
  });
  it('each option tells what the material costs with it', () => {
    const p = open();
    p.next();
    p.next();
    const costs = [...p.w.document.querySelectorAll('.planner-main .choice-cost')].map((c) => flat(c.textContent));
    expect(costs).toEqual(getStepQuestions('muur-schilderen').step3.options.map((answer3) => total({ answer3 })));
    const radio = p.$('.planner-main input[type="radio"]');
    expect(flat(p.w.document.getElementById(radio.getAttribute('aria-describedby')).textContent)).toBe(costs[0]);
  });
});

describe('the rest of the site counts with it', () => {
  it('the cart and the plan page use the answers of the plan', () => {
    const storage = new JSDOM('', { url: 'http://localhost/' }).window.localStorage;
    const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een ruwe of beschadigde muur', answer4: 'Kalkverf', level: 'Gemiddeld' };
    expect(planMaterials(storage, data, plan).map((line) => line.id)).toEqual(list(plan.project, plan).lines.map((line) => line.id));
    for (const file of ['planner.js', 'planner-app.js', 'klusplan.js', 'cart-contents.js', 'project-state.js']) {
      for (const [call] of read(`js/${file}`).matchAll(/buildMaterials\((?:[^()]|\([^()]*\))*\)/g)) expect(call, file).toMatch(/(room|plan|answers|state|current|now)[^,]*\)$/);
    }
  });
});
