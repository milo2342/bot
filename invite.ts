import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("invite")
    .setDescription("Create an invite for this channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.CreateInstantInvite)
    .addIntegerOption((o) => o.setName("max_age_minutes").setDescription("Expiry in minutes (0 = never)").setMinValue(0).setMaxValue(10080))
    .addIntegerOption((o) => o.setName("max_uses").setDescription("Max uses (0 = unlimited)").setMinValue(0).setMaxValue(100)),
  async execute(i) {
    if (!i.channel || i.channel.type !== ChannelType.GuildText)
      return void (await i.reply({ content: "Text channel only.", ephemeral: true }));
    const age = i.options.getInteger("max_age_minutes") ?? 1440;
    const uses = i.options.getInteger("max_uses") ?? 0;
    const inv = await i.channel.createInvite({ maxAge: age * 60, maxUses: uses });
    await i.reply(inv.url);
  },
};
export default cmd;
