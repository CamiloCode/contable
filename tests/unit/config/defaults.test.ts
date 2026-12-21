import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../../src/config/defaults.js';
import { thirdPartySchema } from '../../../src/infrastructure/world-office/third-parties-import/index.js';
import { aThirdPartyRow } from '../../helpers/thirdPartyRowBuilder.js';

describe('DEFAULTS', () => {
  const common = {
    emails: DEFAULTS.missingEmail,
    thirdPartyType: DEFAULTS.thirdPartyType,
    active: DEFAULTS.active,
    taxAdminClassification: DEFAULTS.taxAdminClassification,
    paymentMethod: DEFAULTS.paymentMethod,
    addressName: DEFAULTS.addressName,
  };

  it('los valores de personas naturales cumplen las reglas de World Office', () => {
    const row = aThirdPartyRow({ ...common, ...DEFAULTS.naturalPerson });
    expect(thirdPartySchema.safeParse(row).success).toBe(true);
  });

  it('los valores de personas jurídicas cumplen las reglas de World Office', () => {
    const row = aThirdPartyRow({ ...common, ...DEFAULTS.legalEntity, identificationType: 'NIT' });
    expect(thirdPartySchema.safeParse(row).success).toBe(true);
  });
});
