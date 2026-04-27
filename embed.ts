import { ChannelType, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Announcements",
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Send a custom embed")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((o) => o.setName("title").setDescription("Title").setRequired(true))
    .addStringOption((o) => o.setName("description").setDescription("Description").setRequired(true))
    .addStringOption((o) => o.setName("color").setDescription("Hex color, e.g. #5865F2"))
    .addStringOption((o) => o.setName("image").setDescription("Image URL"))
    .addChannelOption((o) => o.setName("channel").setDescription("Where to send").addChannelTypes(ChannelType.GuildText)),
  async execute(i) {
    const title = i.options.getString("title", true);
    const desc = i.options.getString("description", true);
    const color = i.options.getString("color");
    const image = i.options.getString("image");
    const ch = i.options.getChannel("channel") ?? i.channel;
    if (!ch?.isTextBased()) return void (await i.reply({ content: "Need a text channel.", ephemeral: true }));
    const e = new EmbedBuilder().setTitle(title).setDescription(desc);
    if (color) {
      const hex = parseInt(color.replace("#", ""), 16);
      if (!isNaN(hex)) e.setColor(hex);
    } else e.setColor(0x5865f2);
    if (image) e.setImage(image);
    await (ch as { send: (o: object) => Promise<unknown> }).send({ embeds: [e] });
    await i.reply({ content: "Sent.", ephemeral: true });
  },
};
export default cmd;
