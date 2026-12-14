import { describe, expect, it } from 'vitest';
import { formatForumDate } from '../forum';

describe('formatForumDate', () => {
  it('returns a localized date for valid values', () => {
    expect(formatForumDate('2026-12-14T12:00:00.000Z')).toMatch(/\d{2}\/\d{2}\/\d{2}/);
  });

  it('returns a fallback for invalid values', () => {
    expect(formatForumDate('invalid')).toBe('Data não informada');
  });
});
