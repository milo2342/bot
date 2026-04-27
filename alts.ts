import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { findAlts } from "../altDetector.js";

const cmd: Command = {
  category: "Alt Detection",
  data: new SlashCommandBuilder()
    .setName("alts")
    .setDescription("Find potential alt accounts of a user")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName("user").setDescription("Target").setRequired(true)),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    await i.deferReply();
    const u = i.options.getUser("user", true);
    const m = await i.guild.members.fetch(u.id);
    const results = await findAlts(m, i.guild);
    if (!results.length) return void (await i.editReply(`No likely alts detected for **${u.tag}**.`));
    const embed = new EmbedBuilder()
      .setTitle(`Possible alts of ${u.tag}`)
      .setColor(0xeb459e)
      .setDescription(`Top ${Math.min(10, results.length)} matches`);
    for (const r of results.slice(0, 10)) {
      embed.addFields({
        name: `${r.member.user.tag} • ${r.score}/100`,
        value: r.reasons.map((x) => `• ${x}`).join("\n"),
      });
    }
    await i.editReply({ embeds: [embed] });
  },
};
export default cmd;
