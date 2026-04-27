import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { listActiveForUser } from "../moderation.js";
import { buildActionEmbed, COLORS } from "../embeds.js";
import { formatExpiry } from "../duration.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("list")
  .setDescription("List a member's active strikes / warnings / LOA records.")
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();
  const user = interaction.options.getUser("user", true);
  const records = await listActiveForUser(user.id);

  if (records.length === 0) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "No active records",
          color: COLORS.neutral,
          description: `<@${user.id}> has no active strikes, warnings, or LOA records.`,
        }),
      ],
    });
    return;
  }

  const lines = records.map((r) => {
    const kind = r.kind === "loa" ? "LOA" : r.kind[0]!.toUpperCase() + r.kind.slice(1);
    return `• **${kind}** — ${r.reason} — expires ${formatExpiry(r.expiresAt)}\n   ID: \`${r.id}\``;
  });

  await interaction.editReply({
    embeds: [
      buildActionEmbed({
        interaction,
        title: `Active records — ${records.length}`,
        color: COLORS.info,
        description: `<@${user.id}>\n\n${lines.join("\n")}`,
      }),
    ],
  });
}

export const listCommand: BotCommand = { data, requiresAccess: true, execute };
