import http from "node:http";
import type { Client } from "discord.js";
import { getGuild } from "./storage.js";

interface UserPermsResponse {
  discordId: string;
  guildId: string;
  username: string | null;
  nickname: string | null;
  roleIds: string[];
  roleNames: string[];
  permissions: string[];
}

function send(res: http.ServerResponse, code: number, body: unknown) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function authOk(req: http.IncomingMessage, guildId: string): boolean {
  const data = getGuild(guildId);
  const token = data.api.token;
  if (!token) return false;
  const header = req.headers.authorization ?? "";
  return header === `Bearer ${token}`;
}

async function buildUserPerms(
  client: Client,
  guildId: string,
  discordId: string,
): Promise<UserPermsResponse | null> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return null;
  const member = await guild.members.fetch(discordId).catch(() => null);
  if (!member) return null;
  const data = getGuild(guildId);
  const roleIds = [...member.roles.cache.keys()];
  const roleNames = [...member.roles.cache.values()].map((r) => r.name);
  const perms: string[] = [];
  for (const [perm, ids] of Object.entries(data.api.mappings)) {
    if (ids.some((id) => roleIds.includes(id))) perms.push(perm);
  }
  return {
    discordId,
    guildId,
    username: member.user.username,
    nickname: member.nickname,
    roleIds,
    roleNames,
    permissions: perms,
  };
}

export function startApiServer(client: Client) {
  const port = Number(process.env.API_PORT ?? 3001);
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://localhost:${port}`);
      const parts = url.pathname.split("/").filter(Boolean);

      if (parts[0] !== "api") return send(res, 404, { error: "not found" });

      if (parts[1] === "health") {
        return send(res, 200, { ok: true, guilds: client.guilds.cache.size });
      }

      // /api/user/:guildId/:discordId
      if (parts[1] === "user" && parts.length === 4) {
        const [, , guildId, discordId] = parts;
        if (!authOk(req, guildId)) return send(res, 401, { error: "unauthorized" });
        const data = await buildUserPerms(client, guildId, discordId);
        if (!data) return send(res, 404, { error: "user or guild not found" });
        return send(res, 200, data);
      }

      // /api/check/:guildId/:discordId/:permission
      if (parts[1] === "check" && parts.length === 5) {
        const [, , guildId, discordId, permission] = parts;
        if (!authOk(req, guildId)) return send(res, 401, { error: "unauthorized" });
        const data = await buildUserPerms(client, guildId, discordId);
        if (!data) return send(res, 404, { error: "user or guild not found" });
        return send(res, 200, { discordId, permission, allowed: data.permissions.includes(permission) });
      }

      // /api/roles/:guildId — list role mapping config (auth required)
      if (parts[1] === "roles" && parts.length === 3) {
        const guildId = parts[2];
        if (!authOk(req, guildId)) return send(res, 401, { error: "unauthorized" });
        const data = getGuild(guildId);
        return send(res, 200, { mappings: data.api.mappings });
      }

      send(res, 404, { error: "not found" });
    } catch (err) {
      send(res, 500, { error: (err as Error).message });
    }
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`API server listening on http://0.0.0.0:${port}`);
  });
  server.on("error", (err) => console.error("API server error:", err));
  return server;
}
