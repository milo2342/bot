import {
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import crypto from "node:crypto";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("api")
    .setDescription("Link Discord roles to FiveM in-game permissions via the bot's HTTP API")
    .addSubcommand((s) =>
      s
        .setName("map")
        .setDescription("Link a role to an in-game permission name")
        .addStringOption((o) =>
          o.setName("permission").setDescription("Permission name (e.g. police.chief, admin, ems)").setRequired(true),
        )
        .addRoleOption((o) =>
          o.setName("role").setDescription("Role that grants this permission").setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("unmap")
        .setDescription("Remove a role from a permission")
        .addStringOption((o) =>
          o.setName("permission").setDescription("Permission name").setRequired(true),
        )
        .addRoleOption((o) => o.setName("role").setDescription("Role to remove").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("list").setDescription("Show all role-to-permission mappings"),
    )
    .addSubcommand((s) =>
      s.setName("token").setDescription("Generate or regenerate the API token your FiveM script uses"),
    )
    .addSubcommand((s) =>
      s
        .setName("check")
        .setDescription("Check what permissions a user currently has from their roles")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("info").setDescription("Show the API endpoint URLs and a FiveM Lua snippet"),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", flags: 64 }));
    const sub = i.options.getSubcommand();
    const data = getGuild(i.guild.id);

    if (sub === "map") {
      const perm = i.options.getString("permission", true).toLowerCase();
      const role = i.options.getRole("role", true);
      updateGuild(i.guild.id, (d) => {
        d.api.mappings[perm] = d.api.mappings[perm] ?? [];
        if (!d.api.mappings[perm].includes(role.id)) d.api.mappings[perm].push(role.id);
      });
      return void (await i.reply({
        content: `✅ Linked <@&${role.id}> → permission \`${perm}\`.`,
        flags: 64,
      }));
    }

    if (sub === "unmap") {
      const perm = i.options.getString("permission", true).toLowerCase();
      const role = i.options.getRole("role", true);
      updateGuild(i.guild.id, (d) => {
        if (d.api.mappings[perm]) {
          d.api.mappings[perm] = d.api.mappings[perm].filter((id) => id !== role.id);
          if (d.api.mappings[perm].length === 0) delete d.api.mappings[perm];
        }
      });
      return void (await i.reply({
        content: `🗑️ Removed <@&${role.id}> from permission \`${perm}\`.`,
        flags: 64,
      }));
    }

    if (sub === "list") {
      const entries = Object.entries(data.api.mappings);
      if (entries.length === 0) {
        return void (await i.reply({
          content: "No mappings yet. Use `/api map` to link a role to a permission.",
          flags: 64,
        }));
      }
      const lines = entries
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([perm, ids]) => `• \`${perm}\` → ${ids.map((id) => `<@&${id}>`).join(", ")}`);
      const embed = new EmbedBuilder()
        .setTitle("FiveM Role → Permission Mappings")
        .setDescription(lines.join("\n").slice(0, 4000))
        .setColor(0x5865f2);
      return void (await i.reply({ embeds: [embed], flags: 64 }));
    }

    if (sub === "token") {
      const newToken = crypto.randomBytes(24).toString("hex");
      updateGuild(i.guild.id, (d) => {
        d.api.token = newToken;
      });
      return void (await i.reply({
        content:
          `🔑 New API token generated. Put this in your FiveM script's config.\n` +
          `\`\`\`\n${newToken}\n\`\`\`\n` +
          `Old tokens (if any) are now invalid. Don't share this.`,
        flags: 64,
      }));
    }

    if (sub === "check") {
      const u = i.options.getUser("user", true);
      const m = await i.guild.members.fetch(u.id).catch(() => null);
      if (!m) return void (await i.reply({ content: `${u.tag} is not in this server.`, flags: 64 }));
      const roleIds = [...m.roles.cache.keys()];
      const perms: string[] = [];
      for (const [perm, ids] of Object.entries(data.api.mappings)) {
        if (ids.some((id) => roleIds.includes(id))) perms.push(perm);
      }
      const embed = new EmbedBuilder()
        .setTitle(`Permissions for ${u.tag}`)
        .setDescription(perms.length ? perms.map((p) => `• \`${p}\``).join("\n") : "*(no mapped permissions)*")
        .setColor(perms.length ? 0x57f287 : 0x99aab5)
        .setFooter({ text: `Discord ID: ${u.id}` });
      return void (await i.reply({ embeds: [embed], flags: 64 }));
    }

    if (sub === "info") {
      const port = process.env.API_PORT ?? "3001";
      const host = process.env.API_PUBLIC_HOST ?? `http://YOUR-BOT-HOST:${port}`;
      const tokenLine = data.api.token
        ? "✅ Token is set — share with your FiveM script via config."
        : "⚠️ No token yet — run `/api token` to generate one.";
      const lua = [
        "-- FiveM (server-side) Lua: check a player's Discord permission",
        "local DISCORD_API = '" + host + "'",
        "local API_TOKEN   = 'YOUR_TOKEN_HERE'",
        "local GUILD_ID    = '" + i.guild.id + "'",
        "",
        "function HasDiscordPerm(discordId, permission, cb)",
        "  PerformHttpRequest(",
        "    DISCORD_API .. '/api/check/' .. GUILD_ID .. '/' .. discordId .. '/' .. permission,",
        "    function(code, body)",
        "      if code ~= 200 then cb(false) return end",
        "      local ok = body:find('\"allowed\":true') ~= nil",
        "      cb(ok)",
        "    end,",
        "    'GET',",
        "    '',",
        "    { ['Authorization'] = 'Bearer ' .. API_TOKEN }",
        "  )",
        "end",
      ].join("\n");

      const embed = new EmbedBuilder()
        .setTitle("FiveM ↔ Discord API")
        .setColor(0x5865f2)
        .setDescription(
          [
            tokenLine,
            "",
            "**Endpoints** (require `Authorization: Bearer <token>`):",
            `• \`GET ${host}/api/user/${i.guild.id}/<discordId>\` → roles + permissions`,
            `• \`GET ${host}/api/check/${i.guild.id}/<discordId>/<permission>\` → \`{ allowed: true|false }\``,
            `• \`GET ${host}/api/roles/${i.guild.id}\` → all mappings`,
            `• \`GET ${host}/api/health\` → no auth, health check`,
            "",
            "Set `API_PORT` and `API_PUBLIC_HOST` env vars on your bot host so this URL is correct.",
          ].join("\n"),
        )
        .addFields({ name: "FiveM Lua snippet", value: "```lua\n" + lua.slice(0, 1000) + "\n```" });

      return void (await i.reply({ embeds: [embed], flags: 64 }));
    }
  },
};

export default cmd;
