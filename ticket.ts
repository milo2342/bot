import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { Command } from "../types.js";
import { getGuild, updateGuild } from "../storage.js";

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Manage the current ticket")
    .addSubcommand((s) => s.setName("close").setDescription("Close this ticket"))
    .addSubcommand((s) =>
      s
        .setName("add")
        .setDescription("Add a user to this ticket")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName("remove")
        .setDescription("Remove a user from this ticket")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName("rename")
        .setDescription("Rename this ticket")
        .addStringOption((o) => o.setName("name").setDescription("New name").setRequired(true)),
    ),
  async execute(i) {
    if (!i.guild || !i.channel) return void (await i.reply({ content: "Server only.", flags: 64 }));
    const data = getGuild(i.guild.id);
    const ticket = data.tickets.open[i.channelId];
    if (!ticket) return void (await i.reply({ content: "This isn't a ticket channel.", flags: 64 }));

    const sub = i.options.getSubcommand();
    const ch = i.channel;

    if (sub === "close") {
      await i.reply({ content: "Closing ticket in 3 seconds…" });
      const log = data.tickets.logChannelId
        ? i.guild.channels.cache.get(data.tickets.logChannelId)
        : null;
      if (log?.isSendable()) {
        await log
          .send(
            `🎟 Ticket **${ch.isThread() || !("name" in ch) ? i.channelId : ch.name}** closed by <@${i.user.id}>. Owner: <@${ticket.ownerId}>. Type: ${ticket.type}.`,
          )
          .catch(() => null);
      }
      updateGuild(i.guild.id, (d) => {
        delete d.tickets.open[i.channelId];
      });
      setTimeout(() => {
        ch.delete().catch(() => null);
      }, 3000);
      return;
    }

    if (!("permissionOverwrites" in ch)) {
      return void (await i.reply({ content: "Can't modify this channel.", flags: 64 }));
    }

    if (sub === "add") {
      const u = i.options.getUser("user", true);
      await ch.permissionOverwrites.edit(u.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
      });
      await i.reply(`Added <@${u.id}> to the ticket.`);
    } else if (sub === "remove") {
      const u = i.options.getUser("user", true);
      await ch.permissionOverwrites.delete(u.id).catch(() => null);
      await i.reply(`Removed <@${u.id}> from the ticket.`);
    } else if (sub === "rename") {
      const name = i.options.getString("name", true);
      await ch.setName(name);
      await i.reply(`Renamed to **${name}**.`);
    }
  },
};

// Hint to TS that we use this elsewhere
void PermissionFlagsBits;

export default cmd;
