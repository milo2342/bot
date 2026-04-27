import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Lock the current channel (deny @everyone send)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(i) {
    if (!i.guild || !i.channel || i.channel.type !== ChannelType.GuildText)
      return void (await i.reply({ content: "Text channel only.", ephemeral: true }));
    await i.channel.permissionOverwrites.edit(i.guild.roles.everyone, { SendMessages: false });
    await i.reply("Channel locked.");
  },
};
export default cmd;
