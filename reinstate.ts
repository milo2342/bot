import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { reinstateMember } from "../moderation.js";
import { findEmployeeByDiscordId } from "../employees.js";
import { buildActionEmbed, buildMemberEmbed, COLORS } from "../embeds.js";
import { dmUser } from "../discord-helpers.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("reinstate")
  .setDescription(
    "Reinstate a previously terminated/resigned member (sets FDF Status = Active).",
  )
  .addUserOption((o) =>
    o.setName("user").setDescription("Discord member").setRequired(true),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();
  const user = interaction.options.getUser("user", true);
  const emp = await findEmployeeByDiscordId(user.id);

  const cleared = await reinstateMember(user.id, interaction.user.id);
  if (cleared === 0) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Nothing to reinstate",
          color: COLORS.neutral,
          description: `<@${user.id}> has no active termination/resignation on file.`,
        }),
      ],
    });
    return;
  }

  const action = `has been **reinstated** to **Active**`;

  const channelEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp?.name,
    title: "Member Reinstated",
    color: COLORS.reinstated,
    action,
    fields: [
      {
        name: "Records resolved",
        value: `${cleared} termination/resignation entr${cleared === 1 ? "y" : "ies"}`,
      },
      {
        name: "Note",
        value:
          "Their roster slot was freed previously. Use `/add` to assign a new slot.",
      },
    ],
  });

  const dmEmbed = await buildMemberEmbed({
    interaction,
    target: user,
    targetName: emp?.name,
    title: "You've been reinstated",
    color: COLORS.reinstated,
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

export const reinstateCommand: BotCommand = {
  data,
  requiresAccess: true,
  execute,
};
