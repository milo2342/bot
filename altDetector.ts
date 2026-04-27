import type { Guild, GuildMember } from "discord.js";

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function nameSimilarity(a: string, b: string): number {
  const x = a.toLowerCase().replace(/[^a-z0-9]/g, "");
  const y = b.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.includes(y) || y.includes(x)) return 0.85;
  const dist = levenshtein(x, y);
  const max = Math.max(x.length, y.length);
  return 1 - dist / max;
}

export interface AltCandidate {
  member: GuildMember;
  score: number;
  reasons: string[];
}

export function scoreMember(target: GuildMember, candidate: GuildMember): AltCandidate | null {
  if (target.id === candidate.id) return null;
  const reasons: string[] = [];
  let score = 0;

  const tName = target.user.username;
  const cName = candidate.user.username;
  const tDisplay = target.displayName;
  const cDisplay = candidate.displayName;

  const sim = Math.max(nameSimilarity(tName, cName), nameSimilarity(tDisplay, cDisplay));
  if (sim >= 0.6) {
    score += Math.round(sim * 40);
    reasons.push(`Similar username (${Math.round(sim * 100)}%)`);
  }

  const tCreated = target.user.createdTimestamp;
  const cCreated = candidate.user.createdTimestamp;
  const dayDiff = Math.abs(tCreated - cCreated) / 86_400_000;
  if (dayDiff < 7) {
    score += 20;
    reasons.push(`Accounts created ${dayDiff.toFixed(1)} days apart`);
  } else if (dayDiff < 30) {
    score += 10;
    reasons.push(`Accounts created ${dayDiff.toFixed(1)} days apart`);
  }

  const tJoin = target.joinedTimestamp ?? 0;
  const cJoin = candidate.joinedTimestamp ?? 0;
  if (tJoin && cJoin) {
    const minDiff = Math.abs(tJoin - cJoin) / 60_000;
    if (minDiff < 10) {
      score += 25;
      reasons.push(`Joined within ${minDiff.toFixed(1)} minutes of each other`);
    } else if (minDiff < 60) {
      score += 12;
      reasons.push(`Joined within ${minDiff.toFixed(0)} minutes`);
    }
  }

  if (target.user.avatar && target.user.avatar === candidate.user.avatar) {
    score += 30;
    reasons.push("Identical avatar hash");
  }

  const ageDays = (Date.now() - cCreated) / 86_400_000;
  if (ageDays < 30) {
    score += 10;
    reasons.push(`New account (${ageDays.toFixed(0)}d old)`);
  }

  if (candidate.roles.cache.size <= 1) {
    score += 5;
    reasons.push("No assigned roles");
  }

  if (score < 25) return null;
  return { member: candidate, score: Math.min(score, 100), reasons };
}

export async function findAlts(target: GuildMember, guild: Guild): Promise<AltCandidate[]> {
  const members = await guild.members.fetch();
  const results: AltCandidate[] = [];
  for (const m of members.values()) {
    const r = scoreMember(target, m);
    if (r) results.push(r);
  }
  return results.sort((a, b) => b.score - a.score);
}

export async function suspiciousAccounts(guild: Guild) {
  const members = await guild.members.fetch();
  const now = Date.now();
  return [...members.values()]
    .map((m) => {
      const ageDays = (now - m.user.createdTimestamp) / 86_400_000;
      const joinDays = m.joinedTimestamp ? (now - m.joinedTimestamp) / 86_400_000 : 999;
      let score = 0;
      const reasons: string[] = [];
      if (ageDays < 7) {
        score += 40;
        reasons.push(`Account ${ageDays.toFixed(1)}d old`);
      } else if (ageDays < 30) {
        score += 20;
        reasons.push(`Account ${ageDays.toFixed(0)}d old`);
      }
      if (joinDays < 1) {
        score += 15;
        reasons.push(`Joined ${joinDays.toFixed(1)}d ago`);
      }
      if (!m.user.avatar) {
        score += 10;
        reasons.push("Default avatar");
      }
      if (m.roles.cache.size <= 1) {
        score += 5;
        reasons.push("No roles");
      }
      return { member: m, score, reasons };
    })
    .filter((x) => x.score >= 30)
    .sort((a, b) => b.score - a.score);
}
