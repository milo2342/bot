import { readJson, writeJson } from "./storage.js";

const PERMANENT_OWNER_ID = process.env.BOT_OWNER_ID ?? "939620924213309451";
const FILE = "permissions.json";

interface PermsFile {
  owners: string[];
  users: string[];
  roles: string[];
}

export interface PermissionsStore {
  owners: Set<string>;
  allowedUsers: Set<string>;
  allowedRoles: Set<string>;
}

let cache: PermissionsStore | null = null;

async function load(): Promise<PermissionsStore> {
  const data = await readJson<PermsFile>(FILE, {
    owners: [],
    users: [],
    roles: [],
  });
  return {
    owners: new Set([PERMANENT_OWNER_ID, ...data.owners]),
    allowedUsers: new Set(data.users),
    allowedRoles: new Set(data.roles),
  };
}

async function save(store: PermissionsStore): Promise<void> {
  const data: PermsFile = {
    owners: Array.from(store.owners).filter((o) => o !== PERMANENT_OWNER_ID),
    users: Array.from(store.allowedUsers),
    roles: Array.from(store.allowedRoles),
  };
  await writeJson(FILE, data);
}

export async function getPermissions(force = false): Promise<PermissionsStore> {
  if (!force && cache) return cache;
  cache = await load();
  return cache;
}

export function invalidatePermissions(): void {
  cache = null;
}

export async function userHasAccess(
  userId: string,
  roleIds: string[],
): Promise<boolean> {
  const store = await getPermissions();
  if (store.owners.has(userId)) return true;
  if (store.allowedUsers.has(userId)) return true;
  for (const r of roleIds) if (store.allowedRoles.has(r)) return true;
  return false;
}

export async function isOwner(userId: string): Promise<boolean> {
  const store = await getPermissions();
  return store.owners.has(userId);
}

export async function addPermissionEntry(
  type: "owner" | "user" | "role",
  value: string,
): Promise<boolean> {
  const store = await getPermissions(true);
  const set =
    type === "owner"
      ? store.owners
      : type === "user"
        ? store.allowedUsers
        : store.allowedRoles;
  if (set.has(value)) return false;
  set.add(value);
  await save(store);
  invalidatePermissions();
  return true;
}

export async function removePermissionEntry(
  type: "owner" | "user" | "role",
  value: string,
): Promise<boolean> {
  if (type === "owner" && value === PERMANENT_OWNER_ID) return false;
  const store = await getPermissions(true);
  const set =
    type === "owner"
      ? store.owners
      : type === "user"
        ? store.allowedUsers
        : store.allowedRoles;
  if (!set.has(value)) return false;
  set.delete(value);
  await save(store);
  invalidatePermissions();
  return true;
}

export function permanentOwnerId(): string {
  return PERMANENT_OWNER_ID;
}
