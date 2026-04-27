import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  type Guild,
  type GuildMember,
  type StringSelectMenuInteraction,
  type ButtonInteraction,
  type OverwriteResolvable,
} from "discord.js";
import { getGuild, updateGuild } from "./storage.js";

const TYPE_LABELS: Record<string, string> = {
  support: "Support",
  report: "Report",
  application: "Application",
  staff: "Staff App",
  other: "Other",
};

export async function handleTicketOpen(i: StringSelectMenuInteraction) {
  if (!i.guild || !i.member) return;
  await i.deferReply({ flags: 64 });

  const data = getGuild(i.guild.id);
  if (!data.tickets.supportRoleId) {
    return void (await i.editReply(
      "Ticket system isn't set up yet. An admin needs to run `/ticket-setup` first.",
    ));
  }

  const type = i.values[0] ?? "support";
  const member = i.member as GuildMember;

  // One open ticket per user check
  const existing = Object.entries(data.tickets.open).find(([, t]) => t.ownerId === member.id);
  if (existing) {
    return void (await i.editReply(`You already have an open ticket: <#${existing[0]}>`));
  }

  const channel = await createTicketChannel(i.guild, member, type, data.tickets.supportRoleId, data.tickets.categoryId);

  updateGuild(i.guild.id, (d) => {
    d.tickets.counter = (d.tickets.counter ?? 0) + 1;
    d.tickets.open[channel.id] = { ownerId: member.id, createdAt: Date.now(), type };
  });

  await i.editReply(`Ticket created: <#${channel.id}>`);
}

async function createTicketChannel(
  guild: Guild,
  owner: GuildMember,
  type: string,
  supportRoleId: string,
  categoryId?: string,
) {
  const data = getGuild(guild.id);
  const num = (data.tickets.counter ?? 0) + 1;
  const name = `${type}-${String(num).padStart(4, "0")}-${owner.user.username}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .slice(0, 90);

  const overwrites: OverwriteResolvable[] = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: owner.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
    {
      id: supportRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageMessages,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
  ];

  const channel = await guild.channels.create({
    name,
    type: ChannelType.GuildText,
    parent: categoryId,
    topic: `Ticket owner: ${owner.user.tag} (${owner.id}) • Type: ${type}`,
    permissionOverwrites: overwrites,
  });

  const embed = new EmbedBuilder()
    .setTitle(`🎟 ${TYPE_LABELS[type] ?? "Ticket"} #${num}`)
    .setDescription(
      `Hey <@${owner.id}>, thanks for opening a ticket. A staff member will be with you shortly.\n\nPlease describe your issue in as much detail as possible.`,
    )
    .setColor(0x5865f2)
    .setTimestamp();

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("ticket_close_btn")
      .setLabel("Close Ticket")
      .setEmoji("🔒")
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("ticket_claim_btn")
      .setLabel("Claim")
      .setEmoji("✋")
      .setStyle(ButtonStyle.Secondary),
  );

  await channel.send({
    content: `<@${owner.id}> <@&${supportRoleId}>`,
    embeds: [embed],
    components: [row],
  });

  return channel;
}

export async function handleTicketClose(i: ButtonInteraction) {
  if (!i.guild || !i.channel) return;
  const data = getGuild(i.guild.id);
  const ticket = data.tickets.open[i.channelId];
  if (!ticket) return void (await i.reply({ content: "Not a ticket channel.", flags: 64 }));

  await i.reply({ content: `Ticket closed by <@${i.user.id}>. Deleting in 3 seconds…` });

  const log = data.tickets.logChannelId
    ? i.guild.channels.cache.get(data.tickets.logChannelId)
    : null;
  if (log?.isSendable()) {
    await log
      .send(`🎟 Ticket **#${i.channel.isDMBased() ? i.channelId : (i.channel as { name?: string }).name}** closed by <@${i.user.id}>. Owner: <@${ticket.ownerId}>.`)
      .catch(() => null);
  }
  updateGuild(i.guild.id, (d) => {
    delete d.tickets.open[i.channelId];
  });
  setTimeout(() => {
    i.channel?.delete().catch(() => null);
  }, 3000);
}

export async function handleTicketClaim(i: ButtonInteraction) {
  if (!i.guild || !i.channel) return;
  const data = getGuild(i.guild.id);
  const ticket = data.tickets.open[i.channelId];
  if (!ticket) return void (await i.reply({ content: "Not a ticket channel.", flags: 64 }));
  const supportRoleId = data.tickets.supportRoleId;
  const member = i.member as GuildMember | null;
  if (!supportRoleId || !member?.roles.cache.has(supportRoleId)) {
    return void (await i.reply({ content: "Only support staff can claim tickets.", flags: 64 }));
  }
  await i.reply(`✋ <@${i.user.id}> has claimed this ticket.`);
}
