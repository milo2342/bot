import {
  SlashCommandBuilder,
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import { listRanks, resolveRank } from "../ranks.js";
import { findOpenSlotForRank, stampDiscordId } from "../roster.js";
import { addOrUpdateEmployee } from "../employees.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { todayMDY } from "../duration.js";
import { dmUser, syncMemberNickname } from "../discord-helpers.js";
import { logger } from "../../logger.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("add")
  .setDescription(
    "Onboard a member: writes Employee Database + stamps Discord ID into FDF | Roster.",
  )
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  )
  .addStringOption((o) =>
    o
      .setName("name")
      .setDescription("In-character name (e.g. J. Smith)")
      .setRequired(true),
  )
  .addStringOption((o) =>
    o
      .setName("rank")
      .setDescription("Rank — autocompleted from FDF | Roster")
      .setRequired(true)
      .setAutocomplete(true),
  )
  .addStringOption((o) =>
    o
      .setName("region")
      .setDescription("Region / timezone (e.g. EST, GMT, GMT+2)")
      .setRequired(true),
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
  const name = interaction.options.getString("name", true).trim();
  const rankInput = interaction.options.getString("rank", true).trim();
  const region = interaction.options.getString("region", true).trim();
  const dateHired = todayMDY();
  const movementDate = todayMDY();

  const rank = await resolveRank(rankInput);
  if (!rank) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Unknown rank",
          color: COLORS.error,
          description:
            `The rank \`${rankInput}\` was not found in **FDF | Roster**. ` +
            `Pick one from the autocomplete list (the bot reads ranks live from that sheet).`,
        }),
      ],
    });
    return;
  }

  const slot = await findOpenSlotForRank(rank);
  if (!slot) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "No open slot",
          color: COLORS.error,
          description:
            `Every **${rank}** slot in **FDF | Roster** is already filled. ` +
            `Add another row in the sheet for that rank, or pick a different rank.`,
        }),
      ],
    });
    return;
  }

  const empResult = await addOrUpdateEmployee({
    discordId: user.id,
    name,
    region,
    rank,
    callsign: slot.callsign,
    dateHired,
    movementDate,
  });
  await stampDiscordId(slot.rowNumber, user.id);

  // Auto-update the member's nickname to "CALLSIGN | NAME".
  let nickResult: { ok: boolean; nickname: string; reason?: string } = {
    ok: false,
    nickname: "",
  };
  if (interaction.guild) {
    nickResult = await syncMemberNickname(
      interaction.guild,
      user.id,
      slot.callsign,
      name,
    );
  }

  const action =
    `has been added as **${rank}** their call-sign is \`${slot.callsign}\``;

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: nickResult.ok ? nickResult.nickname : `${slot.callsign} | ${name}`,
    title: empResult.updated ? "Member Updated" : "Member Added",
    color: COLORS.added,
    action,
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: nickResult.ok ? nickResult.nickname : `${slot.callsign} | ${name}`,
    title: empResult.updated ? "Your roster entry was updated" : "Welcome to FDF",
    color: COLORS.added,
    action,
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

export const addCommand: BotCommand = {
  data,
  requiresAccess: true,
  execute,
  autocomplete,
};
