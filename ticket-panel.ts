import {
  ActionRowBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("ticket-panel")
    .setDescription("Post the ticket-selection panel in this channel.")
    .addStringOption((o) =>
      o.setName("title").setDescription("Panel title").setRequired(false),
    )
    .addStringOption((o) =>
      o.setName("description").setDescription("Panel description").setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(i) {
    if (!i.guild || !i.channel?.isSendable())
      return void (await i.reply({ content: "Use this in a text channel.", flags: 64 }));

    const title = i.options.getString("title") ?? "🎟 Open a Ticket";
    const description =
      i.options.getString("description") ??
      "Need help, want to report a player, or apply for something? Pick a category below and our staff team will be with you shortly.";

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(0x5865f2);

    const select = new StringSelectMenuBuilder()
      .setCustomId("ticket_open_select")
      .setPlaceholder("Select a ticket type…")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("General Support")
          .setDescription("Questions, help, or anything else")
          .setEmoji("🛟")
          .setValue("support"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Report a Player")
          .setDescription("Report rule-breaking, harassment, etc.")
          .setEmoji("🚨")
          .setValue("report"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Faction / Role Application")
          .setDescription("Apply for a faction or special role")
          .setEmoji("📜")
          .setValue("application"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Staff Application")
          .setDescription("Apply to join the staff team")
          .setEmoji("⭐")
          .setValue("staff"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Other")
          .setDescription("Anything that doesn't fit above")
          .setEmoji("❓")
          .setValue("other"),
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

    await i.channel.send({ embeds: [embed], components: [row] });
    await i.reply({ content: "Panel posted.", flags: 64 });
  },
};

export default cmd;
