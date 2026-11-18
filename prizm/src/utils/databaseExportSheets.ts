/**
 * Turns an Owner database export into spreadsheet tabs (Excel download), and produces the Google
 * Apps Script the Owner pastes into a private Google Sheet so it refreshes (and re-styles) itself.
 */

import type { DatabaseExport } from '../types/prizm.ts';
import type { XlsxSheet } from './xlsxWriter.ts';

/** "prizm-database-2026-11-18-1430.xlsx" in the viewer's local time. */
export function databaseExportFilename(generatedAt: string): string {
  const d = new Date(generatedAt);
  const valid = Number.isFinite(d.getTime()) ? d : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `prizm-database-${valid.getFullYear()}-${pad(valid.getMonth() + 1)}-${pad(valid.getDate())}-${pad(
    valid.getHours()
  )}${pad(valid.getMinutes())}.xlsx`;
}

/** An "About" tab (when it was made, what was left out, a row count per table), then one tab per table. */
export function databaseExportToSheets(snapshot: DatabaseExport): XlsxSheet[] {
  const tables = Array.isArray(snapshot?.tables) ? snapshot.tables : [];
  const about: XlsxSheet = {
    name: 'About',
    header: false,
    rows: [
      ['Prizm database export'],
      ['Generated (UTC)', snapshot?.generatedAt || ''],
      ['Tables', tables.length],
      [
        'Privacy',
        'Passwords, salts, verification codes, session tokens, billing ids, message contents, key backups and image data are removed. Keep this file private: it contains user emails.',
      ],
      ['Row limit', `Newest ${snapshot?.rowLimit || 0} rows per table`],
      [],
      ['Table', 'Rows in database', 'Rows in this file', 'Complete?'],
      ...tables.map((t) => [t.name, t.totalRows, t.rows.length, t.truncated ? 'No (newest rows only)' : 'Yes']),
    ],
  };
  const tableSheets: XlsxSheet[] = tables.map((t) => ({
    name: t.name,
    header: true,
    rows: [t.columns, ...t.rows],
  }));
  return [about, ...tableSheets];
}

/**
 * Google Apps Script for the Owner's live sheet. The token is NOT in the code: it is read from the
 * script's properties (PRIZM_LIVE_SHEET_TOKEN), so the code can be shown and copied safely.
 *
 * Every refresh also re-applies the Prizm styling (so new rows and new tables are styled too):
 * an About dashboard with links to every tab, purple header rows, soft row banding, readable dates,
 * color swatches in *_hex columns, tidy column widths, and colored tabs in a stable order.
 *
 * Note: the script deliberately avoids backslashes (it lives inside a template literal).
 */
