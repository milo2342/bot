import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { invalidateRankCache, listRanks } from "../ranks.js";
import { buildActionEmbed, COLORS } from "../embeds.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("ranks")
  .setDescription("Show every rank pulled live from FDF | Roster.")
  .addBooleanOption((o) =>
    o.setName("refresh").setDescription("Force-refresh the rank cache"),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();
  const refresh = interaction.options.getBoolean("refresh") ?? false;
  if (refresh) invalidateRankCache();
  const ranks = await listRanks(refresh);

  if (ranks.length === 0) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "No ranks found",
          color: COLORS.neutral,
          description:
            "Couldn't find any ranks in **FDF | Roster** column E. Check the sheet.",
        }),
      ],
    });
    return;
  }

  await interaction.editReply({
    embeds: [
      buildActionEmbed({
        interaction,
        title: `Ranks — ${ranks.length}`,
        color: COLORS.info,
        description: ranks.map((r, i) => `\`${i + 1}.\` ${r}`).join("\n"),
      }),
    ],
  });
}

export const ranksCommand: BotCommand = { data, requiresAccess: true, execute };
