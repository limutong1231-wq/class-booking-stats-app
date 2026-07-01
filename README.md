# 团课约课截图统计 App

通过“截图上传 → OCR/AI 识别 → 人工确认 → 数据入库 → 自动统计”流程，统计课程用户在月度或季度内的上课次数。

> 项目处于 MVP 阶段。任何功能开发、接口调整或数据库变更，都必须先核对并更新 [`docs/PRD.md`](./docs/PRD.md)。

## 文档导航

| 文档 | 用途 |
| --- | --- |
| [`docs/PRD.md`](./docs/PRD.md) | 产品范围、业务规则、验收标准；后续开发的需求基准 |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md) | 阶段目标、优先级与交付计划 |
| [`docs/DATABASE.md`](./docs/DATABASE.md) | 数据模型、约束、迁移与安全策略 |
| [`docs/API.md`](./docs/API.md) | API 契约、错误格式与接口清单 |
| [`docs/VISION.md`](./docs/VISION.md) | Vision Prompt、标准 JSON、重试与人工确认契约 |
| [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) | 版本和重要变更记录 |
| [`docs/Architecture.md`](./docs/Architecture.md) | 分层架构、V2 ER 模型与数据流 |

## 技术栈

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase Database / Storage
- 可替换 OCR/AI adapter

## 本地开发

1. 安装依赖：`npm install`
2. 复制 `.env.local.example` 为 `.env.local` 并填写 Supabase 配置
3. 在 Supabase SQL Editor 执行 `supabase/migrations/202606300001_sprint1_foundation.sql`
4. 执行连接检查：`npm run check:supabase`
5. 启动开发服务：`npm run dev`（启动前会自动再次检查 Supabase）

## 质量检查

```bash
npm run typecheck
npm run build
```

## Supabase 启动检查

`npm run dev` 会先检查：

- 必需环境变量是否完整；
- Sprint 1 所需数据表是否存在并可访问；
- `class-screenshots` Storage Bucket 是否存在并可访问。

检查失败时不会启动 Next.js，终端会提示缺失的配置或迁移步骤。

## 变更流程

1. 开发前阅读 `docs/PRD.md`，确认需求在当前范围内。
2. 需求变化先更新 PRD，再修改代码。
3. 数据库或 API 变化同步更新对应文档。
4. 完成开发后更新 `docs/CHANGELOG.md`。

## 安全提示

`SUPABASE_SERVICE_ROLE_KEY` 只能保存在服务端环境变量中，不得提交到 Git 或暴露给浏览器。
