import { ChannelType, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Updates",
  data: new SlashCommandBuilder()
    .setName("update")
    .setDescription("Post and track updates / changelog")
    .addSubcommand((s) =>
      s.setName("post").setDescription("Post an update embed and add it to the changelog")
        .addStringOption((o) => o.setName("version").setDescription("Version (e.g. v1.2.0)").setRequired(true))
        .addStringOption((o) => o.setName("notes").setDescription("Update notes").setRequired(true))
        .addChannelOption((o) => o.setName("channel").setDescription("Where to post").addChannelTypes(ChannelType.GuildText)),
    )
    .addSubcommand((s) => s.setName("list").setDescription("Show changelog history"))
    .addSubcommand((s) => s.setName("clear").setDescription("Clear changelog"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();
    if (sub === "post") {
      const version = i.options.getString("version", true);
      const notes = i.options.getString("notes", true);
      const ch = i.options.getChannel("channel") ?? i.channel;
      updateGuild(i.guild.id, (d) => { d.changelog.unshift({ version, notes, at: Date.now() }); if (d.changelog.length > 50) d.changelog.length = 50; });
      const embed = new EmbedBuilder().setTitle(`Update ${version}`).setDescription(notes).setColor(0x57f287).setTimestamp().setFooter({ text: `Posted by ${i.user.tag}` });
      if (ch?.isTextBased()) await (ch as { send: (o: object) => Promise<unknown> }).send({ embeds: [embed] });
      return void (await i.reply({ content: `Update ${version} posted.`, ephemeral: true }));
    }
    if (sub === "list") {
      const log = getGuild(i.guild.id).changelog;
      if (!log.length) return void (await i.reply("No updates yet."));
      const desc = log.slice(0, 10).map((c) => `**${c.version}** • ${time(new Date(c.at), "R")}\n${c.notes.slice(0, 200)}`).join("\n\n");
      return void (await i.reply({ embeds: [new EmbedBuilder().setTitle("Changelog").setDescription(desc).setColor(0x57f287)] }));
    }
    if (sub === "clear") {
      updateGuild(i.guild.id, (d) => { d.changelog = []; });
      return void (await i.reply("Changelog cleared."));
    }
  },
};
export default cmd;
