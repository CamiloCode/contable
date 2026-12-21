import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import JSZip from 'jszip';
import { TemplateError } from './errors.js';
import type { CellValue, Row } from './models/index.js';
import type {
  TemplateRowsRequest,
  TemplateRowsWriter,
  TemplateSheetRows,
  TemplateSheetsRequest,
  TemplateSheetsWriter,
} from './ports/index.js';
import { columnLetter } from './columnLetter.js';

const SHARED_STRINGS = 'xl/sharedStrings.xml';
const ROW_PATTERN = /<row r="(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
const CELL_PATTERN = /<c r="([A-Z]+)\d+"(?: s="(\d+)")?[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g;
const COL_PATTERN = /<col [^>]*?min="(\d+)"[^>]*?max="(\d+)"[^>]*?\/>/g;
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const MS_PER_DAY = 86_400_000;

/**
 * Escribe filas editando directamente el XML de la plantilla. A diferencia de reescribir el
 * libro con ExcelJS, conserva listas desplegables, comentarios, protección y estilos.
 * Cada celda mantiene el estilo que tenía en la plantilla; las filas que la plantilla no trae
 * se agregan con el estilo de su columna (`<col style>`). Los textos van a sharedStrings.
 */
export class XlsxTemplateWriter implements TemplateRowsWriter, TemplateSheetsWriter {
  /** Una hoja; falla si la plantilla no tiene filas suficientes (no agrega filas). */
  write({
    templatePath,
    outputPath,
    sheetName,
    firstRow,
    rows,
  }: TemplateRowsRequest): Promise<void> {
    return this.save(templatePath, outputPath, [{ sheetName, firstRow, rows }], false);
  }

  /** Varias hojas; agrega las filas que la plantilla no trae. */
  writeSheets({ templatePath, outputPath, sheets }: TemplateSheetsRequest): Promise<void> {
    return this.save(templatePath, outputPath, sheets, true);
  }

  private async save(
    templatePath: string,
    outputPath: string,
    sheets: readonly TemplateSheetRows[],
    appendMissingRows: boolean,
  ): Promise<void> {
    const zip = await JSZip.loadAsync(await readFile(templatePath));
    const fail = (detail: string): never => {
      throw new TemplateError(templatePath, detail);
    };

    const stringsXml = (await readText(zip, SHARED_STRINGS)) ?? fail(`no tiene ${SHARED_STRINGS}`);
    const strings = new SharedStrings(stringsXml);

    for (const { sheetName, firstRow, rows } of sheets) {
      const sheetPath =
        (await findSheetPath(zip, sheetName)) ?? fail(`no tiene la hoja "${sheetName}"`);
      const sheetXml = (await readText(zip, sheetPath)) ?? fail(`no se pudo leer ${sheetPath}`);
      const lastRow = firstRow + rows.length - 1;
      const xml =
        writeRows(sheetXml, firstRow, rows, strings, appendMissingRows) ??
        fail(`no tiene filas suficientes (se necesitan hasta la ${lastRow})`);
      zip.file(sheetPath, xml);
    }

    zip.file(SHARED_STRINGS, strings.toXml());
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(
      outputPath,
      await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
    );
  }
}

/**
 * Reemplaza las filas que existen en la hoja y agrega, en orden, las que no existen.
 * Devuelve undefined si faltan filas y no se permite agregarlas.
 */
const writeRows = (
  sheetXml: string,
  firstRow: number,
  rows: readonly Row[],
  strings: SharedStrings,
  appendMissingRows: boolean,
): string | undefined => {
  if (rows.length === 0) return sheetXml;

  const rowsByNumber = new Map(rows.map((row, i) => [firstRow + i, row]));
  const existing = new Set([...sheetXml.matchAll(ROW_PATTERN)].map((m) => Number(m[1])));
  const missing = [...rowsByNumber.keys()].filter((n) => !existing.has(n));
  if (missing.length > 0 && !appendMissingRows) return undefined;
  const columnStyles = parseColumnStyles(sheetXml);
  const newRow = (number: number): string =>
    buildRow(number, '', '', rowsByNumber.get(number) ?? [], strings, columnStyles);

  /** Filas nuevas que van antes de `before` (todas las pendientes si no se indica). */
  const takeMissing = (before = Infinity): string => {
    let xml = '';
    while (missing[0] !== undefined && missing[0] < before) xml += newRow(missing.shift() ?? 0);
    return xml;
  };

  let xml = sheetXml.replace(
    ROW_PATTERN,
    (match, rowNumber: string, attributes: string, cellsXml: string | undefined) => {
      const number = Number(rowNumber);
      const values = rowsByNumber.get(number);
      const row =
        values === undefined
          ? match
          : buildRow(number, attributes, cellsXml ?? '', values, strings, columnStyles);
      return takeMissing(number) + row;
    },
  );
  const rest = takeMissing();
  xml = xml.includes('<sheetData/>')
    ? xml.replace('<sheetData/>', `<sheetData>${rest}</sheetData>`)
    : xml.replace('</sheetData>', `${rest}</sheetData>`);

  return extendDimension(xml, firstRow + rows.length - 1);
};

/** Estilo por defecto de cada columna (índice base 0), según `<cols>`. */
const parseColumnStyles = (sheetXml: string): ((index: number) => string | undefined) => {
  const ranges = [...sheetXml.matchAll(COL_PATTERN)].map((m) => ({
    min: Number(m[1]),
    max: Number(m[2]),
    style: /style="(\d+)"/.exec(m[0])?.[1],
  }));
  return (index) => ranges.find((r) => index + 1 >= r.min && index + 1 <= r.max)?.style;
};

/** Amplía `<dimension ref="A1:P1"/>` para que incluya hasta la fila `lastRow`. */
const extendDimension = (sheetXml: string, lastRow: number): string =>
  sheetXml.replace(
    /<dimension ref="([A-Z]+\d+):([A-Z]+)(\d+)"\/>/,
    (match, start: string, endColumn: string, endRow: string) =>
      Number(endRow) >= lastRow ? match : `<dimension ref="${start}:${endColumn}${lastRow}"/>`,
  );

const readText = async (zip: JSZip, path: string): Promise<string | undefined> =>
  zip.file(path)?.async('string');

/** Resuelve la ruta del XML de la hoja a partir de su nombre (workbook.xml + relaciones). */
const findSheetPath = async (zip: JSZip, sheetName: string): Promise<string | undefined> => {
  const workbook = (await readText(zip, 'xl/workbook.xml')) ?? '';
  const relations = (await readText(zip, 'xl/_rels/workbook.xml.rels')) ?? '';
  const sheet = new RegExp(`<sheet [^>]*name="${escapeRegExp(escapeXml(sheetName))}"[^>]*/>`).exec(
    workbook,
  );
  const relationId = sheet && /r:id="([^"]+)"/.exec(sheet[0])?.[1];
  if (!relationId) return undefined;

  const relation = new RegExp(`<Relationship [^>]*Id="${relationId}"[^>]*/>`).exec(relations);
  const target = relation && /Target="([^"]+)"/.exec(relation[0])?.[1];
  if (!target) return undefined;
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
};

