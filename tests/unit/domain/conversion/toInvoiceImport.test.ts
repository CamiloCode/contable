import { describe, expect, it } from 'vitest';
import {
  DocumentAmountsError,
  InvalidNitError,
  nitCheckDigit,
  ServiceAmountsError,
  toInvoiceImport,
  vatOf,
} from '../../../../src/domain/conversion/index.js';
import { saePlusBillingRecordSchema } from '../../../../src/infrastructure/sae-plus/index.js';
import { TEST_INVOICE_DEFAULTS } from '../../../helpers/invoiceDefaults.js';
import { aSaePlusRowWithTotals, type RawSaePlusRow } from '../../../helpers/saePlusRowBuilder.js';

const convert = (overrides: Partial<RawSaePlusRow> = {}) =>
  toInvoiceImport(
    saePlusBillingRecordSchema.parse(aSaePlusRowWithTotals(overrides)),
    TEST_INVOICE_DEFAULTS,
  );

describe('toInvoiceImport', () => {
  it('arma el encabezado con los datos del documento de SAE Plus y los valores fijos', () => {
    const { header } = convert({
      consecutive: 200123,
      prefix: 'FVV',
      issueDate: '28/01/2026',
      identification: 70015838,
    });

    expect(header).toEqual({
      company: 'EMPRESA DE PRUEBA SAS',
      prefix: 'FVV',
      documentNumber: 200123,
      date: new Date(Date.UTC(2026, 0, 28)),
      seller: '900000001',
      customer: '70015838',
      concept: 'Factura de Venta',
      paymentMethod: 'Contado',
      dueDate: new Date(Date.UTC(2026, 0, 28)),
    });
  });

  it('usa la fecha de emisión como fecha de vencimiento', () => {
    const { header } = convert({ issueDate: '29/01/2026' });

    expect(header.dueDate).toEqual(header.date);
    expect(header.date).toEqual(new Date(Date.UTC(2026, 0, 29)));
  });

  it('el cliente con NIT va sin dígito de verificación, como quedó en World Office', () => {
    const nit = '900123456';
    const { header } = convert({
      identificationType: 'NIT',
      personType: 'JURIDICO',
      identification: Number(`${nit}${nitCheckDigit(nit)}`),
    });

    expect(header.customer).toBe(nit);
  });

  it('las cédulas y documentos de extranjería no se tocan', () => {
    expect(convert({ identificationType: 'CE', identification: 6000001 }).header.customer).toBe(
      '6000001',
    );
  });

  it('falla si el NIT trae un dígito de verificación inválido', () => {
    const nit = '900123456';
    const wrongDigit = (nitCheckDigit(nit) + 1) % 10;

    expect(() =>
      convert({
        identificationType: 'NIT',
        personType: 'JURIDICO',
        identification: Number(`${nit}${wrongDigit}`),
      }),
    ).toThrow(InvalidNitError);
  });

  describe('movimientos', () => {
    /** Ningún servicio facturado salvo los que se indiquen. */
    const NO_SERVICES = {
      tvBase: null,
      tvVat: null,
      streamingAppBase: null,
      streamingAppVat: null,
      internetBase: null,
      internetVat: null,
    } satisfies Partial<RawSaePlusRow>;
    const services = (overrides: Partial<RawSaePlusRow>) =>
      convert({ ...NO_SERVICES, ...overrides });

    it('factura la TV con el producto de TV: base sin IVA como valor unitario, cantidad 1', () => {
      const { header, movements } = services({
        consecutive: 200123,
        tvBase: 8403.36,
        tvVat: 1596.64,
      });

      expect(movements).toEqual([
        {
          company: header.company,
          prefix: header.prefix,
          documentNumber: 200123,
          product: '01',
          warehouse: 'Bodega Prueba',
          unitOfMeasure: 'und',
          quantity: 1,
          vatRate: 19,
          unitValue: 8403.36,
          discount: 0,
          note: 'TV con IVA',
        },
      ]);
    });

    it('sin TV (Base TV e IVA TV vacíos o en cero) no hay movimiento de TV', () => {
      expect(services({ tvBase: null, tvVat: null }).movements).toEqual([]);
      expect(services({ tvBase: 0, tvVat: 0 }).movements).toEqual([]);
    });

    it.each([
      [12605.04, 2394.96],
      [4201.68, 798.32],
      [117647.06, 22352.94],
    ])('acepta base %d con IVA %d (19%%)', (tvBase, tvVat) => {
      expect(services({ tvBase, tvVat }).movements[0]?.unitValue).toBe(tvBase);
    });

    it('acepta un centavo de diferencia por redondeo de SAE Plus', () => {
      // 159663.87 × 19 % = 30336.135 -> 30336.14; SAE Plus trae 30336.13 (total 190000).
      expect(services({ tvBase: 159663.87, tvVat: 30336.13 }).movements).toHaveLength(1);
    });

    it('acepta hasta 2 centavos de diferencia en el IVA y rechaza 3', () => {
      // 8403.36 × 19 % = 1596.64.
      expect(services({ tvBase: 8403.36, tvVat: 1596.62 }).movements).toHaveLength(1);
      expect(services({ tvBase: 8403.36, tvVat: 1596.66 }).movements).toHaveLength(1);
      expect(() => services({ tvBase: 8403.36, tvVat: 1596.67 })).toThrow(ServiceAmountsError);
      expect(() => services({ tvBase: 8403.36, tvVat: 1596.61 })).toThrow(ServiceAmountsError);
    });

    const product = (overrides: Partial<RawSaePlusRow>) =>
      services(overrides).movements.map((m) => [m.product, m.vatRate, m.unitValue, m.note]);

    it('streaming: producto 02 con IVA 19, base sin IVA como valor unitario', () => {
      expect(product({ streamingAppBase: 12605.04, streamingAppVat: 2394.96 })).toEqual([
        ['02', 19, 12605.04, 'Streaming con IVA'],
      ]);
    });

    it('sin valores de streaming no hay movimiento de streaming', () => {
      expect(product({ streamingAppBase: null, streamingAppVat: null })).toEqual([]);
      expect(product({ streamingAppBase: 0, streamingAppVat: 0 })).toEqual([]);
    });

    it('streaming siempre lleva IVA: falla si no lo trae o no es el 19 %', () => {
      expect(() => services({ streamingAppBase: 12605.04, streamingAppVat: null })).toThrow(
        /^Streaming \(Base App Streaming \/ IVA App Streaming\): el IVA 0.00 no corresponde al 19%/,
      );
      expect(() => services({ streamingAppBase: 12605.04, streamingAppVat: 2000 })).toThrow(
        ServiceAmountsError,
      );
    });

    it('internet con IVA es internet gravado: producto 03 con IVA 19', () => {
      expect(product({ internetBase: 126050.42, internetVat: 23949.58 })).toEqual([
        ['03', 19, 126050.42, 'Internet con IVA'],
      ]);
    });

    it('internet sin IVA (vacío o 0) es internet no gravado: producto 04 con IVA 0', () => {
      expect(product({ internetBase: 50000, internetVat: 0 })).toEqual([
        ['04', 0, 50000, 'Internet sin IVA'],
      ]);
      expect(product({ internetBase: 50000, internetVat: null })).toEqual([
        ['04', 0, 50000, 'Internet sin IVA'],
      ]);
    });

    it('falla si el IVA de internet gravado no es el 19 % o no hay base', () => {
      expect(() => services({ internetBase: 126050.42, internetVat: 20000 })).toThrow(
        /^Internet \(Base Internet \/ IVA Internet\): el IVA 20000.00 no corresponde al 19%/,
      );
      expect(() => services({ internetBase: null, internetVat: 23949.58 })).toThrow(/sin base/);
    });

    it('sin internet no hay movimiento de internet', () => {
      expect(product({ internetBase: null, internetVat: null })).toEqual([]);
    });

    it('los tres servicios en una factura: TV, streaming e internet, en ese orden', () => {
      const { header, movements } = services({
        consecutive: 200124,
        tvBase: 8403.36,
        tvVat: 1596.64,
        streamingAppBase: 12605.04,
        streamingAppVat: 2394.96,
        internetBase: 50000,
        internetVat: 0,
      });

      expect(movements.map((m) => m.product)).toEqual(['01', '02', '04']);
      for (const m of movements) {
        expect(m).toMatchObject({
          company: header.company,
          prefix: header.prefix,
          documentNumber: 200124,
          warehouse: 'Bodega Prueba',
          unitOfMeasure: 'und',
          quantity: 1,
          discount: 0,
        });
      }
    });

    it('falla si el IVA TV no es el 19 % de la base TV', () => {
      expect(() => services({ tvBase: 8403.36, tvVat: 1600 })).toThrow(
        new ServiceAmountsError(
          'TV (Base TV / IVA TV)',
          'el IVA 1600.00 no corresponde al 19% de la base 8403.36 (debería ser 1596.64)',
        ),
      );
    });

    it('falla si hay base TV sin IVA TV', () => {
      expect(() => services({ tvBase: 8403.36, tvVat: null })).toThrow(ServiceAmountsError);
    });

    it('falla si hay IVA TV sin base TV', () => {
      expect(() => services({ tvBase: null, tvVat: 1596.64 })).toThrow(
        /TV \(Base TV \/ IVA TV\): trae IVA 1596.64 sin base/,
      );
    });

    it('falla si la base TV es negativa', () => {
      expect(() => services({ tvBase: -8403.36, tvVat: -1596.64 })).toThrow(/negativa/);
    });
  });
});

