# FDF Bot

A Discord bot for the FDF spreadsheet. **Touches only 5 sheet tabs and never
auto-creates new ones.**

## Sheets the bot touches

| Tab | Read | Write |
| --- | :-: | :-: |
| `FDF \| Roster`            | yes | yes (Discord ID column only) |
| `FDF \| Reserve Roster`    | yes | no  |
| `FDF \| Uniform Guidlines` | yes | no  |
| `FDF \| Vehicle Roster`    | yes | no  |
| `Employee Database`        | yes | yes |

If any of these tabs is missing the bot logs an error and refuses to write —
**it never creates a tab for you**.

## How `/add` works

1. The mod picks a rank (autocomplete is pulled live from `FDF | Roster` col E).
2. The bot finds the **first row** in `FDF | Roster` where the rank matches and
   the Discord ID column is empty.
3. It writes **only the Discord ID** into that row's Discord ID column. The
   call-sign / name / etc. that you typed into the sheet are left exactly as
   they were.
4. The full record (call-sign from the chosen slot + Discord ID, name, region,
   rank, date hired, movement date, FDF Status = `Active`) is written into
   `Employee Database` — either into an existing row for that user, or into
   the first empty row at/after the data start.
5. The member is DM'd a confirmation, and their Discord nickname is set to
   `CALLSIGN | NAME` (where the bot has permission).

If every slot for that rank is already filled, the bot tells the mod to add
another row in the sheet first.

## Status, strikes, warnings, LOA, terminations

These commands update the **existing** Employee Database row. They never
create new tabs.

* `/status` — opens the same dropdown as the sheet (Active, Semi-Active,
  Inactive, Suspended, LOA, Vacant, Reserve, Terminated, Resigned, Management,
  Exempt, Handpicked To DHS, Handpicked to SP) and writes the choice into
  column E (FDF STATUS).
* `/strike`, `/warn`, `/loa` — append a timestamped line to column K (NOTES).
  Active strikes flip column L (Strikes) to `TRUE`; clearing them flips it back.
* `/loa` also flips FDF Status to `LOA`.
* `/terminate`, `/resign` — set FDF Status to `Terminated` / `Resigned` and
  free the member's row in `FDF | Roster` (clears their Discord ID cell so the
  slot can be reused).
* `/reinstate` — sets FDF Status back to `Active`. Use `/add` afterwards to
  put them back on the roster.
* `/move` — promotes/demotes a member: frees their old roster slot, claims a
  new one for the new rank, updates rank/call-sign/movement date in Employee
  Database, renames their Discord nickname, and DMs them. The reply embed uses
  the same red "Member Moved" style shown in the screenshot.

Every change command DMs the affected member with the same embed (when their
DMs are open) and footers every embed with the requesting mod's
`# CALLSIGN | NAME` (looked up live from Employee Database).

## Slash commands

| Command | What it does |
| --- | --- |
| `/add user name rank region [date_hired] [movement_date]` | Onboard a new member. |
| `/move user rank [reason]`                                | Move a member to a new rank. |
| `/status user status [reason]`                            | Set FDF Status from the dropdown. |
| `/lookup user`                                            | Show roster row + active records. |
| `/strike user reason [duration]`                          | Issue a strike (auto-expires if you give a duration). |
| `/warn user reason [duration]`                            | Issue a warning. |
| `/loa user reason [duration]`                             | Place a member on LOA. |
| `/clear user kind:user`                                   | Clear all active strikes/warns/LOAs for a user. |
| `/clear record id:<id>`                                   | Clear a single record by ID. |
| `/list user`                                              | List a member's active records. |
| `/terminate user reason`                                  | Terminate a member. |
| `/resign user reason`                                     | Mark a member as resigned. |
| `/reinstate user`                                         | Reinstate a previously terminated/resigned member. |
| `/ranks [refresh]`                                        | List ranks pulled from the Roster. |
| `/perms list \| add \| remove`                            | Manage who can use the bot (owners only). |

## Configuration

Copy `.env.example` to `.env` and fill in:

```
DISCORD_TOKEN=...
DISCORD_CLIENT_ID=...
SPREADSHEET_ID=...                  # the FDF spreadsheet ID or full URL
GOOGLE_SERVICE_ACCOUNT_JSON={...}   # full service-account JSON (one line)
BOT_OWNER_ID=...                    # permanent owner Discord ID
DEV_GUILD_ID=...                    # optional: register commands instantly to one guild
DATA_DIR=./data                     # local JSON store for moderation history
PORT=8080                           # keepalive HTTP port
```

The Google service account must be granted **Editor** access on the spreadsheet.

## Local data

The bot keeps moderation history in JSON files under `DATA_DIR` (default
`./data`):

* `moderation.json` — strikes / warns / LOA records
* `status.json`     — termination / resignation history
* `permissions.json` — owners + allowed users + allowed roles

These exist so `/clear`, `/list`, and auto-expiry work without polluting your
spreadsheet with extra tabs. The Employee Database row remains the single
visible source of truth.

## Deployment

Built for Replit / JustRunMy.App. The repo includes a small Express keepalive
server bound to `PORT` so the host doesn't kill the process.

```bash
pnpm --filter @workspace/fdf-bot run start
```
