/**
 * Minimal, dependency-free Excel (.xlsx) writer.
 *
 * An .xlsx file is a ZIP of SpreadsheetML XML parts, so this builds those parts and packs them with
 * zipWriter. Text is written as inline strings (never formulas), so cell values such as "=HYPERLINK(...)"
 * stay plain text. Header rows are bold, frozen, and get an auto-filter. Opens in Excel, Google Sheets,
 * Numbers and LibreOffice.
 */

import { createZip } from './zipWriter.ts';
import type { ZipEntry } from './zipWriter.ts';

export type XlsxCell = string | number | null | undefined;

export interface XlsxSheet {
  /** Tab name (cleaned up to Excel's rules: max 31 chars, no []:*?/\ , unique). */
  name: string;
  rows: XlsxCell[][];
  /** Treat the first row as a header: bold, frozen and filterable. Default true. */
  header?: boolean;
}

/** Excel limits a cell to 32,767 characters. */
const MAX_CELL_CHARS = 32767;
const MAX_SHEET_NAME = 31;

/** Removes characters XML 1.0 can't contain, then escapes markup. */
export function escapeXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 0 -> A, 25 -> Z, 26 -> AA ... */
export function columnLetter(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

/** Sheet names that Excel accepts, unique within the workbook. */
export function cleanSheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((raw, i) => {
    let base = String(raw || '').replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim();
    if (!base || base.toLowerCase() === 'history') base = `Sheet${i + 1}`;
    base = base.slice(0, MAX_SHEET_NAME);
    let name = base;
    let n = 2;
    while (used.has(name.toLowerCase())) {
      const suffix = ` (${n++})`;
      name = base.slice(0, MAX_SHEET_NAME - suffix.length) + suffix;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

function cellXml(ref: string, value: XlsxCell, styleId: number): string {
  const s = styleId ? ` s="${styleId}"` : '';
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `<c r="${ref}"${s}><v>${value}</v></c>` : '';
  }
  let text = String(value);
  if (text.length > MAX_CELL_CHARS) text = text.slice(0, MAX_CELL_CHARS - 1) + '…';
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
}

function sheetXml(sheet: XlsxSheet): string {
  const header = sheet.header !== false;
  const rows = sheet.rows || [];
  const colCount = rows.reduce((max, r) => Math.max(max, r?.length || 0), 0);

  // Column widths from the longest value in the first 200 rows (Excel units ≈ characters).
  const widths: number[] = [];
  for (let c = 0; c < colCount; c++) {
    let longest = 6;
    for (let r = 0; r < Math.min(rows.length, 200); r++) {
      const v = rows[r]?.[c];
      if (v !== null && v !== undefined) longest = Math.max(longest, String(v).length);
    }
    widths.push(Math.min(60, longest + 2));
  }

  const parts: string[] = [];
  parts.push(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
  );
  if (header && rows.length > 0) {
    parts.push(
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    );
  }
  if (colCount > 0) {
    parts.push(
      '<cols>' +
        widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') +
        '</cols>'
    );
  }
  parts.push('<sheetData>');
  rows.forEach((row, r) => {
    const styleId = header && r === 0 ? 1 : 0;
    const cells = (row || []).map((v, c) => cellXml(`${columnLetter(c)}${r + 1}`, v, styleId)).join('');
    parts.push(`<row r="${r + 1}">${cells}</row>`);
  });
  parts.push('</sheetData>');
  if (header && rows.length > 1 && colCount > 0) {
    parts.push(`<autoFilter ref="A1:${columnLetter(colCount - 1)}${rows.length}"/>`);
  }
  parts.push('</worksheet>');
  return parts.join('');
}

/** Builds the .xlsx file bytes. */
export function createXlsx(sheets: XlsxSheet[], modified: Date = new Date()): Uint8Array {
  const list = sheets.length ? sheets : [{ name: 'Sheet1', rows: [] }];
  const names = cleanSheetNames(list.map((s) => s.name));

  const entries: ZipEntry[] = [
    {
      name: '[Content_Types].xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        list
          .map(
            (_, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
          )
          .join('') +
        '</Types>',
    },
    {
      name: '_rels/.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        names.map((n, i) => `<sheet name="${escapeXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
        '</sheets>' +
        // Auto-filter ranges need a hidden defined name per sheet for Excel to keep them.
        '<definedNames>' +
        list
          .map((s, i) => {
            const rows = s.rows || [];
            const cols = rows.reduce((m, r) => Math.max(m, r?.length || 0), 0);
            if (s.header === false || rows.length < 2 || cols === 0) return '';
            const quoted = `'${names[i].replace(/'/g, "''")}'`;
            return `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${escapeXml(
              `${quoted}!$A$1:$${columnLetter(cols - 1)}$${rows.length}`
            )}</definedName>`;
          })
          .join('') +
        '</definedNames>' +
        '</workbook>',
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        list
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
          )
          .join('') +
        `<Relationship Id="rId${list.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>',
    },
    {
      name: 'xl/styles.xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFE9E4F7"/><bgColor indexed="64"/></patternFill></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>',
    },
    ...list.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content: sheetXml(s) })),
  ];

  return createZip(entries, modified);
}

/** Triggers a browser download of an .xlsx built with createXlsx. */
export function downloadXlsxFile(filename: string, sheets: XlsxSheet[]): boolean {
  if (typeof document === 'undefined') return false;
  const bytes = createXlsx(sheets);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
