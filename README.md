# contable: SAE Plus → World Office (terceros y facturas)

Conversión de archivos Excel contables en Node.js + TypeScript. A partir del reporte mensual de
facturación de SAE Plus genera los archivos para cargar en World Office:

1. **Terceros** (`npm run terceros`): los clientes nuevos del mes, sobre la plantilla oficial de
   importación de terceros.
2. **Facturas** (`npm run facturas`): el cargue masivo de facturas de venta (Encabezados,
   Movimientos de Inventarios y Detalles del Pago), con las notas crédito aparte para ingresarlas
   a mano.

Orden mensual: generar y subir primero los terceros, después las facturas (cada cliente de una
factura debe existir como tercero en World Office).

## Requisitos

- Node.js >= 20 (`nvm use`)

## Scripts

| Comando                                   | Descripción                                                                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run terceros -- enero-2026`          | Genera `data/output/worldoffice-terceros-enero-2026.xlsx` sobre la plantilla oficial y, si hay, `worldoffice-terceros-rechazados-enero-2026.xlsx`                        |
| `npm run terceros -- enero-2026 --simple` | Igual, pero en un Excel simple (World Office puede rechazarlo como plantilla no válida)                                                                                  |
| `npm run facturas -- enero-2026`          | Genera `data/output/worldoffice-facturas-enero-2026.xlsx` (cargue masivo) y, si hay, las notas crédito (`saeplus-notas-credito-enero-2026.xlsx`) y los rechazados aparte |
| `npm run inspect -- <archivo.xlsx>`       | Muestra un resumen de las hojas de un Excel                                                                                                                              |
| `npm test` / `npm run test:watch`         | Pruebas unitarias e integración (Vitest)                                                                                                                                 |
| `npm run test:coverage`                   | Pruebas con cobertura (mínimo 80 %)                                                                                                                                      |
| `npm run check`                           | typecheck + lint + tests                                                                                                                                                 |
| `npm run build`                           | Compila a `dist/`                                                                                                                                                        |

## Arquitectura

Hexagonal (puertos y adaptadores) con las capas de Clean Architecture. Las dependencias
apuntan hacia adentro: `infrastructure` → `application` → `domain`. El dominio no conoce
Excel, ExcelJS ni Zod.

```
src/
├── domain/                     # Negocio puro, sin dependencias externas
│   ├── sae-plus/               # Facturación SAE Plus: SaePlusBillingRecord, SaePlusCustomer, BillingPeriod...
│   ├── world-office/           # Terceros: WorldOfficeThirdParty (existente), ThirdPartyImport (a cargar),
│   │                           #   catálogos (ciudades, actividades, tipos) y regla de correo;
│   │                           #   facturas: InvoiceImport (encabezado, movimientos, pagos) y
│   │                           #   reparto en archivos de máximo 7000 filas por pestaña
│   ├── conversion/             # Reglas SAE Plus -> World Office: NIT sin DV, nombres, ciudad,
│   │                           #   dirección sin comas, clientes nuevos, toThirdPartyImport,
│   │                           #   FVV/NC, toInvoiceImport (productos, IVA y totales)
│   └── errors/                 # AppError (base de los errores esperados)
├── application/
│   ├── ports/                  # Interfaces que la aplicación necesita (las implementa infrastructure)
│   ├── rejected/               # RejectedRecord y cómo se arman los rechazados
│   └── use-cases/              # FindNewCustomersUseCase, GenerateThirdPartiesFileUseCase,
│                               #   GenerateInvoicesFileUseCase
├── infrastructure/             # Adaptadores (Excel)
│   ├── excel/                  # Genérico: lector ExcelJS, escritor sobre plantilla (XML), parser tabular
│   ├── sae-plus/               # Layout + esquema del reporte -> BillingReportSource;
│   │                           #   copia de filas de notas crédito -> BillingReportRowsWriter
│   ├── world-office/
│   │   ├── third-parties-export/  # Exportación "Empresas y personas" -> ExistingThirdPartiesSource
│   │   ├── third-parties-import/  # Plantilla de importación: layout, validador y writers
│   │   └── invoices-import/       # Plantilla de facturas (3 pestañas) -> InvoiceImportWriter
│   └── rejected/               # Archivo de rechazados -> RejectedRecordsWriter
├── config/defaults.ts          # Valores por defecto editables (se inyectan en el caso de uso)
├── shared/                     # Utilidades puras (texto, fechas, tipos)
└── index.ts                    # Composition root / CLI: conecta los adaptadores con los casos de uso
tests/                          # Misma estructura que src/
├── unit/                       # Dominio y casos de uso con dobles de los puertos (sin Excel)
└── integration/                # Contra archivos .xlsx de muestra (datos ficticios)
```

Puertos de `application/ports` y su adaptador:

| Puerto                       | Adaptador                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `BillingReportSource`        | `createSaePlusBillingReportSource` (Excel de SAE Plus)                         |
| `ExistingThirdPartiesSource` | `createExistingThirdPartiesSource` (exportación de World Office)               |
| `ThirdPartyImportValidator`  | `ZodThirdPartyImportValidator` (reglas de la plantilla)                        |
| `ThirdPartyImportWriter`     | `TemplateThirdPartiesFileWriter` (por defecto) o `PlainThirdPartiesFileWriter` |
| `RejectedRecordsWriter`      | `ExcelRejectedRecordsWriter`                                                   |
| `ThirdPartyImportSource`     | `createThirdPartyImportSource` (terceros nuevos del mes ya generados)          |
| `InvoiceImportWriter`        | `TemplateInvoicesFileWriter` (plantilla de facturas)                           |
| `BillingReportRowsWriter`    | `ExcelBillingReportRowsWriter` (filas de SAE Plus, p. ej. notas crédito)       |

- **SRP**: leer, convertir, validar y escribir son piezas separadas.
- **OCP**: un nuevo formato de Excel = layout + esquema Zod + `ExcelSheetSource`, sin tocar el dominio.
- **DIP**: los casos de uso dependen de los puertos; ExcelJS y Zod solo viven en `infrastructure/`.

## Agregar un nuevo formato de entrada

```ts
const polizasParser = new TabularSheetParser({
  schema: z.object({ fecha: z.date(), cuenta: z.string(), cargo: z.number() }),
  columns: [
    { key: 'fecha', header: 'Fecha' },
    { key: 'cuenta', header: 'Cuenta' },
    { key: 'cargo', header: 'Cargo' },
  ],
});

