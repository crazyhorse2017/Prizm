/**
 * Turns an Owner database export into spreadsheet tabs (Excel download), and produces the Google
 * Apps Script the Owner pastes into a private Google Sheet so it refreshes itself (live sheet).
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
 */
export function buildLiveSheetScript(exportUrl: string): string {
  const url = JSON.stringify(exportUrl);
  return `/**
 * Prizm live database sheet.
 * Pulls a redacted snapshot of the Prizm database into this spreadsheet (one tab per table).
 *
 * Setup (once):
 *  1. Project Settings (gear icon) > Script properties > Add script property
 *       Property: PRIZM_LIVE_SHEET_TOKEN    Value: your token from Prizm Administrator Tools
 *  2. Run installHourlyRefresh (authorize when Google asks). It refreshes now and then every hour.
 * Keep this spreadsheet private: it contains user emails.
 */
const PRIZM_EXPORT_URL = ${url};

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

  const about = [
    ['Prizm live database', ''],
    ['Last refreshed (UTC)', data.generatedAt],
    ['Row limit', 'Newest ' + data.rowLimit + ' rows per table'],
    ['', ''],
    ['Table', 'Rows in database'],
  ].concat(data.tables.map(function (t) { return [t.name, t.totalRows]; }));
  writeTab_(ss, 'About', about, false);

  data.tables.forEach(function (t) {
    if (!t.columns.length) return;
    writeTab_(ss, t.name, [t.columns].concat(t.rows), true);
  });
}

/** Text that starts with = + - @ is stored as text, never run as a formula. */
function safeCell_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' && /^[=+\\-@\\t\\r]/.test(v)) return "'" + v;
  return v;
}

function writeTab_(ss, name, rows, header) {
  const width = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 1);
  const values = rows.map(function (r) {
    const out = r.map(safeCell_);
    while (out.length < width) out.push('');
    return out;
  });
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.clearContents();
  sheet.getRange(1, 1, values.length, width).setValues(values);
  if (header) {
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, width).setFontWeight('bold');
  }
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
