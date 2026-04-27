import { google, type sheets_v4 } from "googleapis";
import { logger } from "../logger.js";

let sheetsClient: sheets_v4.Sheets | null = null;
let spreadsheetId: string | null = null;

function getSpreadsheetId(): string {
  const raw = process.env.SPREADSHEET_ID;
  if (!raw) throw new Error("SPREADSHEET_ID environment variable is not set");
  const value = raw.trim();
  const urlMatch = value.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) return urlMatch[1];
  return value;
}

function loadServiceAccount(): Record<string, unknown> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw)
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON environment variable is not set");

  let value = raw.trim();
  if (
    (value.startsWith("'") && value.endsWith("'")) ||
    (value.startsWith('"') && value.endsWith('"') && !value.startsWith('"{'))
  ) {
    value = value.slice(1, -1);
  }

  const tryParse = (s: string): Record<string, unknown> | null => {
    try {
      return JSON.parse(s) as Record<string, unknown>;
    } catch {
      return null;
    }
  };

  let parsed = tryParse(value) ?? tryParse(value.replace(/\r\n/g, "\n"));
  if (parsed) return parsed;

  let parseError = "";
  try {
    JSON.parse(value);
  } catch (e) {
    parseError = e instanceof Error ? e.message : String(e);
  }
  throw new Error(
    `GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON. Length=${value.length}. Parse error: ${parseError}`,
  );
}

export async function getSheets(): Promise<sheets_v4.Sheets> {
  if (sheetsClient) return sheetsClient;
  const credentials = loadServiceAccount();
  const auth = new google.auth.GoogleAuth({
    credentials: credentials as Record<string, string>,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  sheetsClient = google.sheets({ version: "v4", auth });
  spreadsheetId = getSpreadsheetId();
  return sheetsClient;
}

export function getSpreadsheetIdCached(): string {
  if (!spreadsheetId) spreadsheetId = getSpreadsheetId();
  return spreadsheetId;
}

export function columnLetter(n: number): string {
  let result = "";
  let value = n;
  while (value > 0) {
    const rem = (value - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function quoteTab(tab: string): string {
  if (/[| !@#$%^&*()\-+={}\[\]:;'"<>,?/]/.test(tab)) {
    return `'${tab.replace(/'/g, "''")}'`;
  }
  return tab;
}

/** Verify the 5 expected tabs exist. NEVER creates tabs. */
export async function verifyTabsExist(expected: string[]): Promise<void> {
  const sheets = await getSheets();
  const sheetId = getSpreadsheetIdCached();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: sheetId });
  const existing = new Set(
    (meta.data.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)),
  );
  const missing = expected.filter((t) => !existing.has(t));
  if (missing.length > 0) {
    throw new Error(
      `Spreadsheet is missing required tabs: ${missing.join(", ")}. ` +
        `This bot ONLY reads/writes tabs that already exist; please create them first.`,
    );
  }
  logger.info({ tabs: expected }, "Verified all required sheet tabs exist");
}

/** Read a rectangular range as 2D string array, padded to numColumns wide. */
export async function readRange(
  tab: string,
  startRow: number,
  numColumns: number,
): Promise<{ rows: string[][]; firstRow: number }> {
  const sheets = await getSheets();
  const sheetId = getSpreadsheetIdCached();
  const range = `${quoteTab(tab)}!A${startRow}:${columnLetter(numColumns)}`;
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range,
  });
  const values = res.data.values ?? [];
  const rows = values.map((row) => {
    const padded = [...row];
    while (padded.length < numColumns) padded.push("");
    return padded.map((c) => (c == null ? "" : String(c)));
  });
  return { rows, firstRow: startRow };
}

/** Write a single cell. */
export async function writeCell(
  tab: string,
  row: number,
  column: number,
  value: string | number | boolean | null,
): Promise<void> {
  const sheets = await getSheets();
  const sheetId = getSpreadsheetIdCached();
  const cell = `${quoteTab(tab)}!${columnLetter(column)}${row}`;
  const out = value == null ? "" : String(value);
  await sheets.spreadsheets.values.update({
    spreadsheetId: sheetId,
    range: cell,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[out]] },
  });
}

/** Write a contiguous row segment starting at startColumn. */
export async function writeRowSegment(
  tab: string,
  row: number,
  startColumn: number,
  values: (string | number | boolean | null)[],
): Promise<void> {
  if (values.length === 0) return;
  const sheets = await getSheets();
  const sheetId = getSpreadsheetIdCached();
  const startLetter = columnLetter(startColumn);
  const endLetter = columnLetter(startColumn + values.length - 1);
  const range = `${quoteTab(tab)}!${startLetter}${row}:${endLetter}${row}`;
  await sheets.spreadsheets.values.update({
    spreadsheetId: sheetId,
    range,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [values.map((v) => (v == null ? "" : String(v)))],
    },
  });
}
