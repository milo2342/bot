import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const REGIONALS = ["🇦", "🇧", "🇨", "🇩", "🇪", "🇫", "🇬", "🇭", "🇮", "🇯"];

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Create a poll")
    .addStringOption((o) => o.setName("question").setDescription("Question").setRequired(true))
    .addStringOption((o) => o.setName("options").setDescription("Comma-separated options (2-10)").setRequired(true)),
  async execute(i) {
    const q = i.options.getString("question", true);
    const opts = i.options.getString("options", true).split(",").map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2 || opts.length > 10) return void (await i.reply({ content: "Need 2-10 options.", ephemeral: true }));
    const desc = opts.map((o, idx) => `${REGIONALS[idx]} ${o}`).join("\n");
    const embed = new EmbedBuilder().setTitle(q).setDescription(desc).setColor(0x5865f2).setFooter({ text: `Poll by ${i.user.tag}` });
    const reply = await i.reply({ embeds: [embed], fetchReply: true });
    for (let idx = 0; idx < opts.length; idx++) await reply.react(REGIONALS[idx]);
  },
};
export default cmd;
