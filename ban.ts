import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a user")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true))
    .addStringOption((o) => o.setName("reason").setDescription("Reason"))
    .addIntegerOption((o) =>
      o.setName("delete_days").setDescription("Days of msgs to delete (0-7)").setMinValue(0).setMaxValue(7),
    ),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    const reason = i.options.getString("reason") ?? "No reason";
    const days = i.options.getInteger("delete_days") ?? 0;
    await i.guild.members.ban(u.id, { reason, deleteMessageSeconds: days * 86400 });
    await i.reply(`Banned **${u.tag}** • ${reason}`);
  },
};
export default cmd;
