import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { addModeration } from "../moderation.js";
import { findEmployeeByDiscordId } from "../employees.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { dmUser } from "../discord-helpers.js";
import { parseDuration, formatExpiry, expiryFromDuration } from "../duration.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("warn")
  .setDescription("Issue a warning to a member.")
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  )
  .addStringOption((o) =>
    o.setName("reason").setDescription("Reason for the warning").setRequired(true),
  )
  .addStringOption((o) =>
    o.setName("duration").setDescription("Optional duration (e.g. 7d)"),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const user = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true).trim();
  const durationInput = interaction.options.getString("duration")?.trim();
  let expiresAt: string | null = null;
  if (durationInput) {
    const parsed = parseDuration(durationInput);
    if (!parsed) {
      await interaction.editReply({
        embeds: [
          buildActionEmbed({
            interaction,
            title: "Invalid duration",
            color: COLORS.error,
            description: `Could not parse \`${durationInput}\`.`,
          }),
        ],
      });
      return;
    }
    expiresAt = expiryFromDuration(parsed);
  }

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

  await addModeration("warn", {
    userId: user.id,
    username: user.username,
    issuedBy: interaction.user.id,
    issuedByName: interaction.user.username,
    reason,
    expiresAt,
  });

  const action = `has been **warned** — ${reason}`;

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "Member Warned",
    color: COLORS.warn,
    action,
    fields: [
      { name: "Reason", value: reason },
      { name: "Expires", value: formatExpiry(expiresAt), inline: true },
    ],
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "You received a warning",
    color: COLORS.warn,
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

export const warnCommand: BotCommand = { data, requiresAccess: true, execute };
