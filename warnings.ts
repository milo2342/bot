import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";
import { getGuild } from "../storage.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("List a user's warnings")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    const list = getGuild(i.guild.id).warnings[u.id] ?? [];
    if (!list.length) return void (await i.reply(`**${u.tag}** has no warnings.`));
    const embed = new EmbedBuilder().setTitle(`Warnings • ${u.tag}`).setColor(0xfee75c);
    list.slice(0, 25).forEach((w, idx) =>
      embed.addFields({ name: `#${idx + 1} • ${time(new Date(w.at), "R")}`, value: `<@${w.mod}> — ${w.reason}` }),
    );
    await i.reply({ embeds: [embed] });
  },
};
export default cmd;
