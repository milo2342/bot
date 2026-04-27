import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { Command } from "../types.js";
import { updateGuild } from "../storage.js";

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("ticket-setup")
    .setDescription("Configure the ticket system (category + support role + log channel).")
    .addRoleOption((o) =>
      o.setName("support_role").setDescription("Role that can see/manage tickets").setRequired(true),
    )
    .addChannelOption((o) =>
      o
        .setName("category")
        .setDescription("Category where ticket channels will be created")
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false),
    )
    .addChannelOption((o) =>
      o
        .setName("log_channel")
        .setDescription("Channel where closed-ticket transcripts will be posted")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", flags: 64 }));
    const role = i.options.getRole("support_role", true);
    const category = i.options.getChannel("category");
    const log = i.options.getChannel("log_channel");

    updateGuild(i.guild.id, (d) => {
      d.tickets.supportRoleId = role.id;
      if (category) d.tickets.categoryId = category.id;
      if (log) d.tickets.logChannelId = log.id;
    });

    await i.reply({
      content:
        `Ticket system configured.\n` +
        `• Support role: <@&${role.id}>\n` +
        (category ? `• Category: <#${category.id}>\n` : "• Category: *(tickets will be created at top level)*\n") +
        (log ? `• Log channel: <#${log.id}>` : "• Log channel: *(none — transcripts not saved)*"),
      flags: 64,
    });
  },
};

export default cmd;
