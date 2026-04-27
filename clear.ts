import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { clearActiveForUser, clearByRecordId } from "../moderation.js";
import { findEmployeeByDiscordId } from "../employees.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { dmUser } from "../discord-helpers.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("clear")
  .setDescription("Clear active strikes / warnings / LOA from a member.")
  .addSubcommand((s) =>
    s
      .setName("user")
      .setDescription("Clear all active records of a kind for a user")
      .addStringOption((o) =>
        o
          .setName("kind")
          .setDescription("What to clear")
          .setRequired(true)
          .addChoices(
            { name: "strike", value: "strike" },
            { name: "warn", value: "warn" },
            { name: "loa", value: "loa" },
          ),
      )
      .addUserOption((o) =>
        o.setName("user").setDescription("Discord member").setRequired(true),
      ),
  )
  .addSubcommand((s) =>
    s
      .setName("record")
      .setDescription("Clear a single record by its ID")
      .addStringOption((o) =>
        o.setName("id").setDescription("Record ID").setRequired(true),
      ),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();
  const sub = interaction.options.getSubcommand();

  if (sub === "user") {
    const kind = interaction.options.getString("kind", true) as
      | "strike"
      | "warn"
      | "loa";
    const user = interaction.options.getUser("user", true);
    const cleared = await clearActiveForUser(kind, user.id, interaction.user.id);
    const emp = await findEmployeeByDiscordId(user.id);
    const action =
      cleared > 0
        ? `had **${cleared}** active ${kind} record(s) cleared`
        : `had no active ${kind} records to clear`;

    const channelEmbed = await buildMemberEmbed({
      interaction,
      target: user,
      targetName: emp?.name,
      title: "Records Cleared",
      color: cleared > 0 ? COLORS.cleared : COLORS.neutral,
      action,
    });

    if (cleared > 0) {
      const dmEmbed = await buildMemberEmbed({
        interaction,
        target: user,
        targetName: emp?.name,
        title: "Records cleared",
        color: COLORS.cleared,
        action: `had **${cleared}** active ${kind} record(s) cleared`,
      });
      const dmDelivered = await dmUser(interaction.client, user.id, dmEmbed);
      if (!dmDelivered) {
        channelEmbed.addFields({
          name: "DM",
          value: "Could not DM the member (DMs are closed).",
        });
      }
    }

    await interaction.editReply({ embeds: [channelEmbed] });
    return;
  }

  // record subcommand
  const id = interaction.options.getString("id", true).trim();
  const result = await clearByRecordId(id, interaction.user.id);
  if (!result.cleared || !result.record) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "No active record",
          color: COLORS.neutral,
          description: `No active record found with ID \`${id}\`.`,
        }),
      ],
    });
    return;
  }
  await interaction.editReply({
    embeds: [
      buildActionEmbed({
        interaction,
        title: "Record cleared",
        color: COLORS.cleared,
        description:
          `Cleared ${result.record.kind} for <@${result.record.userId}> ` +
          `(record \`${result.record.id}\`).`,
      }),
    ],
  });
}

export const clearCommand: BotCommand = { data, requiresAccess: true, execute };
