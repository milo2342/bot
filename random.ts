import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("random")
    .setDescription("Random integer between min and max")
    .addIntegerOption((o) => o.setName("min").setDescription("Min").setRequired(true))
    .addIntegerOption((o) => o.setName("max").setDescription("Max").setRequired(true)),
  async execute(i) {
    const a = i.options.getInteger("min", true);
    const b = i.options.getInteger("max", true);
    if (a >= b) return void (await i.reply({ content: "min must be less than max.", ephemeral: true }));
    const n = Math.floor(Math.random() * (b - a + 1)) + a;
    await i.reply(`🎲 ${n}`);
  },
};
export default cmd;
