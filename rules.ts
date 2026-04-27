import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Rules",
  data: new SlashCommandBuilder()
    .setName("rules")
    .setDescription("Server rules")
    .addSubcommand((s) => s.setName("show").setDescription("Show all rules"))
    .addSubcommand((s) =>
      s.setName("add").setDescription("Add a rule")
        .addStringOption((o) => o.setName("text").setDescription("Rule text").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("remove").setDescription("Remove a rule by number")
        .addIntegerOption((o) => o.setName("number").setDescription("Rule #").setRequired(true).setMinValue(1)),
    )
    .addSubcommand((s) => s.setName("clear").setDescription("Remove all rules"))
    .setDefaultMemberPermissions(null),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();
    const data = getGuild(i.guild.id);
    const isMod = i.memberPermissions?.has(PermissionFlagsBits.ManageGuild);

    if (sub === "show") {
      if (!data.rules.length) return void (await i.reply("No rules set yet."));
      const embed = new EmbedBuilder()
        .setTitle(`${i.guild.name} • Rules`)
        .setColor(0x5865f2)
        .setDescription(data.rules.map((r, idx) => `**${idx + 1}.** ${r}`).join("\n"));
      return void (await i.reply({ embeds: [embed] }));
    }
    if (!isMod) return void (await i.reply({ content: "You need Manage Server.", ephemeral: true }));
    if (sub === "add") {
      const text = i.options.getString("text", true);
      updateGuild(i.guild.id, (d) => void d.rules.push(text));
      return void (await i.reply(`Added rule #${data.rules.length}: ${text}`));
    }
    if (sub === "remove") {
      const n = i.options.getInteger("number", true);
      if (n > data.rules.length) return void (await i.reply({ content: "No such rule.", ephemeral: true }));
      let removed = "";
      updateGuild(i.guild.id, (d) => { removed = d.rules.splice(n - 1, 1)[0]; });
      return void (await i.reply(`Removed: ${removed}`));
    }
    if (sub === "clear") {
      updateGuild(i.guild.id, (d) => { d.rules = []; });
      return void (await i.reply("All rules cleared."));
    }
  },
};
export default cmd;
