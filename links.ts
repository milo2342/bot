import { ChannelType, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Links",
  data: new SlashCommandBuilder()
    .setName("links")
    .setDescription("Collected links from this server")
    .addSubcommand((s) =>
      s.setName("recent").setDescription("Show recently posted links")
        .addIntegerOption((o) => o.setName("count").setDescription("How many (default 10)").setMinValue(1).setMaxValue(25)),
    )
    .addSubcommand((s) =>
      s.setName("scan").setDescription("Scan a channel's history for links")
        .addChannelOption((o) => o.setName("channel").setDescription("Channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addIntegerOption((o) => o.setName("limit").setDescription("Messages to scan (max 500)").setMinValue(10).setMaxValue(500)),
    )
    .addSubcommand((s) =>
      s.setName("from").setDescription("Show links posted by a specific user")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
    )
    .addSubcommand((s) => s.setName("clear").setDescription("Clear stored links (admin)"))
    .setDefaultMemberPermissions(null),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();

    if (sub === "recent") {
      const n = i.options.getInteger("count") ?? 10;
      const list = getGuild(i.guild.id).links.slice(0, n);
      if (!list.length) return void (await i.reply("No links recorded yet."));
      const desc = list.map((l) => `• [link](${l.url}) — <@${l.user}> in <#${l.channel}> ${time(new Date(l.at), "R")}`).join("\n");
      return void (await i.reply({ embeds: [new EmbedBuilder().setTitle("Recent Links").setDescription(desc).setColor(0x5865f2)] }));
    }

    if (sub === "from") {
      const u = i.options.getUser("user", true);
      const list = getGuild(i.guild.id).links.filter((l) => l.user === u.id).slice(0, 20);
      if (!list.length) return void (await i.reply(`No links recorded for **${u.tag}**.`));
      const desc = list.map((l) => `• [link](${l.url}) in <#${l.channel}> ${time(new Date(l.at), "R")}`).join("\n");
      return void (await i.reply({ embeds: [new EmbedBuilder().setTitle(`Links from ${u.tag}`).setDescription(desc).setColor(0x5865f2)] }));
    }

    if (sub === "scan") {
      if (!i.memberPermissions?.has(PermissionFlagsBits.ManageMessages))
        return void (await i.reply({ content: "Need Manage Messages.", ephemeral: true }));
      const ch = i.options.getChannel("channel", true) as unknown as { messages: { fetch: (o: object) => Promise<Map<string, { content: string; author: { id: string }; createdTimestamp: number }>> } };
      const limit = i.options.getInteger("limit") ?? 100;
      await i.deferReply();
      const URL_RE = /https?:\/\/[^\s<>"']+/gi;
      const found: { url: string; user: string; at: number }[] = [];
      let lastId: string | undefined;
      let scanned = 0;
      while (scanned < limit) {
        const batch = await ch.messages.fetch({ limit: Math.min(100, limit - scanned), before: lastId });
        if (!batch.size) break;
        for (const msg of batch.values()) {
          const matches = msg.content.match(URL_RE);
          if (matches) for (const u of matches) found.push({ url: u, user: msg.author.id, at: msg.createdTimestamp });
          lastId = msg.id;
        }
        scanned += batch.size;
        if (batch.size < 100) break;
      }
      if (!found.length) return void (await i.editReply(`Scanned ${scanned} messages, no links.`));
      const top = found.slice(0, 25);
      const desc = top.map((l) => `• [link](${l.url}) — <@${l.user}> ${time(new Date(l.at), "R")}`).join("\n");
      return void (await i.editReply({
        content: `Found ${found.length} link(s) in ${scanned} messages.`,
        embeds: [new EmbedBuilder().setTitle("Scanned Links").setDescription(desc).setColor(0x5865f2)],
      }));
    }

    if (sub === "clear") {
      if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))
        return void (await i.reply({ content: "Need Manage Server.", ephemeral: true }));
      updateGuild(i.guild.id, (d) => { d.links = []; });
      return void (await i.reply("Cleared stored links."));
    }
  },
};
export default cmd;