export function buildLiveSheetScript(exportUrl: string): string {
  const url = JSON.stringify(exportUrl);
  return `/**
 * Prizm live database sheet.
 * Pulls a redacted snapshot of the Prizm database into this spreadsheet (one tab per table)
 * and styles it on every refresh.
 *
 * Setup (once):
 *  1. Project Settings (gear icon) > Script properties > Add script property
 *       Property: PRIZM_LIVE_SHEET_TOKEN    Value: your token from Prizm Administrator Tools
 *  2. Run installHourlyRefresh (authorize when Google asks). It refreshes now and then every hour.
 * Keep this spreadsheet private: it contains user emails.
 */
const PRIZM_EXPORT_URL = ${url};

// Prizm palette
const PRIZM = {
  purple: '#8B75C9',
  purpleDark: '#5B4A99',
  purpleSoft: '#F3F0FA',
  ink: '#1F2433',
  muted: '#6B7280',
  line: '#E3E0EC',
  white: '#FFFFFF',
  gold: '#E0AF68',
  goldSoft: '#FBF3E6',
  font: 'Inter',
};
// Tab colors, one per group of tables (by name prefix).
const TAB_COLORS = [
  ['admin', '#C9606E'],
  ['user', '#5F94C9'],
  ['session', '#5F94C9'],
  ['friend', '#C9804F'],
  ['post', '#C9804F'],
  ['comment', '#C9804F'],
  ['dm', '#3FA88A'],
  ['direct', '#3FA88A'],
  ['saved', '#C7A23F'],
  ['daily', '#D9893A'],
  ['badge', '#9B7BD6'],
  ['developer', '#4F7FC9'],
  ['ai', '#9B7BD6'],
];

function refreshPrizmData() {
  const token = PropertiesService.getScriptProperties().getProperty('PRIZM_LIVE_SHEET_TOKEN');
  if (!token) throw new Error('Add the PRIZM_LIVE_SHEET_TOKEN script property first (Project Settings > Script properties).');
  const res = UrlFetchApp.fetch(PRIZM_EXPORT_URL, {
    method: 'get',
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Prizm export failed (' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 200));
  }
  const data = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const about = ss.getSheetByName('About') || ss.insertSheet('About');
  const tables = data.tables.filter(function (t) { return t.columns.length > 0; });
  tables.forEach(function (t) {
    writeTableTab_(ss, t);
  });
  writeAboutTab_(ss, about, data, tables);

  // Stable order: About first, then tables A to Z. Drop the empty default "Sheet1".
  ss.setActiveSheet(about);
  ss.moveActiveSheet(1);
  tables
    .map(function (t) { return t.name; })
    .sort()
    .forEach(function (name, i) {
      const sh = ss.getSheetByName(name);
      if (sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 2); }
    });
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  ss.setActiveSheet(about);
}

/** Text that starts with = + - @ is stored as text, never run as a formula. */
function safeCell_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' && /^[=+@-]/.test(v)) return "'" + v;
  if (typeof v === 'string' && (v.charAt(0) === String.fromCharCode(9) || v.charAt(0) === String.fromCharCode(13))) return "'" + v;
  return v;
}

function isDateColumn_(name) {
  return /(_at|_date|^date)$/.test(name) || name === 'pick_date' || name === 'usage_date';
}

/** ISO date strings become real dates (sortable, shown in this spreadsheet's time zone). */
function toCellValue_(v, isDate) {
  if (isDate && typeof v === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(v)) {
    const d = new Date(v.length === 10 ? v + 'T00:00:00Z' : v);
    if (!isNaN(d.getTime())) return d;
  }
  return safeCell_(v);
}

function tabColor_(name) {
  for (var i = 0; i < TAB_COLORS.length; i++) {
    if (name.indexOf(TAB_COLORS[i][0]) === 0) return TAB_COLORS[i][1];
  }
  return PRIZM.purple;
}

/** Black or white text, whichever reads better on the given #RRGGBB background. */
function textOn_(hex) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111111' : '#FFFFFF';
}

function resetSheet_(sheet) {
  sheet.getBandings().forEach(function (b) { b.remove(); });
  if (sheet.getFilter()) sheet.getFilter().remove();
  sheet.clear();
  sheet.clearConditionalFormatRules();
  sheet.setFrozenRows(0);
  sheet.setFrozenColumns(0);
}

function writeTableTab_(ss, t) {
  const sheet = ss.getSheetByName(t.name) || ss.insertSheet(t.name);
  resetSheet_(sheet);
  const width = t.columns.length;
  const dateCols = t.columns.map(isDateColumn_);
  const values = [t.columns.slice()].concat(t.rows.map(function (r) {
    const out = [];
    for (var c = 0; c < width; c++) out.push(toCellValue_(r[c], dateCols[c]));
    return out;
  }));
  const rowCount = values.length;
  const all = sheet.getRange(1, 1, rowCount, width);
  all.setValues(values);

  // Whole table: Inter, middle-aligned, one line per row.
  all.setFontFamily(PRIZM.font).setFontSize(10).setFontColor(PRIZM.ink)
    .setVerticalAlignment('middle').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);

  // Header: purple bar, white bold text, frozen.
  const header = sheet.getRange(1, 1, 1, width);
  header.setBackground(PRIZM.purple).setFontColor(PRIZM.white).setFontWeight('bold')
    .setFontSize(10).setHorizontalAlignment('left');
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 34);
  if (width > 1 && /(^id$|_id$)/.test(t.columns[0])) sheet.setFrozenColumns(1);

  if (rowCount > 1) {
    const body = sheet.getRange(2, 1, rowCount - 1, width);
    // Soft banding (the header keeps its own purple style).
    const banding = body.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false);
    banding.setFirstRowColor(PRIZM.white).setSecondRowColor(PRIZM.purpleSoft);
    sheet.setRowHeightsForced(2, rowCount - 1, 24);

    t.columns.forEach(function (name, c) {
      const col = sheet.getRange(2, c + 1, rowCount - 1, 1);
      if (dateCols[c]) {
        col.setNumberFormat('yyyy-mm-dd hh:mm').setHorizontalAlignment('left');
      } else if (/(_id$|^id$|^key$)/.test(name)) {
        col.setFontFamily('Roboto Mono').setFontColor(PRIZM.muted).setFontSize(9);
      } else if (/(^|_)(count|total|rank|used|uses|size|amount|price|priority)$/.test(name)) {
        col.setNumberFormat('#,##0').setHorizontalAlignment('right');
      }
      // Color swatches: each #RRGGBB cell is painted its own color.
      if (/(hex|color)$/.test(name)) {
        const vals = col.getValues();
        const bgs = [], fgs = [];
        vals.forEach(function (row) {
          const v = String(row[0] || '');
          const ok = /^#[0-9A-Fa-f]{6}$/.test(v);
          bgs.push([ok ? v : null]);
          fgs.push([ok ? textOn_(v) : PRIZM.ink]);
        });
        col.setBackgrounds(bgs).setFontColors(fgs).setFontFamily('Roboto Mono').setHorizontalAlignment('center');
      }
    });
  } else {
    sheet.getRange(2, 1).setValue('No rows yet').setFontStyle('italic').setFontColor(PRIZM.muted).setFontFamily(PRIZM.font);
  }

  // Filter on the header row, tidy widths (between 80 and 320 px), tab color.
  sheet.getRange(1, 1, Math.max(rowCount, 2), width).createFilter();
  sheet.autoResizeColumns(1, width);
  for (var c = 1; c <= width; c++) {
    const w = sheet.getColumnWidth(c) + 16;
    sheet.setColumnWidth(c, Math.max(80, Math.min(320, w)));
  }
  sheet.setTabColor(tabColor_(t.name));
}

function writeAboutTab_(ss, sheet, data, tables) {
  resetSheet_(sheet);
  sheet.setHiddenGridlines(true);
  sheet.setTabColor(PRIZM.gold);

  sheet.getRange('B2').setValue('Prizm Studios Database')
    .setFontFamily(PRIZM.font).setFontSize(20).setFontWeight('bold').setFontColor(PRIZM.ink);
  sheet.getRange('B3').setValue('Live, redacted copy of the Prizm database. Refreshes every hour. Keep this sheet private: it contains user emails.')
    .setFontFamily(PRIZM.font).setFontSize(10).setFontColor(PRIZM.muted);

  // Summary cards
  const totalRows = tables.reduce(function (n, t) { return n + Number(t.totalRows || 0); }, 0);
  const capped = tables.filter(function (t) { return t.truncated; }).length;
  const cards = [
    ['Last refreshed', new Date(data.generatedAt)],
    ['Tables', tables.length],
    ['Rows in database', totalRows],
    ['Tables capped', capped ? capped + ' (newest ' + data.rowLimit + ' rows)' : 'None'],
  ];
  cards.forEach(function (card, i) {
    const col = 2 + i;
    sheet.getRange(5, col).setValue(card[0])
      .setFontFamily(PRIZM.font).setFontSize(9).setFontWeight('bold').setFontColor(PRIZM.purpleDark)
      .setBackground(PRIZM.purpleSoft);
    const v = sheet.getRange(6, col).setValue(card[1])
      .setFontFamily(PRIZM.font).setFontSize(14).setFontWeight('bold').setFontColor(PRIZM.ink)
      .setBackground(PRIZM.purpleSoft).setHorizontalAlignment('left');
    if (card[1] instanceof Date) v.setNumberFormat('mmm d, yyyy h:mm am/pm');
    else if (typeof card[1] === 'number') v.setNumberFormat('#,##0');
  });
  sheet.getRange(5, 2, 2, cards.length).setBorder(true, true, true, true, true, false, PRIZM.white, SpreadsheetApp.BorderStyle.SOLID_THICK);
  sheet.setRowHeight(5, 26);
  sheet.setRowHeight(6, 34);

  // Table index with links to each tab
  const top = 8;
  const head = sheet.getRange(top, 2, 1, 4);
  head.setValues([['Table', 'Rows in database', 'Rows in this sheet', 'Complete?']])
    .setBackground(PRIZM.purple).setFontColor(PRIZM.white).setFontWeight('bold').setFontFamily(PRIZM.font);
  const sorted = tables.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  if (sorted.length) {
    const rows = sheet.getRange(top + 1, 2, sorted.length, 4);
    rows.setValues(sorted.map(function (t) {
      return [t.name, Number(t.totalRows || 0), t.rows.length, t.truncated ? 'Newest rows only' : 'Yes'];
    })).setFontFamily(PRIZM.font).setFontColor(PRIZM.ink);
    sheet.getRange(top + 1, 3, sorted.length, 2).setNumberFormat('#,##0');
    const links = sorted.map(function (t) {
      const target = ss.getSheetByName(t.name);
      const builder = SpreadsheetApp.newRichTextValue().setText(t.name);
      return [target ? builder.setLinkUrl('#gid=' + target.getSheetId()).build() : builder.build()];
    });
    sheet.getRange(top + 1, 2, sorted.length, 1).setRichTextValues(links);
    const banding = rows.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false);
    banding.setFirstRowColor(PRIZM.white).setSecondRowColor(PRIZM.purpleSoft);
    sorted.forEach(function (t, i) {
      if (t.truncated) sheet.getRange(top + 1 + i, 5).setBackground(PRIZM.goldSoft);
    });
  }
  sheet.setColumnWidth(1, 24);
  sheet.setColumnWidth(2, 220);
  sheet.setColumnWidths(3, 3, 170);
  sheet.setFrozenRows(0);
}

/** Refresh now, then every hour (replaces any earlier schedule). */
function installHourlyRefresh() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'refreshPrizmData') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('refreshPrizmData').timeBased().everyHours(1).create();
  refreshPrizmData();
}

/** Adds a Prizm menu to the spreadsheet. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Prizm')
    .addItem('Refresh now', 'refreshPrizmData')
    .addItem('Refresh every hour', 'installHourlyRefresh')
    .addToUi();
}
`;
}
