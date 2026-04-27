import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { updateGuild } from "../storage.js";

const cmd: Command = {
  category: "Welcome",
  data: new SlashCommandBuilder()
    .setName("autorole")
    .setDescription("Set a role to auto-assign on join (or disable)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption((o) => o.setName("role").setDescription("Role (omit to disable)")),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const r = i.options.getRole("role");
    updateGuild(i.guild.id, (d) => { d.autorole = r?.id; });
    await i.reply(r ? `Auto-role set to ${r.name}` : "Auto-role disabled.");
  },
};
export default cmd;
