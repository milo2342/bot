# Discord Mod Bot

Full-featured Discord bot: 45 slash commands covering moderation, alt detection, rules, announcements, link tracking, updates/changelog, welcome/goodbye, roles, polls, reminders, a complete ticket system, and a `/server-startup` command that builds out a full server structure.

## One-time Discord Portal setup

In the Developer Portal → your app → **Bot**, enable BOTH privileged intents:

- SERVER MEMBERS INTENT
- MESSAGE CONTENT INTENT

## Setup

```bash
npm install
cp .env.example .env   # then fill in DISCORD_TOKEN and DISCORD_CLIENT_ID
npm run deploy         # registers all slash commands
npm start              # starts the bot
```

## Highlight commands

- `/server-startup` — builds the full category/channel structure shown in the design (admin only). Pass `wipe:true` to delete existing channels first.
- `/ticket-setup` — configure support role, ticket category, and log channel.
- `/ticket-panel` — post the ticket-selection panel with a dropdown.
- `/ticket close|add|remove|rename` — manage the current ticket from inside it.

## Invite link

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```
