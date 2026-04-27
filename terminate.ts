import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { setMemberStatus } from "../moderation.js";
import { findEmployeeByDiscordId } from "../employees.js";
import {
  clearDiscordId,
  findRosterRowByDiscordId,
} from "../roster.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { dmUser } from "../discord-helpers.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("terminate")
  .setDescription(
    "Terminate a member: sets FDF Status = Terminated and frees their roster slot.",
  )
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  )
  .addStringOption((o) =>
    o.setName("reason").setDescription("Reason for termination").setRequired(true),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const user = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true).trim();

  const emp = await findEmployeeByDiscordId(user.id);
  if (!emp) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Member not found",
          color: COLORS.error,
          description: `<@${user.id}> isn't in **Employee Database**.`,
        }),
      ],
    });
    return;
  }

  await setMemberStatus({
    userId: user.id,
    username: user.username,
    status: "Terminated",
    reason,
    setBy: interaction.user.id,
    setByName: interaction.user.username,
  });

  // Free the roster slot so someone else can be assigned.
  const rosterRow = await findRosterRowByDiscordId(user.id);
  if (rosterRow) await clearDiscordId(rosterRow.rowNumber);

  const action = `has been **terminated** — ${reason}`;

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "Member Terminated",
    color: COLORS.terminated,
    action,
    fields: [
      { name: "Reason", value: reason },
      ...(rosterRow
        ? [
            {
              name: "Roster slot freed",
              value: `FDF | Roster row ${rosterRow.rowNumber} (${rosterRow.callsign})`,
            },
          ]
        : []),
    ],
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "You have been terminated",
    color: COLORS.terminated,
    action,
    fields: [{ name: "Reason", value: reason }],
  });
  const dmDelivered = await dmUser(interaction.client, user.id, dmEmbed);
  if (!dmDelivered) {
    channelEmbed.addFields({
      name: "DM",
      value: "Could not DM the member (DMs are closed).",
    });
  }

  await interaction.editReply({ embeds: [channelEmbed] });
}

export const terminateCommand: BotCommand = {
  data,
  requiresAccess: true,
  execute,
};
