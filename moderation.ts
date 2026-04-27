import { randomUUID } from "node:crypto";
import { readJson, writeJson } from "./storage.js";
import {
  appendEmployeeNote,
  setEmployeeStatus,
  setEmployeeStrikes,
} from "./employees.js";
import { nowIso } from "./duration.js";
import type { FdfStatus, ModerationKind, ModerationRecord } from "./types.js";

// Individual moderation records live in local JSON so we can support
// /clear, /list, expiry, etc. without polluting the user's spreadsheet
// with extra tabs. The Employee Database row stays the single visible
// source of truth (Notes / Strikes / FDF STATUS columns).

const MOD_FILE = "moderation.json";
const STATUS_FILE = "status.json";

interface ModFile {
  records: ModerationRecord[];
}
interface StatusRecord {
  id: string;
  userId: string;
  username: string;
  status: "Terminated" | "Resigned" | "Resolved";
  reason: string;
  setBy: string;
  setByName: string;
  setAt: string;
  resolvedAt: string | null;
  resolvedBy: string;
}
interface StatusFile {
  records: StatusRecord[];
}

async function readMods(): Promise<ModerationRecord[]> {
  const f = await readJson<ModFile>(MOD_FILE, { records: [] });
  return f.records;
}
async function writeMods(records: ModerationRecord[]): Promise<void> {
  await writeJson<ModFile>(MOD_FILE, { records });
}
async function readStatuses(): Promise<StatusRecord[]> {
  const f = await readJson<StatusFile>(STATUS_FILE, { records: [] });
  return f.records;
}
async function writeStatuses(records: StatusRecord[]): Promise<void> {
  await writeJson<StatusFile>(STATUS_FILE, { records });
}

function fmtKind(kind: ModerationKind): string {
  return kind === "loa" ? "LOA" : kind[0]!.toUpperCase() + kind.slice(1);
}

async function syncStrikeFlag(userId: string): Promise<void> {
  const records = await readMods();
  const hasActiveStrike = records.some(
    (r) => r.userId === userId && r.kind === "strike" && r.status === "Active",
  );
  await setEmployeeStrikes(userId, hasActiveStrike);
}

async function syncStatusColumn(userId: string): Promise<void> {
  const statuses = await readStatuses();
  const active = statuses.find(
    (s) =>
      s.userId === userId &&
      (s.status === "Terminated" || s.status === "Resigned"),
  );
  if (active) {
    await setEmployeeStatus(userId, active.status as FdfStatus);
    return;
  }
  const records = await readMods();
  const hasLOA = records.some(
    (r) => r.userId === userId && r.kind === "loa" && r.status === "Active",
  );
  await setEmployeeStatus(userId, hasLOA ? "LOA" : "Active");
}

export async function addModeration(
  kind: ModerationKind,
  params: {
    userId: string;
    username: string;
    issuedBy: string;
    issuedByName: string;
    reason: string;
    expiresAt: string | null;
  },
): Promise<ModerationRecord> {
  const rec: ModerationRecord = {
    id: randomUUID(),
    kind,
    userId: params.userId,
    username: params.username,
    issuedBy: params.issuedBy,
    issuedByName: params.issuedByName,
    reason: params.reason,
    issuedAt: nowIso(),
    expiresAt: params.expiresAt,
    status: "Active",
    resolvedAt: null,
    resolvedBy: "",
  };
  const all = await readMods();
  all.push(rec);
  await writeMods(all);

  const noteLine =
    `[${rec.issuedAt}] ${fmtKind(kind)} by ${params.issuedByName}: ${params.reason}` +
    (rec.expiresAt ? ` (expires ${rec.expiresAt})` : "");
  await appendEmployeeNote(params.userId, noteLine);

  if (kind === "strike") await syncStrikeFlag(params.userId);
  if (kind === "loa") await syncStatusColumn(params.userId);

  return rec;
}

export async function listActiveForUser(
  userId: string,
): Promise<ModerationRecord[]> {
  const all = await readMods();
  return all.filter((r) => r.userId === userId && r.status === "Active");
}

