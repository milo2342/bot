import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const ANSWERS = [
  "It is certain.","Without a doubt.","Yes, definitely.","You may rely on it.","Most likely.","Outlook good.","Yes.","Signs point to yes.",
  "Reply hazy, try again.","Ask again later.","Better not tell you now.","Cannot predict now.","Concentrate and ask again.",
  "Don't count on it.","My reply is no.","My sources say no.","Outlook not so good.","Very doubtful.",
];

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Ask the magic 8-ball")
    .addStringOption((o) => o.setName("question").setDescription("Your question").setRequired(true)),
  async execute(i) {
    const q = i.options.getString("question", true);
    await i.reply(`🎱 **${q}**\n${ANSWERS[Math.floor(Math.random() * ANSWERS.length)]}`);
  },
};
export default cmd;