const polizas = new ExcelSheetSource(new ExcelJsWorkbookReader(), polizasParser, 'Pólizas');
const { records, errors } = await polizas.read('data/polizas.xlsx');
// records -> registros tipados; errors -> [{ row, message }]
```

## Configuración

`src/config/defaults.ts` contiene los valores por defecto editables:

- `missingEmail`: correo que se asigna a los clientes sin correo en SAE Plus (World Office lo exige).

## Entrada: reporte de facturación SAE Plus

- `src/infrastructure/sae-plus/layout.ts`: las 34 columnas del reporte (B..AI; la columna A viene vacía).
- `src/infrastructure/sae-plus/schema.ts`: valida cada fila (fechas `dd/mm/aaaa`, periodo `mm/aaaa`,
  catálogos, montos) y limpia espacios.
- `src/domain/sae-plus/`: cada fila se convierte en un `SaePlusBillingRecord` compuesto por
  `SaePlusCustomer`, `SaePlusSubscription` (con `SaePlusAddress`), `SaePlusDocument` (con `BillingPeriod`) y `SaePlusAmounts`.

```ts
const { records, errors } = await createSaePlusBillingReportSource(
  new ExcelJsWorkbookReader(),
).read('data/input/saeplus-enero-2026.xlsx');
```

`tests/fixtures/saeplus-sample.xlsx`: 38 filas reales con datos personales **ficticios** que cubren
los casos especiales (CC/CE/PPT/NIT, sin correo, clientes con varios abonados o varias facturas, nota crédito).

## Entrada: terceros existentes en World Office

Exportación "Empresas y personas" de World Office, leída en
`src/infrastructure/world-office/third-parties-export/`. Cada fila se convierte en un
`WorldOfficeThirdParty` (con `WorldOfficeAddress`) de `src/domain/world-office/`. Muestra ficticia:
`tests/fixtures/worldoffice-terceros-existentes-sample.xlsx`.

## Comparación: clientes nuevos

`FindNewCustomersUseCase` (`src/application/use-cases/`) lee ambos archivos y
devuelve los clientes de SAE Plus que **no** existen en World Office, con todas sus filas del reporte.
Se compara solo por número de identificación (NIT sin dígito de verificación), porque World Office
guarda los CE y PPT como CC.

```ts
const reader = new ExcelJsWorkbookReader();
const result = await new FindNewCustomersUseCase(
  createSaePlusBillingReportSource(reader),
  createExistingThirdPartiesSource(reader),
).execute({
  saePlusFile: 'data/input/saeplus-enero-2026.xlsx',
  worldOfficeExportFile: 'data/input/worldoffice-terceros-existentes.xlsx',
});
// result.newCustomers, result.existingCount, result.errors
```

## Generación del archivo de terceros

```bash
npm run terceros -- enero-2026
```

Lee `data/input/saeplus-enero-2026.xlsx` y la exportación de terceros de World Office (ver abajo),
y escribe en `data/output/worldoffice-terceros-enero-2026.xlsx` **solo** los clientes que están en
SAE Plus y no en World Office. Reglas de conversión (`src/domain/conversion/`):

- Identificación: CC → Cédula de ciudadanía, CE y PPT → Cédula de Extranjería, NIT sin dígito de verificación.
- Nombres: la primera palabra es el primer nombre y el resto el segundo (igual con los apellidos).
  Personas jurídicas: razón social completa, sin apellidos.
- Ciudades: el municipio de SAE Plus con el texto del catálogo de World Office (`Villavicencio`).
- Correo en minúsculas; si falta o es inválido, `DEFAULTS.missingEmail`.
- Dirección: completa, con las comas cambiadas por un espacio (SAE Plus pone el barrio después de la
  coma: `CR 11 # 21-11, VILLA LORENA` → `CR 11 # 21-11 VILLA LORENA`).
