import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder().setName("help").setDescription("Show all available commands"),
  async execute(i) {
    const groups: Record<string, string[]> = {};
    const client = i.client as unknown as { commands: Map<string, Command> };
    for (const c of client.commands.values()) {
      (groups[c.category] ||= []).push(`\`/${c.data.name}\``);
    }
    const embed = new EmbedBuilder()
      .setTitle("Commands")
      .setColor(0x5865f2)
      .setDescription("Here is everything I can do.");
    for (const [cat, list] of Object.entries(groups).sort()) {
      embed.addFields({ name: cat, value: list.sort().join(" "), inline: false });
    }
    await i.reply({ embeds: [embed], ephemeral: true });
  },
};
export default cmd;
