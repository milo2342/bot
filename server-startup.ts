import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type CategoryChannel,
  type OverwriteResolvable,
} from "discord.js";
import type { Command } from "../types.js";
import { SERVER_TEMPLATE, discordChannelType } from "../serverTemplate.js";

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("server-startup")
    .setDescription("Build out the full server structure (categories + channels).")
    .addBooleanOption((o) =>
      o.setName("wipe").setDescription("Delete ALL existing channels first (DANGEROUS)").setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", flags: 64 }));
    const me = i.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return void (await i.reply({ content: "I need the **Manage Channels** permission.", flags: 64 }));
    }
    await i.deferReply({ flags: 64 });

    const wipe = i.options.getBoolean("wipe") ?? false;
    const everyone = i.guild.roles.everyone;
    const lockedOverwrites: OverwriteResolvable[] = [
      { id: everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    ];

    let deleted = 0;
    if (wipe) {
      const channels = [...i.guild.channels.cache.values()];
      for (const ch of channels) {
        if (ch.id === i.channelId) continue;
        await ch.delete("server-startup wipe").then(() => deleted++).catch(() => null);
      }
    }

    let createdCats = 0;
    let createdChans = 0;
    const errors: string[] = [];

    for (const cat of SERVER_TEMPLATE) {
      try {
        const category = (await i.guild.channels.create({
          name: cat.name,
          type: ChannelType.GuildCategory,
          permissionOverwrites: cat.locked ? lockedOverwrites : undefined,
        })) as CategoryChannel;
        createdCats++;

        for (const ch of cat.channels) {
          try {
            await i.guild.channels.create({
              name: ch.name,
              type: discordChannelType(ch.kind),
              parent: category.id,
              permissionOverwrites: ch.locked || cat.locked ? lockedOverwrites : undefined,
            });
            createdChans++;
          } catch (e) {
            errors.push(`#${ch.name}: ${(e as Error).message}`);
          }
        }
      } catch (e) {
        errors.push(`${cat.name}: ${(e as Error).message}`);
      }
    }

    const lines = [
      `**Server build complete.**`,
      `• Categories created: **${createdCats}**`,
      `• Channels created: **${createdChans}**`,
      wipe ? `• Old channels deleted: **${deleted}**` : null,
      errors.length ? `\n⚠️ ${errors.length} issue(s):\n` + errors.slice(0, 10).join("\n") : null,
    ].filter(Boolean);

    await i.editReply(lines.join("\n"));
  },
};

export default cmd;
