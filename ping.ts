import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Info",
  data: new SlashCommandBuilder().setName("ping").setDescription("Bot latency"),
  async execute(i) {
    const sent = await i.reply({ content: "Pinging...", fetchReply: true });
    const rt = sent.createdTimestamp - i.createdTimestamp;
    await i.editReply(`Pong! Roundtrip ${rt}ms • WebSocket ${Math.round(i.client.ws.ping)}ms`);
  },
};
export default cmd;