- Dirección y contacto: de la factura del periodo más reciente del cliente.
- Forma de pago: `Contado` para todos los tipos de identificación.
- Tipo tercero: solo `Cliente` (carga para facturación electrónica).
- Tipo dirección: `Casa` para personas naturales (no responsables del IVA) y `Empresa/Oficina` para
  personas jurídicas. Nombre dirección: `Principal`.
- Valores fijos (tipo tercero, contribuyente, dirección...): `src/config/defaults.ts`.

Los registros que no se pueden cargar (no cumplen alguna regla de World Office, NIT con dígito de
verificación inválido o filas ilegibles en los archivos de entrada) **no** se escriben en el archivo de
carga: van a `data/output/worldoffice-terceros-rechazados-<mes>-<año>.xlsx`, con una fila por cliente
(origen, fila, identificación, nombre, teléfono, correo, dirección, municipio y todos sus problemas).
Ese archivo solo se crea si hay rechazados.

Formatos de salida:

- **Plantilla oficial** (por defecto, `TemplateThirdPartiesFileWriter`): se escribe sobre
  `templates/world-office-third-parties-import.xlsx` editando su XML, así que el archivo es idéntico
  al original salvo los datos: fila 1 de grupos ("Ficha Principal", "Ficha Dirección"), fila 2 de
  encabezados, hoja oculta `LISTAS`, listas desplegables, comentarios y protección. World Office
  valida esta estructura al importar.
