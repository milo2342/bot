import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("dice")
    .setDescription("Roll dice (NdM, e.g. 2d6)")
    .addStringOption((o) => o.setName("roll").setDescription("e.g. 2d6, 1d20").setRequired(true)),
  async execute(i) {
    const m = i.options.getString("roll", true).match(/^(\d+)d(\d+)$/);
    if (!m) return void (await i.reply({ content: "Format: NdM (e.g. 2d6)", ephemeral: true }));
    const n = Math.min(parseInt(m[1], 10), 50);
    const sides = Math.min(parseInt(m[2], 10), 1000);
    const rolls = Array.from({ length: n }, () => Math.floor(Math.random() * sides) + 1);
    const total = rolls.reduce((a, b) => a + b, 0);
    await i.reply(`🎲 ${rolls.join(", ")} = **${total}**`);
  },
};
export default cmd;
