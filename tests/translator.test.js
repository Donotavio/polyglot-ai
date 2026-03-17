import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findKeysToTranslate, splitIntoBatches } from '../src/core/translator.js';

describe('findKeysToTranslate', () => {
  const baseData = {
    'nav.home': 'Início',
    'nav.about': 'Sobre',
    'nav.contact': 'Contato',
    'footer.copyright': '© 2024',
  };

  it('finds missing keys', () => {
    const targetData = { 'nav.home': 'Home', 'nav.about': 'About' };
    const result = findKeysToTranslate(baseData, targetData, 'missing');
    assert.deepEqual(Object.keys(result), ['nav.contact', 'footer.copyright']);
  });

  it('finds empty values as missing', () => {
    const targetData = { 'nav.home': 'Home', 'nav.about': '', 'nav.contact': 'Contact', 'footer.copyright': '© 2024' };
    const result = findKeysToTranslate(baseData, targetData, 'missing');
    assert.deepEqual(Object.keys(result), ['nav.about']);
  });

  it('finds suspicious keys (same as base)', () => {
    const targetData = {
      'nav.home': 'Home',
      'nav.about': 'Sobre',    // same as base = suspicious
      'nav.contact': 'Contact',
      'footer.copyright': '© 2024', // same as base = suspicious
    };
    const result = findKeysToTranslate(baseData, targetData, 'suspicious');
    assert.deepEqual(Object.keys(result), ['nav.about', 'footer.copyright']);
  });

  it('returns all keys in all mode', () => {
    const targetData = { 'nav.home': 'Home' };
    const result = findKeysToTranslate(baseData, targetData, 'all');
    assert.equal(Object.keys(result).length, 4);
  });

  it('returns empty when fully translated', () => {
    const targetData = {
      'nav.home': 'Home',
      'nav.about': 'About',
      'nav.contact': 'Contact',
      'footer.copyright': '© 2024 All rights',
    };
    const result = findKeysToTranslate(baseData, targetData, 'missing');
    assert.equal(Object.keys(result).length, 0);
  });

  it('skips non-string values', () => {
    const base = { key1: 'text', key2: 123, key3: null };
    const result = findKeysToTranslate(base, {}, 'missing');
    assert.deepEqual(Object.keys(result), ['key1']);
  });
});

describe('splitIntoBatches', () => {
  it('splits into correct batch sizes', () => {
    const obj = {};
    for (let i = 0; i < 120; i++) {
      obj[`key${i}`] = `value${i}`;
    }

    const batches = splitIntoBatches(obj, 50);
    assert.equal(batches.length, 3);
    assert.equal(Object.keys(batches[0]).length, 50);
    assert.equal(Object.keys(batches[1]).length, 50);
    assert.equal(Object.keys(batches[2]).length, 20);
  });

  it('handles single batch', () => {
    const obj = { a: '1', b: '2' };
    const batches = splitIntoBatches(obj, 50);
    assert.equal(batches.length, 1);
    assert.deepEqual(batches[0], obj);
  });

  it('handles empty object', () => {
    assert.deepEqual(splitIntoBatches({}, 50), []);
  });
});
