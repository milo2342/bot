import { EmbedBuilder, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder().setName("serverinfo").setDescription("Show info about this server"),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const g = i.guild;
    const owner = await g.fetchOwner();
    const embed = new EmbedBuilder()
      .setTitle(g.name)
      .setThumbnail(g.iconURL({ size: 256 }))
      .setColor(0x5865f2)
      .addFields(
        { name: "ID", value: g.id, inline: true },
        { name: "Owner", value: owner.user.tag, inline: true },
        { name: "Created", value: time(g.createdAt, "R"), inline: true },
        { name: "Members", value: String(g.memberCount), inline: true },
        { name: "Channels", value: String(g.channels.cache.size), inline: true },
        { name: "Roles", value: String(g.roles.cache.size), inline: true },
        { name: "Boosts", value: String(g.premiumSubscriptionCount ?? 0), inline: true },
      );
    await i.reply({ embeds: [embed] });
  },
};
export default cmd;
