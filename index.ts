import "dotenv/config";
import {
  Client,
  Collection,
  Events,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
} from "discord.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { BotClient, Command } from "./types.js";
import { getGuild, updateGuild } from "./storage.js";
import { handleTicketOpen, handleTicketClose, handleTicketClaim } from "./tickets.js";
import { startApiServer } from "./apiServer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error("Missing DISCORD_TOKEN");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
}) as BotClient;

client.commands = new Collection<string, Command>();

async function loadCommands() {
  const dir = path.join(__dirname, "commands");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".js"));
  for (const file of files) {
    const url = pathToFileURL(path.join(dir, file)).href;
    const mod = (await import(url)) as { default?: Command };
    const cmd = mod.default;
    if (cmd?.data?.name) {
      client.commands.set(cmd.data.name, cmd);
    }
  }
  console.log(`Loaded ${client.commands.size} commands`);
}

const URL_RE = /https?:\/\/[^\s<>"']+/gi;

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  c.user.setActivity("/help • managing the server");
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === "ticket_open_select") return await handleTicketOpen(interaction);
      return;
    }
    if (interaction.isButton()) {
      if (interaction.customId === "ticket_close_btn") return await handleTicketClose(interaction);
      if (interaction.customId === "ticket_claim_btn") return await handleTicketClaim(interaction);
      return;
    }
  } catch (err) {
    console.error("Component handler error:", err);
    return;
  }
  if (!interaction.isChatInputCommand()) return;
  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) return;
  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(err);
    const msg = { content: `Error: ${(err as Error).message}`, flags: 64 } as const;
    try {
      if (interaction.deferred || interaction.replied) await interaction.followUp(msg);
      else await interaction.reply(msg);
    } catch (replyErr) {
      console.error("Failed to send error reply:", (replyErr as Error).message);
    }
  }
});

client.on(Events.Error, (err) => console.error("Client error:", err));
process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));

client.on(Events.MessageCreate, (message) => {
  if (!message.guild || message.author.bot) return;
  const matches = message.content.match(URL_RE);
  if (!matches) return;
  updateGuild(message.guild.id, (d) => {
    for (const url of matches) {
      d.links.unshift({
        url,
        user: message.author.id,
        channel: message.channel.id,
        at: Date.now(),
      });
    }
    if (d.links.length > 500) d.links.length = 500;
  });
});

client.on(Events.GuildMemberAdd, async (member) => {
  const data = getGuild(member.guild.id);
  if (data.autorole) {
    const role = member.guild.roles.cache.get(data.autorole);
    if (role) await member.roles.add(role).catch(() => null);
  }
  if (data.welcomeChannel && data.welcomeMessage) {
    const ch = member.guild.channels.cache.get(data.welcomeChannel);
    if (ch?.isTextBased()) {
      const text = data.welcomeMessage
        .replaceAll("{user}", `<@${member.id}>`)
        .replaceAll("{server}", member.guild.name)
        .replaceAll("{count}", String(member.guild.memberCount));
      const embed = new EmbedBuilder()
        .setTitle("Welcome!")
        .setDescription(text)
        .setColor(0x57f287)
        .setThumbnail(member.user.displayAvatarURL());
      await ch.send({ embeds: [embed] }).catch(() => null);
    }
  }
});

client.on(Events.GuildMemberRemove, async (member) => {
  const data = getGuild(member.guild.id);
  if (data.goodbyeChannel && data.goodbyeMessage) {
    const ch = member.guild.channels.cache.get(data.goodbyeChannel);
    if (ch?.isTextBased()) {
      const text = data.goodbyeMessage
        .replaceAll("{user}", member.user.username)
        .replaceAll("{server}", member.guild.name)
        .replaceAll("{count}", String(member.guild.memberCount));
      const embed = new EmbedBuilder()
        .setTitle("Goodbye")
        .setDescription(text)
        .setColor(0xed4245);
      await ch.send({ embeds: [embed] }).catch(() => null);
    }
  }
});

await loadCommands();
await client.login(token);
startApiServer(client);
