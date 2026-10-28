import { describe, expect, it } from 'vitest';
import { parseWorldVariant } from './WorldVariant';

describe('reversible estate preview', () => {
  it('keeps the existing production layout for absent and unrecognised parameters', () => {
    for (const input of [null, undefined, '', 'other']) expect(parseWorldVariant(input)).toBe('classic');
  });
  it('requires the explicit approved estate name', () => {
    expect(parseWorldVariant('sloneczne')).toBe('sloneczne');
  });
});
