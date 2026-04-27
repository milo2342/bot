import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("purge")
    .setDescription("Delete recent messages")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) => o.setName("count").setDescription("How many (1-100)").setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption((o) => o.setName("user").setDescription("Only from this user")),
  async execute(i) {
    if (!i.channel || i.channel.type !== ChannelType.GuildText)
      return void (await i.reply({ content: "Text channel only.", ephemeral: true }));
    const n = i.options.getInteger("count", true);
    const u = i.options.getUser("user");
    await i.deferReply({ ephemeral: true });
    const fetched = await i.channel.messages.fetch({ limit: 100 });
    const target = u ? fetched.filter((m) => m.author.id === u.id).first(n) : fetched.first(n);
    const arr = Array.isArray(target) ? target : [target].filter(Boolean);
    const deleted = await i.channel.bulkDelete(arr, true);
    await i.editReply(`Deleted ${deleted.size} messages.`);
  },
};
export default cmd;
