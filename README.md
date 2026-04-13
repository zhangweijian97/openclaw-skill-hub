# OpenClaw Skill Hub

> Visualize and manage all your OpenClaw Agent Skills

A local Web UI tool for scanning, viewing, and editing OpenClaw Agent Skills. Adapted from [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub) by @Backtthefuture.

## Features

- 🔍 **Scan Discovery** - Automatically scan all skill directories (built-in, extensions, workspace)
- 📊 **Aggregate Display** - Web UI shows all skills categorized by source
- ✏️ **Visual Editing** - Click to view and edit SKILL.md content
- 🔎 **Search & Filter** - Filter by source and search by name/description
- 🏷️ **Source Identification** - Clear labeling of skill origins (built-in/extension/workspace)

## Installation

```bash
cd ~/projects/openclaw-skill-hub
npm install
```

## Usage

### Development Mode

```bash
npm run dev
```

This starts both the backend server (on port 3457) and the Vite dev server.

### Production Build

```bash
npm run build
npm start
```

Or use the CLI command:

```bash
openclaw-skill-hub
```

The CLI will automatically build on first run if needed.

## Skill Directories

OpenClaw Skill Hub scans the following locations:

1. **Built-in Skills**: `~/.local/lib/node_modules/openclaw/skills/`
2. **Extension Skills**: `~/.openclaw/extensions/*/skills/`
3. **Workspace Skills**: `~/.openclaw/workspace/skills/`
4. **Extra Paths**: Set via `SKILL_HUB_EXTRA_PATHS` environment variable (comma or colon separated)

## API Endpoints

- `GET /api/scan` - Trigger a full scan
- `GET /api/skills` - Get all skills (supports `?source=` and `?search=` filters)
- `GET /api/skills/:id` - Get single skill detail
- `PUT /api/skills/:id` - Update skill content
- `GET /api/conflicts` - Get skill name conflicts
- `GET /api/stats` - Get statistics
- `GET /api/debug` - Diagnostic information

## Technology Stack

- **Backend**: Node.js + Fastify
- **Frontend**: React + Vite + Tailwind CSS
- **Language**: TypeScript

## Credits

This project is adapted from [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub) by [@Backtthefuture](https://github.com/Backtthefuture).

**Original License**: MIT

## License

MIT

## TODO

- GitHub sync (sync skills with GitHub repositories)
- Version history (track changes to SKILL.md)
- Trash/recycle bin (soft delete skills)
- Real-time file watching (WebSocket updates)
- Similarity detection (find duplicate or similar skills)
