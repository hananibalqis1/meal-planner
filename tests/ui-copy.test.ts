import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_HELP,
  FLEXIBLE_DAY_COPY,
  FLEXIBLE_DAY_LABEL,
  PRICE_STATUS_COPY,
} from '../src/lib/ui-copy';

describe('shared UX vocabulary', () => {
  it('uses flexible day as the primary user-facing label', () => {
    expect(FLEXIBLE_DAY_LABEL).toBe('Flexible day');
    expect(FLEXIBLE_DAY_COPY).not.toMatch(/cheat day/i);
  });

  it('explains activity levels without internal calculation jargon', () => {
    expect(Object.keys(ACTIVITY_HELP)).toEqual([
      'sedentary',
      'light',
      'moderate',
      'active',
      'veryActive',
    ]);
    expect(Object.values(ACTIVITY_HELP).join(' ')).not.toMatch(/TDEE|BMR|Mifflin/i);
    expect(Object.values(ACTIVITY_HELP).every(value => value.length > 20)).toBe(true);
  });

  it('distinguishes confirmed, estimated, and unavailable prices', () => {
    expect(PRICE_STATUS_COPY.confirmed).toMatch(/confirmed/i);
    expect(PRICE_STATUS_COPY.estimated).toMatch(/estimated/i);
    expect(PRICE_STATUS_COPY.unavailable).toMatch(/no price|not available|unavailable/i);
    expect(new Set(Object.values(PRICE_STATUS_COPY)).size).toBe(3);
  });
});
