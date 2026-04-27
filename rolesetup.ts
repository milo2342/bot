import {
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ColorResolvable,
} from "discord.js";
import type { Command } from "../types.js";

interface RoleSpec {
  name: string;
  color: ColorResolvable;
  hoist?: boolean;
  mentionable?: boolean;
  perms?: bigint[];
}

const STAFF: RoleSpec[] = [
  { name: "👑 Owner", color: "#ff0000", hoist: true, mentionable: true, perms: [PermissionFlagsBits.Administrator] },
  { name: "⚙️ Management", color: "#e91e63", hoist: true, mentionable: true, perms: [PermissionFlagsBits.Administrator] },
  { name: "🛡️ Head Admin", color: "#9b59b6", hoist: true, mentionable: true, perms: [
    PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles,
    PermissionFlagsBits.BanMembers, PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.MentionEveryone, PermissionFlagsBits.ViewAuditLog,
  ] },
  { name: "🛡️ Senior Admin", color: "#8e44ad", hoist: true, mentionable: true, perms: [
    PermissionFlagsBits.BanMembers, PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.ViewAuditLog,
  ] },
  { name: "🛡️ Admin", color: "#3498db", hoist: true, mentionable: true, perms: [
    PermissionFlagsBits.BanMembers, PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageNicknames,
  ] },
  { name: "🛡️ Moderator", color: "#1abc9c", hoist: true, mentionable: true, perms: [
    PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageNicknames,
  ] },
  { name: "🛡️ Trial Mod", color: "#16a085", hoist: true, mentionable: true, perms: [
    PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageMessages,
  ] },
  { name: "🎓 Trainer", color: "#f1c40f", hoist: true, mentionable: true },
  { name: "📋 Recruiter", color: "#e67e22", hoist: true, mentionable: true },
  { name: "💻 Developer", color: "#2ecc71", hoist: true, mentionable: true, perms: [PermissionFlagsBits.ManageWebhooks] },
];

const COMMAND: RoleSpec[] = [
  { name: "★★★★★ General of the Army", color: "#ffd700", hoist: true, mentionable: true },
  { name: "★★★★ General",               color: "#ffcc33", hoist: true, mentionable: true },
  { name: "★★★ Lieutenant General",     color: "#f5b400", hoist: true, mentionable: true },
  { name: "★★ Major General",           color: "#e69500", hoist: true, mentionable: true },
  { name: "★ Brigadier General",        color: "#cc7a00", hoist: true, mentionable: true },
];

const OFFICERS: RoleSpec[] = [
  { name: "Colonel",            color: "#aa8800", hoist: true, mentionable: true },
  { name: "Lieutenant Colonel", color: "#996600", hoist: true, mentionable: true },
  { name: "Major",              color: "#cd853f", hoist: true, mentionable: true },
  { name: "Captain",            color: "#a0522d", hoist: true, mentionable: true },
  { name: "1st Lieutenant",     color: "#8b6f47", hoist: true, mentionable: true },
  { name: "2nd Lieutenant",     color: "#7d6b4a", hoist: true, mentionable: true },
];

const ENLISTED: RoleSpec[] = [
  { name: "Sergeant Major",      color: "#5d4037", hoist: true, mentionable: true },
  { name: "Master Sergeant",     color: "#6d4c41", hoist: true, mentionable: true },
  { name: "Sergeant First Class",color: "#795548", hoist: true, mentionable: true },
  { name: "Staff Sergeant",      color: "#8d6e63", hoist: true, mentionable: true },
  { name: "Sergeant",            color: "#a1887f", hoist: true, mentionable: true },
  { name: "Corporal",            color: "#bcaaa4", hoist: true, mentionable: true },
  { name: "Specialist",          color: "#9ccc65", hoist: false, mentionable: true },
  { name: "Private First Class", color: "#7cb342", hoist: false, mentionable: true },
  { name: "Private",             color: "#558b2f", hoist: false, mentionable: true },
  { name: "Recruit",             color: "#33691e", hoist: false, mentionable: true },
];

const FACTIONS: RoleSpec[] = [
  { name: "🪖 U.S. Army",       color: "#4b5320", hoist: true, mentionable: true },
  { name: "⚓ U.S. Navy",       color: "#000080", hoist: true, mentionable: true },
  { name: "✈️ U.S. Air Force",  color: "#5d8aa8", hoist: true, mentionable: true },
  { name: "🦅 U.S. Marines",    color: "#8b0000", hoist: true, mentionable: true },
  { name: "🛡️ National Guard",  color: "#2f4f2f", hoist: true, mentionable: true },
  { name: "🚓 State Police",    color: "#1e3a8a", hoist: true, mentionable: true },
  { name: "🚔 Sheriff's Office",color: "#8b4513", hoist: true, mentionable: true },
  { name: "🚑 EMS / Fire",      color: "#b91c1c", hoist: true, mentionable: true },
  { name: "🕵️ DOJ / FBI",       color: "#1f2937", hoist: true, mentionable: true },
  { name: "⚒️ Civilian Ops",    color: "#6b7280", hoist: true, mentionable: true },
];