- **Simple** (`--simple`, `PlainThirdPartiesFileWriter`): misma hoja, grupos y encabezados, sin
  protección, listas desplegables, comentarios ni hoja `LISTAS`. World Office lo rechaza
  ("la plantilla no es válida"); sirve solo para revisar los datos.

## Salida: formato World Office - Importación de terceros

- `src/domain/world-office/ThirdPartyImport.ts`: el tercero a cargar (un campo por columna).
- `src/domain/world-office/catalogs.ts`, `cities.ts`, `economicActivities.ts`: valores permitidos
  (hoja oculta `LISTAS`).
- `src/infrastructure/world-office/third-parties-import/layout.ts`: hoja, fila de grupos (1), fila de
  encabezados (2) y las 30 columnas (A..AD) en orden exacto. No compila si a un campo de
  `ThirdPartyImport` le falta su columna.
- `.../third-parties-import/schema.ts`: reglas de cada campo según los comentarios de la plantilla
  oficial (las usa `ZodThirdPartyImportValidator`).

`tests/fixtures/worldoffice-terceros-sample.xlsx` es la plantilla oficial con datos **ficticios**;
las pruebas verifican que el layout, los catálogos y los registros coincidan con ella.

## Generación del cargue de facturas

```bash
npm run facturas -- enero-2026
```

Lee `data/input/saeplus-enero-2026.xlsx` y escribe sobre la plantilla oficial
`templates/world-office-invoices-import.xlsx` (pestañas Encabezados, Movimientos de Inventarios,
Detalles del Pago y la oculta Listas; se conservan protección y comentarios). Se llenan las tres
pestañas. **Encabezados**: una fila por factura (FVV), ordenadas por consecutivo:

| Columna              | Origen                                                             |
| -------------------- | ------------------------------------------------------------------ |
| Empresa              | Fijo: `INVOICE_DEFAULTS.company` (no viene en SAE Plus)            |
| Prefijo              | SAE Plus `Prefijo` (FVV)                                           |
| Número de Documento  | SAE Plus `Consecutivo`                                             |
| Fecha                | SAE Plus `Fecha Emisión`                                           |
| Vendedor             | Fijo: `INVOICE_DEFAULTS.sellerId` (NIT de la empresa)              |
| Cliente              | SAE Plus `Identificación` (NIT sin DV, como quedó en World Office) |
| Concepto             | Fijo: `Factura de Venta`                                           |
| Forma de Pago        | Fijo: `Contado`                                                    |
| Fecha de Vencimiento | La misma fecha de emisión                                          |

**Movimientos de Inventarios**: una fila por producto facturado, en el orden de las facturas.
Empresa, prefijo y número de documento son los mismos del encabezado (así World Office une el
movimiento con su factura). Máximo tres por factura, en este orden:

| Servicio SAE Plus                                  | Producto | IVA | Nota                |
| -------------------------------------------------- | -------- | --- | ------------------- |
| `Base TV` / `IVA TV`                               | `01`     | 19  | `TV con IVA`        |
| `Base App Streaming` / `IVA App Streaming`         | `02`     | 19  | `Streaming con IVA` |
| `Base Internet` / `IVA Internet` con IVA           | `03`     | 19  | `Internet con IVA`  |
| `Base Internet` / `IVA Internet` sin IVA (vacío/0) | `04`     | 0   | `Internet sin IVA`  |

En todos: Bodega `Principal`, Unidad de Medida `und`, Cantidad 1, Valor Unitario = la base (sin
IVA), Descuento 0.

