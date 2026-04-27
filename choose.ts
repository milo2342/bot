import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("choose")
    .setDescription("Pick one from a list")
    .addStringOption((o) => o.setName("options").setDescription("Comma-separated").setRequired(true)),
  async execute(i) {
    const opts = i.options.getString("options", true).split(",").map((s) => s.trim()).filter(Boolean);
    if (!opts.length) return void (await i.reply({ content: "Need options.", ephemeral: true }));
    await i.reply(`I choose: **${opts[Math.floor(Math.random() * opts.length)]}**`);
  },
};
export default cmd;
