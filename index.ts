import { addCommand } from "./add.js";
import { moveCommand } from "./move.js";
import { statusCommand } from "./status.js";
import { lookupCommand } from "./lookup.js";
import { strikeCommand } from "./strike.js";
import { warnCommand } from "./warn.js";
import { loaCommand } from "./loa.js";
import { clearCommand } from "./clear.js";
import { listCommand } from "./list.js";
import { terminateCommand } from "./terminate.js";
import { resignCommand } from "./resign.js";
import { reinstateCommand } from "./reinstate.js";
import { permsCommand } from "./perms.js";
import { ranksCommand } from "./ranks.js";
import type { BotCommand } from "./types.js";

export const allCommands: BotCommand[] = [
  addCommand,
  moveCommand,
  statusCommand,
  lookupCommand,
  strikeCommand,
  warnCommand,
  loaCommand,
  clearCommand,
  listCommand,
  terminateCommand,
  resignCommand,
  reinstateCommand,
  permsCommand,
  ranksCommand,
];

export function buildCommandMap(): Map<string, BotCommand> {
  const m = new Map<string, BotCommand>();
  for (const c of allCommands) m.set(c.data.name, c);
  return m;
}
