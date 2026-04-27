import { readRange, writeCell, writeRowSegment } from "./sheets.js";
import {
  EMP_COLS,
  EMP_HEADER_ROW,
  EMP_NUM_COLS,
  SHEET_TABS,
  type FdfStatus,
} from "./types.js";
import { todayMDY } from "./duration.js";

export interface EmployeeRow {
  rowNumber: number;
  callsign: string;
  discordId: string;
  name: string;
  rank: string;
  fdfStatus: string;
  region: string;
  dateHired: string;
  timeInDept: string;
  movementDate: string;
  timeInRank: string;
  notes: string;
  strikes: string;
}

function rowToEmp(row: string[], rowNumber: number): EmployeeRow {
  return {
    rowNumber,
    callsign: row[EMP_COLS.callsign - 1] ?? "",
    discordId: row[EMP_COLS.discordId - 1] ?? "",
    name: row[EMP_COLS.name - 1] ?? "",
    rank: row[EMP_COLS.rank - 1] ?? "",
    fdfStatus: row[EMP_COLS.fdfStatus - 1] ?? "",
    region: row[EMP_COLS.region - 1] ?? "",
    dateHired: row[EMP_COLS.dateHired - 1] ?? "",
    timeInDept: row[EMP_COLS.timeInDept - 1] ?? "",
    movementDate: row[EMP_COLS.movementDate - 1] ?? "",
    timeInRank: row[EMP_COLS.timeInRank - 1] ?? "",
    notes: row[EMP_COLS.notes - 1] ?? "",
    strikes: row[EMP_COLS.strikes - 1] ?? "",
  };
}

/** Read every populated employee row (where Discord ID OR Name is filled). */
export async function listEmployees(): Promise<EmployeeRow[]> {
  const { rows, firstRow } = await readRange(
    SHEET_TABS.employeeDb,
    EMP_HEADER_ROW + 1,
    EMP_NUM_COLS,
  );
  const out: EmployeeRow[] = [];
  rows.forEach((row, idx) => {
    const rowNumber = firstRow + idx;
    const emp = rowToEmp(row, rowNumber);
    if (emp.discordId || emp.name) out.push(emp);
  });
  return out;
}

export async function findEmployeeByDiscordId(
  discordId: string,
): Promise<EmployeeRow | null> {
  const all = await listEmployees();
  return all.find((e) => e.discordId === discordId) ?? null;
}

/** Find first row at/after the data start with no Discord ID and no Name. */
async function findFirstOpenRow(): Promise<number> {
  const { rows, firstRow } = await readRange(
    SHEET_TABS.employeeDb,
    EMP_HEADER_ROW + 1,
    EMP_NUM_COLS,
  );
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    const did = (r[EMP_COLS.discordId - 1] ?? "").trim();
    const name = (r[EMP_COLS.name - 1] ?? "").trim();
    if (!did && !name) return firstRow + i;
  }
  // No empty row found inside the existing block — append at the end.
  return firstRow + rows.length;
}

export interface AddEmployeeInput {
  discordId: string;
  name: string;
  region: string;
  rank: string;
  callsign: string; // pulled from the FDF | Roster slot we just claimed
  dateHired?: string; // MM/DD/YYYY, defaults to today
  movementDate?: string; // MM/DD/YYYY, defaults to today
}

export interface AddEmployeeResult {
  rowNumber: number;
  updated: boolean; // true if we wrote into an existing row for this user
}

/**
 * Write a new member to Employee Database. If they already exist (by Discord ID),
 * the existing row is updated instead of creating a new one.
 */
export async function addOrUpdateEmployee(
  input: AddEmployeeInput,
): Promise<AddEmployeeResult> {
  const dateHired = input.dateHired || todayMDY();
  const movementDate = input.movementDate || todayMDY();

  const existing = await findEmployeeByDiscordId(input.discordId);
  const rowNumber = existing ? existing.rowNumber : await findFirstOpenRow();

  // Write columns A..L in one shot.
  const values: (string | number | null)[] = [
    input.callsign, // A CALLSIGN
    input.discordId, // B DISCORD ID
    input.name, // C NAME
    input.rank, // D RANK
    "Active", // E FDF STATUS
    input.region, // F REGION/TIMEZONE
    dateHired, // G DATE HIRED
    "", // H TIME IN DEPT (left for sheet formula)
    movementDate, // I MOVEMENT DATE
    "", // J TIME IN RANK (left for sheet formula)
    "", // K NOTES (filled by /strike, /warn, etc.)
    "FALSE", // L Strikes (checkbox)
  ];
  await writeRowSegment(SHEET_TABS.employeeDb, rowNumber, 1, values);

  return { rowNumber, updated: Boolean(existing) };
}

export async function setEmployeeStatus(
  discordId: string,
  status: FdfStatus,
): Promise<boolean> {
  const emp = await findEmployeeByDiscordId(discordId);
  if (!emp) return false;
  await writeCell(SHEET_TABS.employeeDb, emp.rowNumber, EMP_COLS.fdfStatus, status);
  return true;
}

/** Update rank, callsign, and movement date together (used by /move). */
export async function setEmployeeRankAndCallsign(
  discordId: string,
  rank: string,
  callsign: string,
  movementDate: string,
): Promise<boolean> {
  const emp = await findEmployeeByDiscordId(discordId);
  if (!emp) return false;
  await writeCell(SHEET_TABS.employeeDb, emp.rowNumber, EMP_COLS.callsign, callsign);
  await writeCell(SHEET_TABS.employeeDb, emp.rowNumber, EMP_COLS.rank, rank);
  await writeCell(
    SHEET_TABS.employeeDb,
    emp.rowNumber,
    EMP_COLS.movementDate,
    movementDate,
  );
  return true;
}

export async function setEmployeeStrikes(
  discordId: string,
  hasStrikes: boolean,
): Promise<boolean> {
  const emp = await findEmployeeByDiscordId(discordId);
  if (!emp) return false;
  await writeCell(
    SHEET_TABS.employeeDb,
    emp.rowNumber,
    EMP_COLS.strikes,
    hasStrikes ? "TRUE" : "FALSE",
  );
  return true;
}

/** Append a single line to the Notes column (column K). */
export async function appendEmployeeNote(
  discordId: string,
  line: string,
): Promise<boolean> {
  const emp = await findEmployeeByDiscordId(discordId);
  if (!emp) return false;
  const existing = emp.notes.trim();
  const next = existing.length > 0 ? `${existing}\n${line}` : line;
  await writeCell(SHEET_TABS.employeeDb, emp.rowNumber, EMP_COLS.notes, next);
  return true;
}
