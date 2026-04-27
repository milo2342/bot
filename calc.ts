import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("calc")
    .setDescription("Calculate a math expression")
    .addStringOption((o) => o.setName("expression").setDescription("e.g. 2+2*5").setRequired(true)),
  async execute(i) {
    const expr = i.options.getString("expression", true);
    if (!/^[\d+\-*/().\s%]+$/.test(expr))
      return void (await i.reply({ content: "Only numbers and + - * / ( ) % allowed.", ephemeral: true }));
    try {
      const result = Function(`"use strict"; return (${expr})`)();
      await i.reply(`\`${expr}\` = **${result}**`);
    } catch {
      await i.reply({ content: "Could not evaluate.", ephemeral: true });
    }
  },
};
export default cmd;