const DIVISIONS: RoleSpec[] = [
  { name: "Infantry",     color: "#4b5320", mentionable: true },
  { name: "Armor",        color: "#3b3b3b", mentionable: true },
  { name: "Cavalry",      color: "#8b4513", mentionable: true },
  { name: "Artillery",    color: "#a52a2a", mentionable: true },
  { name: "Aviation",     color: "#5d8aa8", mentionable: true },
  { name: "Special Forces", color: "#2c2c2c", mentionable: true },
  { name: "Military Police", color: "#1e3a8a", mentionable: true },
  { name: "Combat Medic", color: "#b91c1c", mentionable: true },
  { name: "Engineer",     color: "#daa520", mentionable: true },
  { name: "Intelligence", color: "#4b0082", mentionable: true },
];

const MEMBER: RoleSpec[] = [
  { name: "🎖️ Veteran",        color: "#daa520", hoist: true, mentionable: true },
  { name: "✅ Verified Member", color: "#57f287", hoist: true, mentionable: true },
  { name: "👤 Member",          color: "#99aab5", hoist: true, mentionable: true },
  { name: "🆕 Recruit-In-Training", color: "#7289da", hoist: false, mentionable: true },
  { name: "🚪 Guest",           color: "#95a5a6", hoist: false, mentionable: false },
];

const NOTIFY: RoleSpec[] = [
  { name: "🔔 Announcements Ping", color: "#5865f2", mentionable: true },
  { name: "🎉 Events Ping",        color: "#eb459e", mentionable: true },
  { name: "📡 Training Ping",      color: "#3ba55d", mentionable: true },
  { name: "🛠️ Patch Notes Ping",   color: "#faa61a", mentionable: true },
  { name: "🎁 Giveaways Ping",     color: "#f47fff", mentionable: true },
];

const RESTRICTIONS: RoleSpec[] = [
  { name: "🔇 Muted",      color: "#36393f", perms: [] },
  { name: "🚫 Restricted", color: "#36393f", perms: [] },
  { name: "📵 No Media",   color: "#36393f", perms: [] },
  { name: "⏳ On Probation", color: "#36393f", perms: [] },
];

const cmd: Command = {
  data: new SlashCommandBuilder()
    .setName("rolesetup")
    .setDescription("Create a full set of roles for a FiveM milsim server (staff, ranks, factions, etc).")
    .addBooleanOption((o) => o.setName("staff").setDescription("Create staff roles (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("ranks").setDescription("Create military ranks (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("factions").setDescription("Create faction/branch roles (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("divisions").setDescription("Create unit/division roles (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("members").setDescription("Create member tier roles (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("notifications").setDescription("Create ping/notification roles (default true)").setRequired(false))
    .addBooleanOption((o) => o.setName("restrictions").setDescription("Create muted/restricted roles (default true)").setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(i) {
    if (!i.guild) return void (await i.reply({ content: "Server only.", flags: 64 }));
    const me = i.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
      return void (await i.reply({ content: "I need the **Manage Roles** permission.", flags: 64 }));
    }

    await i.deferReply({ flags: 64 });

    const opt = (n: string) => i.options.getBoolean(n) ?? true;
    const groups: { label: string; roles: RoleSpec[] }[] = [];
    if (opt("staff"))         groups.push({ label: "Staff",         roles: STAFF });
    if (opt("ranks")) {
      groups.push({ label: "Command",  roles: COMMAND });
      groups.push({ label: "Officers", roles: OFFICERS });
      groups.push({ label: "Enlisted", roles: ENLISTED });
    }
    if (opt("factions"))      groups.push({ label: "Factions",      roles: FACTIONS });
    if (opt("divisions"))     groups.push({ label: "Divisions",     roles: DIVISIONS });
    if (opt("members"))       groups.push({ label: "Members",       roles: MEMBER });
    if (opt("notifications")) groups.push({ label: "Notifications", roles: NOTIFY });
    if (opt("restrictions"))  groups.push({ label: "Restrictions",  roles: RESTRICTIONS });

    const existing = new Set(i.guild.roles.cache.map((r) => r.name.toLowerCase()));

    let created = 0;
    let skipped = 0;
    const errors: string[] = [];
    const summary: string[] = [];

    for (const g of groups) {
      let groupCreated = 0;
      for (const r of g.roles) {
        if (existing.has(r.name.toLowerCase())) {
          skipped++;
          continue;
        }
        try {
          const permsBitfield = r.perms ? r.perms.reduce((acc, p) => acc | p, 0n) : undefined;
          await i.guild.roles.create({
            name: r.name,
            color: r.color,
            hoist: r.hoist ?? false,
            mentionable: r.mentionable ?? false,
            permissions: permsBitfield,
            reason: `/rolesetup by ${i.user.tag}`,
          });
          created++;
          groupCreated++;
          existing.add(r.name.toLowerCase());
        } catch (e) {
          errors.push(`${r.name}: ${(e as Error).message}`);
        }
      }
      summary.push(`• **${g.label}**: ${groupCreated}/${g.roles.length} created`);
    }

    const out = [
      `**Role setup complete.**`,
      `Created **${created}**, skipped **${skipped}** (already existed).`,
      ``,
      ...summary,
      errors.length ? `\n⚠️ ${errors.length} issue(s):\n${errors.slice(0, 8).join("\n")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    await i.editReply(out.slice(0, 1900));
  },
};

export default cmd;
