import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("clearwarnings")
    .setDescription("Clear all warnings for a user")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    updateGuild(i.guild.id, (d) => {
      delete d.warnings[u.id];
    });
    await i.reply(`Cleared warnings for **${u.tag}**`);
  },
};
export default cmd;
