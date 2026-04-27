import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Moderation",
  data: new SlashCommandBuilder()
    .setName("nick")
    .setDescription("Change a member's nickname")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true))
    .addStringOption((o) => o.setName("nickname").setDescription("New nick (omit to clear)")),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const u = i.options.getUser("user", true);
    const n = i.options.getString("nickname");
    const m = await i.guild.members.fetch(u.id);
    await m.setNickname(n ?? null);
    await i.reply(`Set nickname for ${u.tag} to ${n ?? "(cleared)"}.`);
  },
};
export default cmd;
