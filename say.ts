import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Announcements",
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Make the bot say something")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((o) => o.setName("text").setDescription("Text").setRequired(true))
    .addChannelOption((o) => o.setName("channel").setDescription("Channel").addChannelTypes(ChannelType.GuildText)),
  async execute(i) {
    const text = i.options.getString("text", true);
    const ch = i.options.getChannel("channel") ?? i.channel;
    if (!ch?.isTextBased()) return void (await i.reply({ content: "Need text channel.", ephemeral: true }));
    await (ch as { send: (o: object) => Promise<unknown> }).send({ content: text, allowedMentions: { parse: [] } });
    await i.reply({ content: "Sent.", ephemeral: true });
  },
};
export default cmd;
