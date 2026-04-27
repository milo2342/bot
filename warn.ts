import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a user")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true))
    .addStringOption((o) => o.setName("reason").setDescription("Reason").setRequired(true)),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    const reason = i.options.getString("reason", true);
    let count = 0;
    updateGuild(i.guild.id, (d) => {
      (d.warnings[u.id] ||= []).push({ reason, mod: i.user.id, at: Date.now() });
      count = d.warnings[u.id].length;
    });
    await i.reply(`Warned **${u.tag}** • ${reason} (total: ${count})`);
  },
};
export default cmd;
