import { describe, expect, test } from 'vitest';
import { chapterForProgress } from './RouteChapters';

describe('route chapters', () => {
  test('maps progress to chapter labels', () => {
    expect(chapterForProgress(0)).toContain('Tunel');
    expect(chapterForProgress(0.2)).toContain('Stacja');
    expect(chapterForProgress(0.6)).toContain('Wiadukt');
    expect(chapterForProgress(0.95)).toContain('Tunel');
  });

  test('handles edge values without throwing', () => {
    expect(chapterForProgress(-0.2)).toBeTruthy();
    expect(chapterForProgress(2.4)).toBeTruthy();
  });

  test('new estate labels describe its single station, not the old viaduct', () => {
    expect(chapterForProgress(0, true)).toBe('Wschodni portal');
    expect(chapterForProgress(0.53, true)).toBe('Stacja Słoneczne');
    expect(chapterForProgress(0.95, true)).toBe('Zachodni portal');
    expect(chapterForProgress(0.7, true)).not.toContain('Wiadukt');
  });
});
