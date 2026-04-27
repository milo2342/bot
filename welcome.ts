import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Welcome",
  data: new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure welcome / goodbye messages")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s.setName("set").setDescription("Set welcome message")
        .addChannelOption((o) => o.setName("channel").setDescription("Channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addStringOption((o) => o.setName("message").setDescription("Use {user}, {server}, {count}").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("goodbye").setDescription("Set goodbye message")
        .addChannelOption((o) => o.setName("channel").setDescription("Channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addStringOption((o) => o.setName("message").setDescription("Use {user}, {server}, {count}").setRequired(true)),
    )
    .addSubcommand((s) => s.setName("disable").setDescription("Turn off welcome and goodbye"))
    .addSubcommand((s) => s.setName("show").setDescription("Show current settings")),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();
    if (sub === "set") {
      const ch = i.options.getChannel("channel", true);
      const msg = i.options.getString("message", true);
      updateGuild(i.guild.id, (d) => { d.welcomeChannel = ch.id; d.welcomeMessage = msg; });
      return void (await i.reply(`Welcome set in <#${ch.id}>.`));
    }
    if (sub === "goodbye") {
      const ch = i.options.getChannel("channel", true);
      const msg = i.options.getString("message", true);
      updateGuild(i.guild.id, (d) => { d.goodbyeChannel = ch.id; d.goodbyeMessage = msg; });
      return void (await i.reply(`Goodbye set in <#${ch.id}>.`));
    }
    if (sub === "disable") {
      updateGuild(i.guild.id, (d) => { d.welcomeChannel = undefined; d.welcomeMessage = undefined; d.goodbyeChannel = undefined; d.goodbyeMessage = undefined; });
      return void (await i.reply("Welcome and goodbye disabled."));
    }
    if (sub === "show") {
      const d = getGuild(i.guild.id);
      await i.reply(
        `**Welcome:** ${d.welcomeChannel ? `<#${d.welcomeChannel}>` : "off"} — ${d.welcomeMessage ?? "—"}\n**Goodbye:** ${d.goodbyeChannel ? `<#${d.goodbyeChannel}>` : "off"} — ${d.goodbyeMessage ?? "—"}`,
      );
    }
  },
};
export default cmd;