export async function clearActiveForUser(
  kind: ModerationKind,
  userId: string,
  resolverId: string,
): Promise<number> {
  const all = await readMods();
  let cleared = 0;
  const now = nowIso();
  for (const rec of all) {
    if (
      rec.userId === userId &&
      rec.kind === kind &&
      rec.status === "Active"
    ) {
      rec.status = "Resolved";
      rec.resolvedAt = now;
      rec.resolvedBy = resolverId;
      cleared++;
    }
  }
  if (cleared > 0) {
    await writeMods(all);
    await appendEmployeeNote(
      userId,
      `[${now}] Cleared ${cleared} active ${fmtKind(kind)} record(s)`,
    );
    if (kind === "strike") await syncStrikeFlag(userId);
    if (kind === "loa") await syncStatusColumn(userId);
  }
  return cleared;
}

export async function clearByRecordId(
  recordId: string,
  resolverId: string,
): Promise<{ cleared: boolean; record?: ModerationRecord }> {
  const all = await readMods();
  const rec = all.find((r) => r.id === recordId);
  if (!rec || rec.status !== "Active") return { cleared: false };
  rec.status = "Resolved";
  rec.resolvedAt = nowIso();
  rec.resolvedBy = resolverId;
  await writeMods(all);
  await appendEmployeeNote(
    rec.userId,
    `[${rec.resolvedAt}] Cleared ${fmtKind(rec.kind)} record ${recordId}`,
  );
  if (rec.kind === "strike") await syncStrikeFlag(rec.userId);
  if (rec.kind === "loa") await syncStatusColumn(rec.userId);
  return { cleared: true, record: rec };
}

export async function expireDueRecords(
  now = Date.now(),
): Promise<{ total: number; expiredStrikeUserIds: string[]; loaUsers: string[] }> {
  const all = await readMods();
  const expiredStrikeUserIds: string[] = [];
  const loaUsers = new Set<string>();
  let total = 0;
  for (const rec of all) {
    if (rec.status !== "Active") continue;
    if (!rec.expiresAt) continue;
    const t = new Date(rec.expiresAt).getTime();
    if (Number.isNaN(t) || t > now) continue;
    rec.status = "Expired";
    rec.resolvedAt = new Date(now).toISOString();
    rec.resolvedBy = "system";
    total++;
    if (rec.kind === "strike") expiredStrikeUserIds.push(rec.userId);
    if (rec.kind === "loa") loaUsers.add(rec.userId);
  }
  if (total > 0) {
    await writeMods(all);
    for (const uid of expiredStrikeUserIds) await syncStrikeFlag(uid);
    for (const uid of loaUsers) await syncStatusColumn(uid);
  }
  return {
    total,
    expiredStrikeUserIds,
    loaUsers: Array.from(loaUsers),
  };
}

export async function setMemberStatus(params: {
  userId: string;
  username: string;
  status: "Terminated" | "Resigned";
  reason: string;
  setBy: string;
  setByName: string;
}): Promise<void> {
  const all = await readStatuses();
  const rec: StatusRecord = {
    id: randomUUID(),
    userId: params.userId,
    username: params.username,
    status: params.status,
    reason: params.reason,
    setBy: params.setBy,
    setByName: params.setByName,
    setAt: nowIso(),
    resolvedAt: null,
    resolvedBy: "",
  };
  all.push(rec);
  await writeStatuses(all);

  await appendEmployeeNote(
    params.userId,
    `[${rec.setAt}] ${params.status} by ${params.setByName}: ${params.reason}`,
  );
  await syncStatusColumn(params.userId);
}

export async function getActiveStatusesForUser(userId: string): Promise<
  StatusRecord[]
> {
  const all = await readStatuses();
  return all.filter(
    (s) =>
      s.userId === userId &&
      (s.status === "Terminated" || s.status === "Resigned"),
  );
}

export async function reinstateMember(
  userId: string,
  resolverId: string,
): Promise<number> {
  const all = await readStatuses();
  let cleared = 0;
  const now = nowIso();
  for (const rec of all) {
    if (
      rec.userId === userId &&
      (rec.status === "Terminated" || rec.status === "Resigned")
    ) {
      rec.status = "Resolved";
      rec.resolvedAt = now;
      rec.resolvedBy = resolverId;
      cleared++;
    }
  }
  if (cleared > 0) {
    await writeStatuses(all);
    await syncStatusColumn(userId);
  }
  return cleared;
}
