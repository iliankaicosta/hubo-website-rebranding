// Minus, number, plus: used for amounts and for rental days. It calls onChange with a whole number from 1 to max.
import { maxAmount } from './cart-amounts.js';

// `unit` is set for something else than pieces, for example { one: 'dag', many: 'dagen' }.
export function createStepper(document, name, onChange, { max = maxAmount(), unit } = {}) {
  let value = 1;
  const make = (tag, props, label) => {
    const node = Object.assign(document.createElement(tag), props);
    if (label) node.setAttribute('aria-label', label);
    return node;
  };
  const input = make('input', { type: 'number', className: 'amount-input', inputMode: 'numeric', min: '1', max: String(max) },
    unit ? `Aantal ${unit.many} ${name}` : `Aantal ${name}`);
  const button = (className, textContent, label, step) => {
    const b = make('button', { type: 'button', className, textContent }, label);
    b.addEventListener('click', () => set(value + step));
    return b;
  };
  const what = unit ? `${unit.one} ${name}` : name;
  const minus = button('amount-minus', '−', `Eén ${what} minder`, -1);
  const plus = button('amount-plus', '+', `Eén ${what} meer`, 1);
  const show = (n) => {
    value = n;
    input.value = String(n);
    // aria-disabled instead of disabled: at the last step the keyboard stays on the button.
    minus.setAttribute('aria-disabled', String(n <= 1));
    plus.setAttribute('aria-disabled', String(n >= max));
  };
  function set(n) {
    const next = Math.min(max, Math.max(1, n));
    if (next === value) return show(value);
    onChange(next);
  }
  input.addEventListener('change', () => set(/^\d+$/.test(input.value) ? Number(input.value) : value));
  const node = make('span', { className: 'amount' });
  node.append(minus, input, plus);
  return { node, show };
}

export const DAYS = { one: 'dag', many: 'dagen' };
