# OpenClaw Skill Hub

> OpenClaw Agent Skills 可视化管理器

[English](./README.en.md) | **中文**

通过本地 Web UI 扫描、浏览、编辑和管理你机器上所有 OpenClaw Agent Skills。

适配自 [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub)，作者 [@Backtthefuture](https://github.com/Backtthefuture)。

## 功能

- 🔍 **扫描发现** — 自动扫描所有 skill 目录（内置、插件、工作区）
- 📊 **可视化展示** — 侧边栏、卡片网格、仪表盘
- ✏️ **在线编辑** — 在浏览器中查看和编辑 SKILL.md
- 📦 **版本历史** — 编辑前自动快照，可恢复任意版本
- 🗑️ **回收站** — 软删除，7天内可恢复
- ✅ **批量操作** — 多选批量删除
- ⚠️ **冲突检测** — 发现同名 skill
- 🔎 **搜索过滤** — 按名称、描述、来源搜索
- 🎨 **主题切换** — 日间/夜间模式
- 📐 **分组展示** — 按来源分组或平铺

## 安装

```bash
git clone https://github.com/zhangweijian97/skillmanager-openclaw.git
cd openclaw-skill-hub
npm install
```

## 使用

### 开发模式

```bash
npm run dev
```

同时启动后端服务（端口 3457）和 Vite 开发服务器（端口 5175）。

### 生产模式

```bash
npm run build
npm start
```

或直接使用 CLI 命令：

```bash
openclaw-skill-hub
```

CLI 会在首次运行时自动构建前端。

### 停止服务

在终端按 `Ctrl + C` 即可停止。

如果后台运行，可通过端口查找并停止：

```bash
lsof -i :3457          # 查看占用 3457 端口的进程
kill <PID>              # 停止对应进程
```

## 扫描目录

OpenClaw Skill Hub 会扫描以下位置：

| 来源 | 路径 |
|------|------|
| 内置 Skills | `~/.local/lib/node_modules/openclaw/skills/` |
| 插件 Skills | `~/.openclaw/extensions/*/skills/` |
| 工作区 Skills | `~/.openclaw/workspace/skills/` |
| 自定义路径 | 通过环境变量 `SKILL_HUB_EXTRA_PATHS` 设置（逗号或冒号分隔） |

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/scan` | 触发全量扫描 |
| GET | `/api/skills` | 获取所有 skills（支持 `?source=` 和 `?search=` 过滤） |
| GET | `/api/skills/:id` | 获取单个 skill 详情 |
| PUT | `/api/skills/:id/content` | 更新 skill 内容 |
| GET | `/api/conflicts` | 获取同名冲突 |
| GET | `/api/stats` | 获取统计数据 |
| GET | `/api/debug` | 诊断信息 |

## 技术栈

- **后端**：Node.js + Fastify
- **前端**：React + Vite + Tailwind CSS
- **语言**：TypeScript

## 致谢

本项目适配自 [Claude Skill Hub](https://github.com/Backtthefuture/claude-skill-hub)，作者 [@Backtthefuture](https://github.com/Backtthefuture)。

## 许可证

MIT
