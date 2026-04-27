import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { suspiciousAccounts } from "../altDetector.js";

const cmd: Command = {
  category: "Alt Detection",
  data: new SlashCommandBuilder()
    .setName("scanalts")
    .setDescription("Scan the whole server for suspicious / likely-alt accounts")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    await i.deferReply();
    const list = await suspiciousAccounts(i.guild);
    if (!list.length) return void (await i.editReply("No suspicious accounts found."));
    const embed = new EmbedBuilder()
      .setTitle(`Suspicious accounts (${list.length})`)
      .setColor(0xeb459e)
      .setDescription("Showing top 15 by suspicion score");
    for (const r of list.slice(0, 15)) {
      embed.addFields({
        name: `${r.member.user.tag} • ${r.score}`,
        value: r.reasons.map((x) => `• ${x}`).join("\n"),
      });
    }
    await i.editReply({ embeds: [embed] });
  },
};
export default cmd;
