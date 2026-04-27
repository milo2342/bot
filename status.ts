import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import {
  appendEmployeeNote,
  findEmployeeByDiscordId,
  setEmployeeStatus,
} from "../employees.js";
import { FDF_STATUSES, type FdfStatus } from "../types.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { dmUser } from "../discord-helpers.js";
import { nowIso } from "../duration.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("status")
  .setDescription(
    "Set a member's FDF Status (matches the Employee Database dropdown).",
  )
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  )
  .addStringOption((o) => {
    o.setName("status")
      .setDescription("New FDF Status")
      .setRequired(true);
    for (const s of FDF_STATUSES) o.addChoices({ name: s, value: s });
    return o;
  })
  .addStringOption((o) =>
    o.setName("reason").setDescription("Reason for the change"),
  );

function colorForStatus(s: FdfStatus): number {
  switch (s) {
    case "Active":
    case "Semi-Active":
    case "Reserve":
    case "Management":
    case "Exempt":
    case "Handpicked To DHS":
    case "Handpicked to SP":
      return COLORS.added;
    case "LOA":
    case "Inactive":
      return COLORS.loa;
    case "Suspended":
    case "Terminated":
    case "Resigned":
    case "Vacant":
      return COLORS.terminated;
    default:
      return COLORS.info;
  }
}

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const user = interaction.options.getUser("user", true);
  const status = interaction.options.getString("status", true) as FdfStatus;
  const reason =
    interaction.options.getString("reason")?.trim() || "Status update";

  if (!FDF_STATUSES.includes(status)) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Invalid status",
          color: COLORS.error,
          description: `\`${status}\` is not a valid FDF Status.`,
        }),
      ],
    });
    return;
  }

  const emp = await findEmployeeByDiscordId(user.id);
  if (!emp) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Member not found",
          color: COLORS.error,
          description: `<@${user.id}> isn't in **Employee Database**. Use \`/add\` first.`,
        }),
      ],
    });
    return;
  }

  await setEmployeeStatus(user.id, status);
  await appendEmployeeNote(
    user.id,
    `[${nowIso()}] FDF Status: ${emp.fdfStatus || "—"} → ${status} by ${interaction.user.username}: ${reason}`,
  );

  const action = `'s FDF Status is now **${status}**`;
  const color = colorForStatus(status);

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "FDF Status Updated",
    color,
    action,
    fields: [
      { name: "Previous", value: emp.fdfStatus || "—", inline: true },
      { name: "New", value: status, inline: true },
      { name: "Reason", value: reason },
    ],
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "Your FDF Status changed",
    color,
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

export const statusCommand: BotCommand = { data, requiresAccess: true, execute };
