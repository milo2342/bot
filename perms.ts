import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import {
  addPermissionEntry,
  getPermissions,
  isOwner,
  permanentOwnerId,
  removePermissionEntry,
} from "../permissions.js";
import { buildActionEmbed, COLORS } from "../embeds.js";
import type { BotCommand } from "./types.js";

const data = new SlashCommandBuilder()
  .setName("perms")
  .setDescription("Manage who can use the bot's mod commands. Owners only.")
  .addSubcommand((s) =>
    s
      .setName("list")
      .setDescription("Show owners + allowed users + allowed roles"),
  )
  .addSubcommand((s) =>
    s
      .setName("add")
      .setDescription("Grant access")
      .addStringOption((o) =>
        o
          .setName("type")
          .setDescription("owner | user | role")
          .setRequired(true)
          .addChoices(
            { name: "owner", value: "owner" },
            { name: "user", value: "user" },
            { name: "role", value: "role" },
          ),
      )
      .addStringOption((o) =>
        o
          .setName("id")
          .setDescription("Discord user ID or role ID")
          .setRequired(true),
      ),
  )
  .addSubcommand((s) =>
    s
      .setName("remove")
      .setDescription("Revoke access")
      .addStringOption((o) =>
        o
          .setName("type")
          .setDescription("owner | user | role")
          .setRequired(true)
          .addChoices(
            { name: "owner", value: "owner" },
            { name: "user", value: "user" },
            { name: "role", value: "role" },
          ),
      )
      .addStringOption((o) =>
        o.setName("id").setDescription("Discord user/role ID").setRequired(true),
      ),
  );

async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ ephemeral: true });

  if (!(await isOwner(interaction.user.id))) {
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Owners only",
          color: COLORS.error,
          description: "Only bot owners can manage permissions.",
        }),
      ],
    });
    return;
  }

  const sub = interaction.options.getSubcommand();
  const store = await getPermissions(true);

  if (sub === "list") {
    const fmt = (set: Set<string>) =>
      set.size === 0 ? "_(none)_" : Array.from(set).map((x) => `\`${x}\``).join(", ");
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: "Permissions",
          color: COLORS.info,
          description: `Permanent owner: \`${permanentOwnerId()}\``,
          fields: [
            { name: "Owners", value: fmt(store.owners) },
            { name: "Allowed users", value: fmt(store.allowedUsers) },
            { name: "Allowed roles", value: fmt(store.allowedRoles) },
          ],
        }),
      ],
    });
    return;
  }

  const type = interaction.options.getString("type", true) as
    | "owner"
    | "user"
    | "role";
  const id = interaction.options.getString("id", true).trim();

  if (sub === "add") {
    const added = await addPermissionEntry(type, id);
    await interaction.editReply({
      embeds: [
        buildActionEmbed({
          interaction,
          title: added ? "Granted" : "Already had access",
          color: added ? COLORS.added : COLORS.neutral,
          description: `${type} \`${id}\` ${added ? "added" : "was already in the list"}.`,
        }),
      ],
    });
    return;
  }

  // remove
  const removed = await removePermissionEntry(type, id);
  await interaction.editReply({
    embeds: [
      buildActionEmbed({
        interaction,
        title: removed ? "Revoked" : "Not found",
        color: removed ? COLORS.cleared : COLORS.neutral,
        description:
          type === "owner" && id === permanentOwnerId()
            ? "The permanent owner cannot be removed."
            : `${type} \`${id}\` ${removed ? "removed" : "was not in the list"}.`,
      }),
    ],
  });
}

export const permsCommand: BotCommand = { data, requiresAccess: false, execute };