const buildRow = (
  rowNumber: number,
  attributes: string,
  cellsXml: string,
  values: Row,
  strings: SharedStrings,
  columnStyle: (index: number) => string | undefined,
): string => {
  const styles = new Map<string, string | undefined>();
  for (const [, column = '', style] of cellsXml.matchAll(CELL_PATTERN)) styles.set(column, style);

  const columns = new Set([...styles.keys(), ...values.map((_, i) => columnLetter(i))]);
  const cells = [...columns]
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .map((column) => {
      const index = columnIndex(column);
      const style = styles.has(column) ? styles.get(column) : columnStyle(index);
      return buildCell(`${column}${rowNumber}`, style, values[index] ?? null, strings);
    })
    .join('');

  return `<row r="${rowNumber}"${attributes}>${cells}</row>`;
};

const buildCell = (
  ref: string,
  style: string | undefined,
  value: CellValue,
  strings: SharedStrings,
): string => {
  const s = style === undefined ? '' : ` s="${style}"`;
  if (value === null) return `<c r="${ref}"${s}/>`;
  if (typeof value === 'string')
    return `<c r="${ref}"${s} t="s"><v>${strings.indexOf(value)}</v></c>`;
  if (typeof value === 'boolean') return `<c r="${ref}"${s} t="b"><v>${value ? 1 : 0}</v></c>`;
  const number = value instanceof Date ? (value.getTime() - EXCEL_EPOCH) / MS_PER_DAY : value;
  return `<c r="${ref}"${s}><v>${number}</v></c>`;
};

const columnIndex = (letters: string): number => {
  let index = 0;
  for (let i = 0; i < letters.length; i++) index = index * 26 + (letters.charCodeAt(i) - 64);
  return index - 1;
};

/** Agrega textos al final de sharedStrings.xml y actualiza sus contadores. */
class SharedStrings {
  private readonly added: string[] = [];
  private readonly indexes = new Map<string, number>();
  private references = 0;
  private readonly baseCount: number;
  private readonly baseUniqueCount: number;

  constructor(private readonly xml: string) {
    this.baseCount = Number(/count="(\d+)"/.exec(xml)?.[1] ?? 0);
    this.baseUniqueCount = Number(/uniqueCount="(\d+)"/.exec(xml)?.[1] ?? 0);
  }

  indexOf(text: string): number {
    this.references++;
    let index = this.indexes.get(text);
    if (index === undefined) {
      index = this.baseUniqueCount + this.added.length;
      this.indexes.set(text, index);
      this.added.push(`<si><t xml:space="preserve">${escapeXml(text)}</t></si>`);
    }
    return index;
  }

  toXml(): string {
    return this.xml
      .replace(/count="\d+"/, `count="${this.baseCount + this.references}"`)
      .replace(/uniqueCount="\d+"/, `uniqueCount="${this.baseUniqueCount + this.added.length}"`)
      .replace('</sst>', `${this.added.join('')}</sst>`);
  }
}

const escapeXml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
