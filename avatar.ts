import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Get a user's avatar")
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(false)),
  async execute(i) {
    const u = i.options.getUser("user") ?? i.user;
    const url = u.displayAvatarURL({ size: 1024 });
    await i.reply({ embeds: [new EmbedBuilder().setTitle(`${u.tag}`).setImage(url).setColor(0x5865f2)] });
  },
};
export default cmd;
