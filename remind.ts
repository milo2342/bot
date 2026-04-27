import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

function parseDuration(s: string): number | null {
  const m = s.match(/^(\d+)\s*(s|sec|m|min|h|hr|d|day)s?$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const u = m[2].toLowerCase();
  if (u.startsWith("s")) return n * 1000;
  if (u.startsWith("m")) return n * 60_000;
  if (u.startsWith("h")) return n * 3_600_000;
  if (u.startsWith("d")) return n * 86_400_000;
  return null;
}

const cmd: Command = {
  category: "Utility",
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Remind you in X time")
    .addStringOption((o) => o.setName("when").setDescription("e.g. 10m, 2h, 1d").setRequired(true))
    .addStringOption((o) => o.setName("text").setDescription("What to remind").setRequired(true)),
  async execute(i) {
    const when = i.options.getString("when", true);
    const text = i.options.getString("text", true);
    const ms = parseDuration(when);
    if (!ms || ms < 5000 || ms > 7 * 86_400_000)
      return void (await i.reply({ content: "Use 5s – 7d, e.g. `10m`, `2h`.", ephemeral: true }));
    await i.reply(`OK, I'll remind you in ${when}: ${text}`);
    setTimeout(() => {
      i.followUp({ content: `<@${i.user.id}> Reminder: ${text}`, allowedMentions: { users: [i.user.id] } }).catch(() => null);
    }, ms);
  },
};
export default cmd;
