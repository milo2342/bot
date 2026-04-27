import { ChannelType } from "discord.js";

export type ChannelKind = "text" | "voice" | "announcement";

export interface ChannelSpec {
  name: string;
  kind: ChannelKind;
  locked?: boolean;
}

export interface CategorySpec {
  name: string;
  locked?: boolean;
  channels: ChannelSpec[];
}

export const SERVER_TEMPLATE: CategorySpec[] = [
  {
    name: "🔓 | Starting Point",
    channels: [
      { name: "welcome", kind: "text" },
      { name: "reaction-roles", kind: "text" },
      { name: "information", kind: "text" },
      { name: "server-rules", kind: "text" },
    ],
  },
  {
    name: "📣 | Information",
    channels: [
      { name: "announcements", kind: "announcement" },
      { name: "server-status", kind: "text" },
      { name: "giveaways", kind: "text" },
      { name: "events", kind: "text" },
      { name: "Server Meeting", kind: "voice" },
    ],
  },
  {
    name: "📰 | Updates",
    channels: [
      { name: "updates", kind: "text" },
      { name: "change-logs", kind: "text" },
      { name: "bug-reports", kind: "text" },
      { name: "suggestions", kind: "text" },
    ],
  },
  {
    name: "💬 Server General",
    channels: [
      { name: "general-chat", kind: "text" },
      { name: "off-topic", kind: "text" },
      { name: "bot-commands", kind: "text" },
      { name: "clips", kind: "text" },
      { name: "memes", kind: "text" },
      { name: "Hangout 1", kind: "voice" },
      { name: "Hangout 2", kind: "voice" },
      { name: "Sabela 77", kind: "voice", locked: true },
    ],
  },
  {
    name: "🎟 | Support",
    channels: [
      { name: "ticket-selection", kind: "text" },
      { name: "request-roles", kind: "text" },
    ],
  },
  {
    name: "📌 | Get Involved",
    channels: [
      { name: "news", kind: "text" },
      { name: "faction-applications", kind: "text" },
      { name: "civ-faction", kind: "text" },
      { name: "kaq-faction", kind: "text", locked: true },
      { name: "fca-faction", kind: "text" },
      { name: "ucg-faction", kind: "text" },
      { name: "kaq-appy-apps", kind: "text", locked: true },
      { name: "fca-appy-apps", kind: "text", locked: true },
      { name: "ucg-appy-apps", kind: "text", locked: true },
    ],
  },
  {
    name: "⚔ | Kindom of Al-Qamar",
    channels: [
      { name: "kaq-notices", kind: "text", locked: true },
      { name: "kaq-chat", kind: "text" },
      { name: "kaq-faction-photos", kind: "text" },
      { name: "KAQ Unicom", kind: "voice", locked: true },
    ],
  },
  {
    name: "🛡 Frontier Command Authority",
    channels: [
      { name: "fca-notices", kind: "text", locked: true },
      { name: "fca-chat", kind: "text" },
      { name: "fca-faction-photos", kind: "text" },
      { name: "FCA Unicom", kind: "voice", locked: true },
    ],
  },
  {
    name: "🌐 Unified Continental Guard",
    channels: [
      { name: "ucg-notices", kind: "text", locked: true },
      { name: "ucg-chat", kind: "text" },
      { name: "ucg-faction-photos", kind: "text" },
      { name: "UCG Unicom", kind: "voice", locked: true },
    ],
  },
  {
    name: "🌳 | Leadership",
    locked: true,
    channels: [
      { name: "announcements", kind: "announcement" },
      { name: "leader-discussions", kind: "text" },
      { name: "command-discussions", kind: "text" },
      { name: "faction-dev-suggestion", kind: "text" },
      { name: "clockins", kind: "text" },
      { name: "Council Office", kind: "voice" },
    ],
  },
  {
    name: "🎙 | Staff Voice's",
    channels: [
      { name: "Staff Waiting", kind: "voice" },
      { name: "Staff Voice 1", kind: "voice", locked: true },
      { name: "Staff Voice 2", kind: "voice", locked: true },
      { name: "Staff Voice 3", kind: "voice", locked: true },
    ],
  },
  {
    name: "⚙ | Management",
    locked: true,
    channels: [
      { name: "announcements", kind: "announcement" },
      { name: "mgmt-chat", kind: "text" },
      { name: "mgmt-cmds", kind: "text" },
      { name: "alerts", kind: "text" },
      { name: "dev-todo", kind: "text" },
    ],
  },
  {
    name: "🏛 | Management Offices",
    locked: true,
    channels: [
      { name: "Management Waiting", kind: "voice" },
      { name: "─────────────", kind: "voice" },
      { name: "Ren's Castle", kind: "voice" },
      { name: "Knight's Office", kind: "voice" },
      { name: "Caesar's Paradise", kind: "voice" },
      { name: "Cotton's FOB", kind: "voice" },
      { name: "Ryan's Repository", kind: "voice" },
      { name: "The War Room ★★★★", kind: "voice" },
      { name: "Phillip's Tap", kind: "voice" },
      { name: "Williamsburg", kind: "voice" },
      { name: "USCENTCOM", kind: "voice" },
    ],
  },
];

export function discordChannelType(kind: ChannelKind): ChannelType {
  switch (kind) {
    case "voice":
      return ChannelType.GuildVoice;
    case "announcement":
      return ChannelType.GuildAnnouncement;
    default:
      return ChannelType.GuildText;
  }
}
