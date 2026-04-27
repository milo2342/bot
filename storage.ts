import fs from "node:fs";
import path from "node:path";

const DATA_DIR =
  process.env.DATA_DIR ?? path.resolve(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

interface GuildData {
  rules: string[];
  warnings: Record<string, { reason: string; mod: string; at: number }[]>;
  links: { url: string; user: string; channel: string; at: number }[];
  welcomeChannel?: string;
  welcomeMessage?: string;
  goodbyeChannel?: string;
  goodbyeMessage?: string;
  logChannel?: string;
  autorole?: string;
  reminders: { id: string; user: string; channel: string; text: string; at: number }[];
  changelog: { version: string; notes: string; at: number }[];
  notes: Record<string, string>;
  tickets: {
    categoryId?: string;
    supportRoleId?: string;
    logChannelId?: string;
    counter: number;
    open: Record<string, { ownerId: string; createdAt: number; type: string }>;
  };
  api: {
    token?: string;
    mappings: Record<string, string[]>; // permission name -> role IDs
  };
}

const defaults: GuildData = {
  rules: [],
  warnings: {},
  links: [],
  reminders: [],
  changelog: [],
  notes: {},
  tickets: { counter: 0, open: {} },
  api: { mappings: {} },
};

const cache = new Map<string, GuildData>();

function file(guildId: string) {
  return path.join(DATA_DIR, `${guildId}.json`);
}

export function getGuild(guildId: string): GuildData {
  if (cache.has(guildId)) return cache.get(guildId)!;
  const f = file(guildId);
  let data: GuildData;
  if (fs.existsSync(f)) {
    try {
      data = { ...defaults, ...JSON.parse(fs.readFileSync(f, "utf8")) };
    } catch {
      data = structuredClone(defaults);
    }
  } else {
    data = structuredClone(defaults);
  }
  cache.set(guildId, data);
  return data;
}

export function saveGuild(guildId: string) {
  const data = cache.get(guildId);
  if (!data) return;
  fs.writeFileSync(file(guildId), JSON.stringify(data, null, 2));
}

export function updateGuild(guildId: string, fn: (d: GuildData) => void) {
  const data = getGuild(guildId);
  fn(data);
  saveGuild(guildId);
}
