import {
  EmbedBuilder,
  type ChatInputCommandInteraction,
  type User,
} from "discord.js";
import { findEmployeeByDiscordId } from "./employees.js";

export const COLORS = {
  added: 0x57f287, // green for joins / reinstates
  reinstated: 0x57f287,
  cleared: 0x57f287,
  warn: 0xfee75c, // yellow
  loa: 0x5865f2, // blurple
  info: 0x5865f2,
  status: 0x5865f2,
  moved: 0xed4245, // red — matches the screenshot
  strike: 0xed4245,
  terminated: 0xed4245,
  resigned: 0xeb459e,
  neutral: 0x99aab5,
  error: 0xed4245,
} as const;

export interface BuildEmbedOpts {
  title: string;
  description: string;
  color: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  interaction: ChatInputCommandInteraction;
}

/** Plain action embed — used for replies that aren't about a specific member. */
export function buildActionEmbed(opts: BuildEmbedOpts): EmbedBuilder {
  const { interaction } = opts;
  const avatar = interaction.user.displayAvatarURL({ size: 64 });
  const requester =
    interaction.member && "displayName" in interaction.member
      ? (interaction.member.displayName as string)
      : interaction.user.username;

  const embed = new EmbedBuilder()
    .setColor(opts.color)
    .setTitle(opts.title)
    .setDescription(opts.description)
    .setFooter({ text: `Command requested by ${requester}`, iconURL: avatar })
    .setTimestamp(new Date());

  if (opts.fields && opts.fields.length > 0) embed.addFields(opts.fields);
  return embed;
}

export interface BuildMemberEmbedOpts {
  title: string;
  /** Action sentence WITHOUT the leading mention/name prefix.
   *  e.g. "has been moved to Master Trooper their call-sign is 5S-42" */
  action: string;
  color: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  interaction: ChatInputCommandInteraction;
  target: User;
  /** Optional override of the target's name shown next to the mention. */
  targetName?: string;
}

/**
 * Member-action embed matching the requested screenshot style:
 *   Title:        "Member Moved" (or whatever you pass)
 *   Description:  `<@TARGET> | TARGET_NAME <action>`
 *   Footer:       `Command requested by # CALLSIGN | NAME`
 * Footer pulls callsign + name from Employee Database when possible.
 */
export async function buildMemberEmbed(
  opts: BuildMemberEmbedOpts,
): Promise<EmbedBuilder> {
  const { interaction, target } = opts;
  const targetEmp = await findEmployeeByDiscordId(target.id).catch(() => null);
  const targetName =
    opts.targetName || targetEmp?.name || target.username;

  const requesterEmp = await findEmployeeByDiscordId(
    interaction.user.id,
  ).catch(() => null);
  const requesterLabel = requesterEmp
    ? `# ${requesterEmp.callsign || "—"} | ${requesterEmp.name || interaction.user.username}`
    : interaction.member && "displayName" in interaction.member
      ? (interaction.member.displayName as string)
      : interaction.user.username;

  const description = `<@${target.id}> | ${targetName} ${opts.action}`;
  const embed = new EmbedBuilder()
    .setColor(opts.color)
    .setTitle(opts.title)
    .setDescription(description)
    .setFooter({
      text: `Command requested by ${requesterLabel}`,
      iconURL: interaction.user.displayAvatarURL({ size: 64 }),
    })
    .setTimestamp(new Date());

  if (opts.fields && opts.fields.length > 0) embed.addFields(opts.fields);
  return embed;
}
