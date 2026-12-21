import { describe, expect, it } from 'vitest';
import { BillingPeriod } from '../../../../src/domain/sae-plus/index.js';

describe('BillingPeriod', () => {
  it('interpreta y vuelve a formatear mm/aaaa', () => {
    const period = BillingPeriod.parse('02/2026');

    expect(period).toEqual(new BillingPeriod(2, 2026));
    expect(period?.toString()).toBe('02/2026');
  });

  it.each(['13/2026', '00/2026', '2/2026', '2026/02', 'FEB 2026'])('rechaza "%s"', (text) => {
    expect(BillingPeriod.parse(text)).toBeUndefined();
  });
});
