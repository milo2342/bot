import type { Client, EmbedBuilder, Guild } from "discord.js";
import { logger } from "../logger.js";

/** Discord nickname max length. */
const NICK_MAX = 32;

/** Compose nickname in the canonical "CALLSIGN | NAME" format, truncating safely. */
export function formatNickname(callsign: string, name: string): string {
  const cs = (callsign || "").trim();
  const nm = (name || "").trim();
  let nick = "";
  if (cs && nm) nick = `${cs} | ${nm}`;
  else if (cs) nick = cs;
  else nick = nm;
  if (nick.length > NICK_MAX) nick = nick.slice(0, NICK_MAX);
  return nick;
}

/**
 * Set a guild member's nickname to "CALLSIGN | NAME".
 * Silently no-ops if the member can't be fetched, the bot lacks ManageNicknames,
 * or the target outranks the bot (e.g. server owner).
 */
export async function syncMemberNickname(
  guild: Guild,
  userId: string,
  callsign: string,
  name: string,
): Promise<{ ok: boolean; nickname: string; reason?: string }> {
  const nickname = formatNickname(callsign, name);
  if (!nickname) return { ok: false, nickname, reason: "empty" };
  try {
    const member = await guild.members.fetch(userId);
    if (!member.manageable) {
      return { ok: false, nickname, reason: "not_manageable" };
    }
    if (member.nickname === nickname) return { ok: true, nickname };
    await member.setNickname(nickname, "FDF roster sync");
    return { ok: true, nickname };
  } catch (err) {
    logger.warn(
      { err, userId, guildId: guild.id, nickname },
      "Could not set member nickname",
    );
    return { ok: false, nickname, reason: "error" };
  }
}

/**
 * DM a user with the given embed. Returns true on success, false if the user has
 * DMs closed or any other failure occurs (we never want a failed DM to abort
 * the slash-command response).
 */
export async function dmUser(
  client: Client,
  userId: string,
  embed: EmbedBuilder,
): Promise<boolean> {
  try {
    const u = await client.users.fetch(userId);
    await u.send({ embeds: [embed] });
    return true;
  } catch (err) {
    logger.info({ userId, err: (err as Error).message }, "DM to user failed");
    return false;
  }
}
