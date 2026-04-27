import { EmbedBuilder, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Show info about a user")
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(false)),
  async execute(i) {
    const u = i.options.getUser("user") ?? i.user;
    const m = i.guild ? await i.guild.members.fetch(u.id).catch(() => null) : null;
    const embed = new EmbedBuilder()
      .setTitle(u.tag)
      .setThumbnail(u.displayAvatarURL({ size: 256 }))
      .setColor(0x5865f2)
      .addFields(
        { name: "ID", value: u.id, inline: true },
        { name: "Bot", value: u.bot ? "Yes" : "No", inline: true },
        { name: "Created", value: time(u.createdAt, "R"), inline: true },
      );
    if (m) {
      embed.addFields(
        { name: "Joined", value: m.joinedAt ? time(m.joinedAt, "R") : "Unknown", inline: true },
        { name: "Nickname", value: m.nickname ?? "—", inline: true },
        {
          name: "Roles",
          value: m.roles.cache.filter((r) => r.id !== i.guild!.id).map((r) => r.toString()).join(" ") || "None",
        },
      );
    }
    await i.reply({ embeds: [embed] });
  },
};
export default cmd;
