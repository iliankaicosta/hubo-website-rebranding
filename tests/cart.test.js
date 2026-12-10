import { describe, it, expect, beforeEach } from 'vitest';
import { add, addAll, count, items, clear } from '../src/js/cart.js';

describe('cart', () => {
  beforeEach(() => clear());

  it('starts empty', () => {
    expect(count()).toBe(0);
  });

  it('adds a product', () => {
    add('verf-muur');
    expect(count()).toBe(1);
  });

  it('adds the same product twice as quantity 2', () => {
    add('verf-muur');
    add('verf-muur');
    expect(items()).toEqual([{ productId: 'verf-muur', qty: 2 }]);
  });

  it('adds a whole list in one go', () => {
    addAll([{ productId: 'verf-muur', qty: 2 }, { productId: 'roller', qty: 1 }]);
    expect(count()).toBe(3);
  });

  it('empties the cart', () => {
    add('roller');
    clear();
    expect(count()).toBe(0);
  });
});
