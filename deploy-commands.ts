import "dotenv/config";
import { REST, Routes } from "discord.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Command } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const token = process.env.DISCORD_TOKEN!;
const clientId = process.env.DISCORD_CLIENT_ID!;
const guildId = process.env.DISCORD_GUILD_ID;

if (!token || !clientId) {
  console.error("Missing DISCORD_TOKEN or DISCORD_CLIENT_ID");
  process.exit(1);
}

const commands: unknown[] = [];
const dir = path.join(__dirname, "commands");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".js"))) {
  const url = pathToFileURL(path.join(dir, file)).href;
  const mod = (await import(url)) as { default?: Command };
  if (mod.default?.data) commands.push(mod.default.data.toJSON());
}

const rest = new REST({ version: "10" }).setToken(token);

console.log(`Deploying ${commands.length} commands...`);
if (guildId) {
  await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
  console.log(`Deployed to guild ${guildId} (instant)`);
} else {
  await rest.put(Routes.applicationCommands(clientId), { body: commands });
  console.log("Deployed globally (may take up to 1 hour to appear)");
}
