import { EmbedBuilder, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Alt Detection",
  data: new SlashCommandBuilder()
    .setName("altcheck")
    .setDescription("Quick suspicion score for one user")
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true)),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    const m = await i.guild.members.fetch(u.id).catch(() => null);
    if (!m) return void (await i.reply({ content: `${u.tag} is not in this server.`, flags: 64 }));
    const ageDays = (Date.now() - u.createdTimestamp) / 86_400_000;
    const joinDays = m.joinedTimestamp ? (Date.now() - m.joinedTimestamp) / 86_400_000 : 0;
    let score = 0;
    const reasons: string[] = [];
    if (ageDays < 7) { score += 40; reasons.push("Account < 7 days old"); }
    else if (ageDays < 30) { score += 20; reasons.push("Account < 30 days old"); }
    if (joinDays < 1) { score += 15; reasons.push("Just joined"); }
    if (!u.avatar) { score += 10; reasons.push("Default avatar"); }
    if (m.roles.cache.size <= 1) { score += 5; reasons.push("No roles"); }
    const verdict = score >= 50 ? "Highly suspicious" : score >= 25 ? "Mildly suspicious" : "Looks fine";
    const embed = new EmbedBuilder()
      .setTitle(`Alt check • ${u.tag}`)
      .setColor(score >= 50 ? 0xed4245 : score >= 25 ? 0xfee75c : 0x57f287)
      .addFields(
        { name: "Score", value: `${score}/100 — ${verdict}`, inline: false },
        { name: "Account created", value: time(u.createdAt, "R"), inline: true },
        { name: "Joined", value: m.joinedAt ? time(m.joinedAt, "R") : "—", inline: true },
        { name: "Reasons", value: reasons.length ? reasons.map((r) => `• ${r}`).join("\n") : "None" },
      );
    await i.reply({ embeds: [embed] });
  },
};
export default cmd;
