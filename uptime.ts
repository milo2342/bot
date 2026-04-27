import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder().setName("uptime").setDescription("How long the bot has been online"),
  async execute(i) {
    const ms = i.client.uptime ?? 0;
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    await i.reply(`Up for ${d}d ${h}h ${m}m ${s % 60}s`);
  },
};
export default cmd;
