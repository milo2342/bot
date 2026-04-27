import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("note")
    .setDescription("Save / fetch named notes for this server")
    .addSubcommand((s) =>
      s.setName("set").setDescription("Save a note")
        .addStringOption((o) => o.setName("key").setDescription("Name").setRequired(true))
        .addStringOption((o) => o.setName("text").setDescription("Note text").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("get").setDescription("Get a note")
        .addStringOption((o) => o.setName("key").setDescription("Name").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("delete").setDescription("Delete a note")
        .addStringOption((o) => o.setName("key").setDescription("Name").setRequired(true)),
    )
    .addSubcommand((s) => s.setName("list").setDescription("List all notes")),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();
    if (sub === "set") {
      const k = i.options.getString("key", true);
      const t = i.options.getString("text", true);
      updateGuild(i.guild.id, (d) => { d.notes[k] = t; });
      return void (await i.reply(`Saved note **${k}**.`));
    }
    if (sub === "get") {
      const k = i.options.getString("key", true);
      const t = getGuild(i.guild.id).notes[k];
      return void (await i.reply(t ? `**${k}**: ${t}` : `No note named **${k}**.`));
    }
    if (sub === "delete") {
      const k = i.options.getString("key", true);
      updateGuild(i.guild.id, (d) => { delete d.notes[k]; });
      return void (await i.reply(`Deleted **${k}**.`));
    }
    if (sub === "list") {
      const keys = Object.keys(getGuild(i.guild.id).notes);
      if (!keys.length) return void (await i.reply("No notes."));
      await i.reply({ embeds: [new EmbedBuilder().setTitle("Notes").setDescription(keys.map((k) => `• ${k}`).join("\n")).setColor(0x5865f2)] });
    }
  },
};
export default cmd;
