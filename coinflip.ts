import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder().setName("coinflip").setDescription("Flip a coin"),
  async execute(i) {
    await i.reply(`🪙 ${Math.random() < 0.5 ? "Heads" : "Tails"}`);
  },
};
export default cmd;
