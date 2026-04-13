# OpenClaw Skill Hub

> Visual skill manager for OpenClaw Agent Skills

**中文** | [English](./README.md)

A local Web UI tool for scanning, viewing, editing, and managing all your OpenClaw Agent Skills.

Adapted from [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub) by [@Backtthefuture](https://github.com/Backtthefuture).

## Features

- 🔍 **Scan Discovery** — Automatically scan all skill directories (built-in, extensions, workspace)
- 📊 **Visual Display** — Sidebar, card grid, dashboard
- ✏️ **In-Browser Editing** — View and edit SKILL.md in the browser
- 📦 **Version History** — Auto-snapshot before edits, restore any version
- 🗑️ **Trash / Recycle** — Soft delete with 7-day recovery
- ✅ **Batch Operations** — Multi-select and bulk delete
- ⚠️ **Conflict Detection** — Find same-name skills across sources
- 🔎 **Search & Filter** — By name, description, source
- 🎨 **Theme Toggle** — Dark / Light mode
- 📐 **Grouping** — By source or flat view

## Installation

```bash
git clone https://github.com/zhangweijian97/skillmanager-openclaw.git
cd openclaw-skill-hub
npm install
```

## Usage

### Development Mode

```bash
npm run dev
```

Starts both the backend server (port 3457) and Vite dev server (port 5175).

### Production Build

```bash
npm run build
npm start
```

Or use the CLI:

```bash
openclaw-skill-hub
```

The CLI will auto-build the frontend on first run.

### Stopping the Server

Press `Ctrl + C` in the terminal to stop.

If running in the background, find and kill the process:

```bash
lsof -i :3457          # Find the process on port 3457
kill <PID>              # Kill it
```

## Scanned Directories

| Source | Path |
|--------|------|
| Built-in Skills | `~/.local/lib/node_modules/openclaw/skills/` |
| Extension Skills | `~/.openclaw/extensions/*/skills/` |
| Workspace Skills | `~/.openclaw/workspace/skills/` |
| Custom Paths | Via `SKILL_HUB_EXTRA_PATHS` env var (comma or colon separated) |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/scan` | Trigger full scan |
| GET | `/api/skills` | Get all skills (`?source=` and `?search=` filters) |
| GET | `/api/skills/:id` | Get single skill detail |
| PUT | `/api/skills/:id/content` | Update skill content |
| GET | `/api/conflicts` | Get name conflicts |
| GET | `/api/stats` | Get statistics |
| GET | `/api/debug` | Diagnostic info |

## Tech Stack

- **Backend**: Node.js + Fastify
- **Frontend**: React + Vite + Tailwind CSS
- **Language**: TypeScript

## Credits

Adapted from [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub) by [@Backtthefuture](https://github.com/Backtthefuture).

## License

MIT
