import {
  SlashCommandBuilder,
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import { listRanks, resolveRank } from "../ranks.js";
import {
  clearDiscordId,
  findOpenSlotForRank,
  findRosterRowByDiscordId,
  stampDiscordId,
} from "../roster.js";
import {
  findEmployeeByDiscordId,
  setEmployeeRankAndCallsign,
  appendEmployeeNote,
} from "../employees.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { todayMDY, nowIso } from "../duration.js";
import { dmUser, syncMemberNickname } from "../discord-helpers.js";
import { logger } from "../../logger.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("move")
  .setDescription(
    "Move a member to a new rank: frees their old slot, claims a new one, updates nickname.",
  )
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  )
  .addStringOption((o) =>
    o
      .setName("rank")
      .setDescription("New rank — autocompleted from FDF | Roster")
      .setRequired(true)
      .setAutocomplete(true),
  )
  .addStringOption((o) =>
    o.setName("reason").setDescription("Reason for the move (e.g. promotion)"),
  );

async function autocomplete(interaction: AutocompleteInteraction): Promise<void> {
  try {
    const focused = interaction.options.getFocused(true);
    if (focused.name !== "rank") {
      await interaction.respond([]);
      return;
    }
    const ranks = await listRanks();
    const q = focused.value.toLowerCase();
    await interaction.respond(
      ranks
        .filter((r) => r.toLowerCase().includes(q))
        .slice(0, 25)
        .map((r) => ({ name: r, value: r })),
    );
  } catch (err) {
    logger.error({ err }, "Rank autocomplete failed");
    await interaction.respond([]).catch(() => {});
  }
}

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const user = interaction.options.getUser("user", true);
  const rankInput = interaction.options.getString("rank", true).trim();
  const reason = interaction.options.getString("reason")?.trim() || "Roster move";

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

  const newRank = await resolveRank(rankInput);
  if (!newRank) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Unknown rank",
          color: COLORS.error,
          description:
            `\`${rankInput}\` was not found in **FDF | Roster**. ` +
            `Pick one from the autocomplete list.`,
        }),
      ],
    });
    return;
  }

  if (newRank.toLowerCase() === emp.rank.toLowerCase()) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Already this rank",
          color: COLORS.neutral,
          description: `<@${user.id}> is already **${newRank}**.`,
        }),
      ],
    });
    return;
  }

  const newSlot = await findOpenSlotForRank(newRank);
  if (!newSlot) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "No open slot",
          color: COLORS.error,
          description:
            `Every **${newRank}** slot in **FDF | Roster** is filled. Add a row in the sheet first.`,
        }),
      ],
    });
    return;
  }

  const oldSlot = await findRosterRowByDiscordId(user.id);
  const oldCallsign = emp.callsign;
  const oldRank = emp.rank;

  // Free the old roster slot first (if any), then stamp the new one.
  if (oldSlot) await clearDiscordId(oldSlot.rowNumber);
  await stampDiscordId(newSlot.rowNumber, user.id);

  const movementDate = todayMDY();
  await setEmployeeRankAndCallsign(
    user.id,
    newRank,
    newSlot.callsign,
    movementDate,
  );
  await appendEmployeeNote(
    user.id,
    `[${nowIso()}] Moved ${oldRank || "—"} → ${newRank} (call-sign ${oldCallsign || "—"} → ${newSlot.callsign}) by ${interaction.user.username}: ${reason}`,
  );

  // Update nickname to "NEW_CALLSIGN | NAME".
  let nickResult: { ok: boolean; nickname: string; reason?: string } = {
    ok: false,
    nickname: "",
    reason: "no guild",
  };
  if (interaction.guild) {
    nickResult = await syncMemberNickname(
      interaction.guild,
      user.id,
      newSlot.callsign,
      emp.name,
    );
  }

  const action = `has been moved to **${newRank}**, their call-sign is \`${newSlot.callsign}\``;

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "Member Moved",
    color: COLORS.moved,
    action,
    fields: [
      { name: "From", value: `${oldRank || "—"} (${oldCallsign || "—"})`, inline: true },
      { name: "To", value: `${newRank} (${newSlot.callsign})`, inline: true },
      { name: "Movement Date", value: movementDate, inline: true },
      { name: "Reason", value: reason },
      {
        name: "Nickname",
        value: nickResult.ok
          ? `Set to \`${nickResult.nickname}\``
          : `Could not change nickname (${nickResult.reason ?? "?"})`,
      },
    ],
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp.name,
    title: "You've been moved",
    color: COLORS.moved,
    action,
    fields: [
      { name: "Reason", value: reason },
      { name: "Effective", value: movementDate, inline: true },
    ],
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

export const moveCommand: BotCommand = {
  data,
  requiresAccess: true,
  execute,
  autocomplete,
};
