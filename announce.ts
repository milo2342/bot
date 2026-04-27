import { ChannelType, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Announcements",
  data: new SlashCommandBuilder()
    .setName("announce")
    .setDescription("Post an announcement embed to a channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) => o.setName("channel").setDescription("Channel").addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true))
    .addStringOption((o) => o.setName("title").setDescription("Title").setRequired(true))
    .addStringOption((o) => o.setName("message").setDescription("Body").setRequired(true))
    .addBooleanOption((o) => o.setName("ping_everyone").setDescription("Mention @everyone")),
  async execute(i) {
    const ch = i.options.getChannel("channel", true);
    const title = i.options.getString("title", true);
    const msg = i.options.getString("message", true);
    const ping = i.options.getBoolean("ping_everyone");
    if (!ch.isTextBased()) return void (await i.reply({ content: "Pick a text channel.", ephemeral: true }));
    const embed = new EmbedBuilder().setTitle(title).setDescription(msg).setColor(0x5865f2).setTimestamp().setFooter({ text: `By ${i.user.tag}` });
    await (ch as { send: (o: object) => Promise<unknown> }).send({
      content: ping ? "@everyone" : undefined,
      embeds: [embed],
      allowedMentions: { parse: ping ? ["everyone"] : [] },
    });
    await i.reply({ content: `Announcement posted in <#${ch.id}>`, ephemeral: true });
  },
};
export default cmd;