Si la base y el IVA de un servicio vienen vacíos o en cero, el cliente no tiene ese servicio y no
hay movimiento. Si el servicio lleva IVA (TV, streaming, internet gravado), el IVA debe ser el 19 %
de la base (se aceptan hasta 2 centavos de diferencia por el redondeo de SAE Plus); streaming siempre
lleva IVA. Si no cuadra, falta la base o es negativa, la factura entera va a rechazados con el
motivo y no entra al cargue. Productos, bodega, unidad y tarifas están en `INVOICE_DEFAULTS`
(`src/config/defaults.ts`).

Además se verifican los totales de cada factura contra sus servicios (TV, streaming, internet):
`Monto Base` = suma de las bases, `Monto IVA` = suma de los IVA y `Monto Total` = suma de bases e
IVA, con 2 centavos de margen por redondeo. Si alguno no cuadra, la factura va a rechazados con
todas las diferencias encontradas.

**Detalles del Pago**: un pago por factura, en el mismo orden de Encabezados. Empresa, prefijo y
número de documento son los del encabezado; Forma de Pago `Efectivo`
(`INVOICE_DEFAULTS.paymentDetailMethod`); Valor = `Monto Total` de SAE Plus (ya verificado contra
la suma de los servicios). Banco, transacción, franquicia y fecha quedan vacíos.

Requisito: generar antes los terceros del mes (`npm run terceros -- <mes-año>`) y subir ese
archivo a World Office **antes** que las facturas. El comando verifica que el cliente de cada
factura exista como tercero, en la exportación de World Office
(ver abajo) o en `data/output/worldoffice-terceros-<mes>-<año>.xlsx`;
si no existe, World Office rechazaría el cargue, así que esa factura no entra al masivo y va a
rechazados con el motivo. Si el archivo de terceros del mes no existe, el comando se detiene.

Regla de nota crédito: **todas** las facturas (FVV) van al cargue masivo, aunque el cliente tenga
una nota crédito. Solo la fila de la nota crédito (NC) queda fuera: todas las NC se copian, con la
fila de SAE Plus (mismo encabezado y todas las columnas), a
`data/output/saeplus-notas-credito-<mes>-<año>.xlsx` para ingresarlas a mano. La única celda que
cambia es `Dirección`, con la misma regla de terceros (comas cambiadas por un espacio), para
facilitar el ingreso manual. Facturas que no se
pueden convertir (NIT con DV inválido) y filas ilegibles van a
`worldoffice-facturas-rechazados-<mes>-<año>.xlsx`. Ambos archivos solo se crean si hay registros.

Límite de World Office Cloud: cada pestaña admite **máximo 7000 registros** por archivo
(`WORLD_OFFICE_MAX_ROWS_PER_SHEET`). Si alguna pestaña lo supera, el cargue se parte en varios
archivos, `worldoffice-facturas-<mes>-<año>-parte-1-de-N.xlsx`, `...-parte-2-de-N.xlsx`, etc.,
manteniendo el orden por consecutivo. Una factura nunca se parte: su encabezado, sus movimientos y
sus pagos quedan en el mismo archivo. Si todo cabe en uno, el nombre queda sin sufijo. Antes de
escribir se borran el cargue y las partes de una ejecución anterior del mismo mes.

La plantilla versionada está vacía (solo encabezados): no contiene datos reales.

## Archivos de datos (ignorados por git)

```
data/
├── input/     # saeplus-<mes>-<año>.xlsx               ej. saeplus-enero-2026.xlsx
│              # Exportación Documento TD <aaaa-mm-dd hh_mm_ss>.xlsx  (exportación de terceros tal como
│              #   la descarga World Office; si hay varias se usa la más reciente según el nombre.
│              #   Si no hay ninguna, se usa worldoffice-terceros-existentes.xlsx; un solo
│              #   archivo, se reemplaza cada vez que se actualiza)
└── output/    # worldoffice-terceros-<mes>-<año>.xlsx  ej. worldoffice-terceros-enero-2026.xlsx
```

Nombres en minúsculas, sin espacios ni acentos.
