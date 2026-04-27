import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

const cmd: Command = {
  category: "Roles",
  data: new SlashCommandBuilder()
    .setName("role")
    .setDescription("Manage member roles")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((s) =>
      s.setName("add").setDescription("Give a role to a member")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true))
        .addRoleOption((o) => o.setName("role").setDescription("Role").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("remove").setDescription("Remove a role from a member")
        .addUserOption((o) => o.setName("user").setDescription("User").setRequired(true))
        .addRoleOption((o) => o.setName("role").setDescription("Role").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("create").setDescription("Create a new role")
        .addStringOption((o) => o.setName("name").setDescription("Name").setRequired(true))
        .addStringOption((o) => o.setName("color").setDescription("Hex color")),
    )
    .addSubcommand((s) =>
      s.setName("delete").setDescription("Delete a role")
        .addRoleOption((o) => o.setName("role").setDescription("Role").setRequired(true)),
    )
    .addSubcommand((s) =>
      s.setName("info").setDescription("Show info about a role")
        .addRoleOption((o) => o.setName("role").setDescription("Role").setRequired(true)),
    ),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", ephemeral: true }));
    const sub = i.options.getSubcommand();
    if (sub === "add") {
      const u = i.options.getUser("user", true);
      const r = i.options.getRole("role", true);
      const m = await i.guild.members.fetch(u.id);
      await m.roles.add(r.id);
      return void (await i.reply(`Added ${r.toString()} to ${u.tag}`));
    }
    if (sub === "remove") {
      const u = i.options.getUser("user", true);
      const r = i.options.getRole("role", true);
      const m = await i.guild.members.fetch(u.id);
      await m.roles.remove(r.id);
      return void (await i.reply(`Removed ${r.toString()} from ${u.tag}`));
    }
    if (sub === "create") {
      const name = i.options.getString("name", true);
      const color = i.options.getString("color");
      const role = await i.guild.roles.create({
        name,
        color: color ? parseInt(color.replace("#", ""), 16) : undefined,
      });
      return void (await i.reply(`Created role ${role.toString()}`));
    }
    if (sub === "delete") {
      const r = i.options.getRole("role", true);
      await i.guild.roles.delete(r.id);
      return void (await i.reply(`Deleted role **${r.name}**`));
    }
    if (sub === "info") {
      const r = i.options.getRole("role", true);
      const role = await i.guild.roles.fetch(r.id);
      if (!role) return void (await i.reply("Not found."));
      await i.reply(`**${role.name}**\nID: ${role.id}\nMembers: ${role.members.size}\nHoisted: ${role.hoist}\nMentionable: ${role.mentionable}\nPosition: ${role.position}`);
    }
  },
};
export default cmd;
