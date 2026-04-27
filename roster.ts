import { readRange, writeCell } from "./sheets.js";
import { ROSTER_COLS, ROSTER_NUM_COLS, SHEET_TABS } from "./types.js";

export interface RosterSlot {
  rowNumber: number;
  callsign: string;
  discordId: string;
  rank: string;
}

async function readRoster(tab: string): Promise<RosterSlot[]> {
  const { rows, firstRow } = await readRange(tab, 1, ROSTER_NUM_COLS);
  const slots: RosterSlot[] = [];
  rows.forEach((row, idx) => {
    const callsign = (row[ROSTER_COLS.callsign - 1] ?? "").trim();
    const discordId = (row[ROSTER_COLS.discordId - 1] ?? "").trim();
    const rank = (row[ROSTER_COLS.rank - 1] ?? "").trim();
    // We only consider rows that look like roster slots — they must have a rank
    // and a callsign (or already a discord id). This skips header rows like
    // "HIGH COMMAND" which have rank empty.
    if (!rank) return;
    if (!callsign && !discordId) return;
    slots.push({ rowNumber: firstRow + idx, callsign, discordId, rank });
  });
  return slots;
}

/**
 * Find the next slot in FDF | Roster matching the given rank where DISCORD ID
 * is empty. Case-insensitive rank match. Returns null if every slot for that
 * rank is already filled.
 */
export async function findOpenSlotForRank(
  rank: string,
): Promise<RosterSlot | null> {
  const slots = await readRoster(SHEET_TABS.roster);
  const target = rank.toLowerCase();
  return (
    slots.find(
      (s) => s.rank.toLowerCase() === target && s.discordId.length === 0,
    ) ?? null
  );
}

export async function findRosterRowByDiscordId(
  discordId: string,
): Promise<RosterSlot | null> {
  const slots = await readRoster(SHEET_TABS.roster);
  return slots.find((s) => s.discordId === discordId) ?? null;
}

/** Stamp ONLY the Discord ID into a roster row (per user request). */
export async function stampDiscordId(
  rowNumber: number,
  discordId: string,
): Promise<void> {
  await writeCell(SHEET_TABS.roster, rowNumber, ROSTER_COLS.discordId, discordId);
}

/** Clear the Discord ID cell on a roster row (used when a member is removed). */
export async function clearDiscordId(rowNumber: number): Promise<void> {
  await writeCell(SHEET_TABS.roster, rowNumber, ROSTER_COLS.discordId, "");
}
