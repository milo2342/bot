import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { findEmployeeByDiscordId } from "../employees.js";
import { findRosterRowByDiscordId } from "../roster.js";
import { listActiveForUser, getActiveStatusesForUser } from "../moderation.js";
import { buildActionEmbed, COLORS } from "../embeds.js";
import { formatExpiry } from "../duration.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("lookup")
  .setDescription("Show a member's Employee Database entry + roster info.")
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  );

function colorForFdfStatus(status: string): number {
  switch (status) {
    case "Active":
    case "Semi-Active":
    case "Management":
    case "Exempt":
      return COLORS.added;
    case "LOA":
    case "Inactive":
      return COLORS.loa;
    case "Terminated":
    case "Suspended":
    case "Vacant":
      return COLORS.terminated;
    case "Resigned":
      return COLORS.resigned;
    default:
      return COLORS.info;
  }
}

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();
  const user = interaction.options.getUser("user", true);

  const [emp, rosterRow, mods, statuses] = await Promise.all([
    findEmployeeByDiscordId(user.id),
    findRosterRowByDiscordId(user.id),
    listActiveForUser(user.id),
    getActiveStatusesForUser(user.id),
  ]);

  // Not found in Employee Database at all
  if (!emp) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Not found",
          color: COLORS.neutral,
          description: `<@${user.id}> was not found in the **Employee Database**. Use \`/add\` to onboard them.`,
        }),
      ],
    });
    return;
  }

  const fdfStatus = emp.fdfStatus || "—";
  const onRoster = Boolean(rosterRow);
  const color = colorForFdfStatus(fdfStatus);

  const fields: { name: string; value: string; inline?: boolean }[] = [];
  fields.push({ name: "Name", value: emp.name || "—", inline: true });
  fields.push({ name: "Rank", value: emp.rank || "—", inline: true });
  fields.push({
    name: "Callsign",
    value: emp.callsign || rosterRow?.callsign || "—",
    inline: true,
  });
  fields.push({
    name: "FDF Status",
    value: fdfStatus,
    inline: true,
  });
  fields.push({ name: "Region", value: emp.region || "—", inline: true });
  fields.push({
    name: "Date Hired",
    value: emp.dateHired || "—",
    inline: true,
  });
  fields.push({
    name: "Movement Date",
    value: emp.movementDate || "—",
    inline: true,
  });
  fields.push({
    name: "Strikes flag",
    value: emp.strikes || "FALSE",
    inline: true,
  });

  if (onRoster) {
    fields.push({
      name: "Roster",
      value: `FDF | Roster row ${rosterRow!.rowNumber} (callsign ${rosterRow!.callsign})`,
    });
  } else {
    fields.push({
      name: "Roster",
      value: "Not on the main FDF Roster",
    });
  }

  if (emp.notes.trim().length > 0) {
    fields.push({
      name: "Notes",
      value:
        emp.notes.length > 1024 ? emp.notes.slice(0, 1020) + "…" : emp.notes,
    });
  }

  if (mods.length > 0) {
    const lines = mods.map((m) => {
      const kind = m.kind === "loa" ? "LOA" : m.kind[0]!.toUpperCase() + m.kind.slice(1);
      return `• ${kind} — ${m.reason} (expires ${formatExpiry(m.expiresAt)})`;
    });
    fields.push({ name: "Active records", value: lines.join("\n") });
  }
  if (statuses.length > 0) {
    fields.push({
      name: "Active status",
      value: statuses.map((s) => `${s.status}: ${s.reason}`).join("\n"),
    });
  }

  await interaction.editReply({
    embeds: [
      buildActionEmbed({
        interaction,
        title: `Member lookup — ${fdfStatus}`,
        color,
        description: `<@${user.id}>`,
        fields,
      }),
    ],
  });
}

export const lookupCommand: BotCommand = { data, requiresAccess: true, execute };
