import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder().setName("membercount").setDescription("Show member count"),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    await i.reply(`This server has **${i.guild.memberCount}** members.`);
  },
};
export default cmd;
