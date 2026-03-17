import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { flatten, unflatten, detectFormat, extractPlaceholders } from '../src/core/parser.js';

describe('detectFormat', () => {
  it('detects flat keys with dots', () => {
    assert.equal(detectFormat({ 'nav.home': 'Home', 'nav.about': 'About' }), 'flat');
  });

  it('detects nested objects', () => {
    assert.equal(detectFormat({ nav: { home: 'Home' } }), 'nested');
  });

  it('defaults to flat for simple keys', () => {
    assert.equal(detectFormat({ title: 'Hello', subtitle: 'World' }), 'flat');
  });

  it('handles empty object', () => {
    assert.equal(detectFormat({}), 'flat');
  });
});

describe('flatten', () => {
  it('flattens nested object', () => {
    const input = { nav: { home: 'Home', about: 'About' }, title: 'Hello' };
    const expected = { 'nav.home': 'Home', 'nav.about': 'About', title: 'Hello' };
    assert.deepEqual(flatten(input), expected);
  });

  it('handles deeply nested', () => {
    const input = { a: { b: { c: 'deep' } } };
    assert.deepEqual(flatten(input), { 'a.b.c': 'deep' });
  });

  it('handles already flat', () => {
    const input = { key: 'value' };
    assert.deepEqual(flatten(input), { key: 'value' });
  });
});

describe('unflatten', () => {
  it('unflattens dot-notation keys', () => {
    const input = { 'nav.home': 'Home', 'nav.about': 'About', title: 'Hello' };
    const expected = { nav: { home: 'Home', about: 'About' }, title: 'Hello' };
    assert.deepEqual(unflatten(input), expected);
  });

  it('handles deep nesting', () => {
    assert.deepEqual(unflatten({ 'a.b.c': 'deep' }), { a: { b: { c: 'deep' } } });
  });

  it('roundtrips with flatten', () => {
    const original = { nav: { home: 'Home' }, footer: { copyright: '2024' } };
    assert.deepEqual(unflatten(flatten(original)), original);
  });
});

describe('extractPlaceholders', () => {
  it('extracts curly brace placeholders', () => {
    assert.deepEqual(extractPlaceholders('Hello {name}!'), ['{name}']);
  });

  it('extracts $N placeholders', () => {
    assert.deepEqual(extractPlaceholders('Item $1 of $2'), ['$1', '$2']);
  });

  it('extracts %s and %d', () => {
    const result = extractPlaceholders('Found %d items in %s');
    assert.ok(result.includes('%d'));
    assert.ok(result.includes('%s'));
  });

  it('extracts double curly brace', () => {
    const result = extractPlaceholders('Hello {{name}}');
    assert.ok(result.length > 0, 'should find placeholders in double braces');
  });

  it('returns empty for no placeholders', () => {
    assert.deepEqual(extractPlaceholders('Hello world'), []);
  });

  it('handles non-string input', () => {
    assert.deepEqual(extractPlaceholders(42), []);
    assert.deepEqual(extractPlaceholders(null), []);
  });
});
