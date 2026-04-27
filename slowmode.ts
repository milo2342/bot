import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Set channel slowmode in seconds (0 = off)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption((o) => o.setName("seconds").setDescription("0-21600").setRequired(true).setMinValue(0).setMaxValue(21600)),
  async execute(i) {
    if (!i.channel || i.channel.type !== ChannelType.GuildText)
      return void (await i.reply({ content: "Text channel only.", ephemeral: true }));
    const s = i.options.getInteger("seconds", true);
    await i.channel.setRateLimitPerUser(s);
    await i.reply(`Slowmode set to ${s}s`);
  },
};
export default cmd;