describe('vatOf', () => {
  it('calcula el IVA redondeado al centavo', () => {
    expect(vatOf(8403.36, 19)).toBe(1596.64);
    expect(vatOf(100, 0)).toBe(0);
  });
});

describe('totales del documento', () => {
  // TV 8403.36 + 1596.64 e internet no gravado 50000: bases 58403.36, IVA 1596.64, total 60000.
  const services = { tvBase: 8403.36, tvVat: 1596.64, internetBase: 50000, internetVat: 0 };

  it('acepta Monto Base, Monto IVA y Monto Total iguales a la suma de los servicios', () => {
    const { movements } = convert({
      ...services,
      baseAmount: 58403.36,
      vatAmount: 1596.64,
      totalAmount: 60000,
    });

    expect(movements).toHaveLength(2);
  });

  it('suma los tres servicios, incluido streaming', () => {
    expect(() =>
      convert({
        ...services,
        streamingAppBase: 12605.04,
        streamingAppVat: 2394.96,
        baseAmount: 71008.4,
        vatAmount: 3991.6,
        totalAmount: 75000,
      }),
    ).not.toThrow();
  });

  it('acepta hasta 2 centavos de diferencia por el redondeo de SAE Plus', () => {
    expect(() =>
      convert({ ...services, baseAmount: 58403.38, vatAmount: 1596.62, totalAmount: 59999.98 }),
    ).not.toThrow();
  });

  it('rechaza 3 centavos de diferencia', () => {
    expect(() => convert({ ...services, baseAmount: 58403.39 })).toThrow(DocumentAmountsError);
    expect(() => convert({ ...services, vatAmount: 1596.61 })).toThrow(DocumentAmountsError);
    expect(() => convert({ ...services, totalAmount: 60000.03 })).toThrow(DocumentAmountsError);
  });

  it('falla si Monto Base no es la suma de las bases', () => {
    expect(() => convert({ ...services, baseAmount: 60000 })).toThrow(
      new DocumentAmountsError([
        'Monto Base 60000.00 no es la suma de las bases de TV, streaming e internet (58403.36)',
      ]),
    );
  });

  it('falla si Monto IVA no es la suma de los IVA', () => {
    expect(() => convert({ ...services, vatAmount: 0 })).toThrow(
      /^Monto IVA 0.00 no es la suma de los IVA de TV, streaming e internet \(1596.64\)$/,
    );
  });

  it('falla si Monto Total no es la suma de bases e IVA, y reporta todas las diferencias', () => {
    expect(() => convert({ ...services, baseAmount: 1, totalAmount: 70000 })).toThrow(
      new DocumentAmountsError([
        'Monto Base 1.00 no es la suma de las bases de TV, streaming e internet (58403.36)',
        'Monto Total 70000.00 no es la suma de bases e IVA de TV, streaming e internet (60000.00)',
      ]),
    );
  });
});

describe('detalles del pago', () => {
  it('un pago en efectivo por el Monto Total, con empresa, prefijo y número del encabezado', () => {
    const { header, payments } = convert({
      consecutive: 200125,
      tvBase: 8403.36,
      tvVat: 1596.64,
      internetBase: 50000,
      internetVat: 0,
      totalAmount: 60000,
    });

    expect(payments).toEqual([
      {
        company: header.company,
        prefix: header.prefix,
        documentNumber: 200125,
        paymentMethod: 'Efectivo',
        value: 60000,
      },
    ]);
  });

  it('el valor es el Monto Total de SAE Plus, aunque difiera hasta 2 centavos de los servicios', () => {
    const { payments } = convert({
      tvBase: 8403.36,
      tvVat: 1596.64,
      internetBase: 50000,
      internetVat: 0,
      totalAmount: 59999.99,
    });

    expect(payments[0]?.value).toBe(59999.99);
  });
});
