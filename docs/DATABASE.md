# 数据库设计文档

## 1. 基本信息

- 数据库：Supabase PostgreSQL
- 默认 schema：`public`
- 主键类型：UUID
- 时间类型：`timestamptz`
- 业务时区：`Asia/Shanghai`
- 基础迁移：`supabase/migrations/202606300001_sprint1_foundation.sql`
- V2 架构迁移：`supabase/migrations/202607010002_architecture_v2.sql`
- 截图上传迁移：`supabase/migrations/202607010003_screenshot_uploads.sql`
- 会员身份迁移：`supabase/migrations/202608050001_member_identity_foundation.sql`
- UUID 聚合修复：`supabase/migrations/202608050002_fix_member_identity_backfill_uuid.sql`

## 2. 实体关系

```text
workspaces ──< brands ──< stores
     │           └──────< course_types
     ├────< coaches ──< class_coaches >── classes
     ├────< members ──< member_aliases
     └────< imports ──< source_files / ai_extraction_runs
                                  │
classes ──< class_attendees >── members
```

删除课程时，通过外键级联删除关联学员记录。

## 3. 表定义

### 3.1 `classes`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | uuid | PK，默认 `gen_random_uuid()` | 课程 ID |
| `course_name` | text | NOT NULL | 课程名称 |
| `class_time` | timestamptz | NOT NULL | 上课时间 |
| `store_name` | text | NOT NULL，默认空字符串 | 门店名称 |
| `coach_name` | text | NOT NULL，默认空字符串 | 教练名称 |
| `source_image_url` | text | NOT NULL | 原始截图 URL |
| `image_hash` | text | NOT NULL，UNIQUE | 图片 SHA-256 |
| `raw_ocr_text` | text | 可空 | OCR 原始文本 |
| `created_at` | timestamptz | 默认 `now()` | 创建时间 |

### 3.2 `class_attendees`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | uuid | PK，默认 `gen_random_uuid()` | 记录 ID |
| `class_id` | uuid | FK，NOT NULL | 所属课程 |
| `username` | text | NOT NULL，非空检查 | 用户名 |
| `checked_in` | boolean | NOT NULL，默认 `true` | 是否签到 |
| `created_at` | timestamptz | 默认 `now()` | 创建时间 |

唯一约束：`(class_id, username)`。

### 3.3 `screenshot_uploads`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | uuid | PK，默认 `gen_random_uuid()` | 上传记录 ID |
| `image_url` | text | NOT NULL | Storage 公开 URL |
| `uploaded_at` | timestamptz | NOT NULL，默认 `now()` | 上传时间 |
| `upload_status` | text | NOT NULL | `uploaded`、`recognized` 或 `recognition_failed` |

## 4. 索引

| 索引 | 用途 |
| --- | --- |
| `classes_class_time_idx` | 按课程时间筛选和倒序展示 |
| `class_attendees_username_idx` | 用户名查询 |
| `class_attendees_checked_in_idx` | 签到状态过滤 |

## 5. 数据完整性规则

- 图片哈希由数据库唯一约束最终防重。
- 同一课程中的用户名由复合唯一约束最终防重。
- `class_id` 使用 `ON DELETE CASCADE`。
- 用户名写入前应去除首尾空格。

## 6. 权限与安全

- 两张业务表启用 Row Level Security。
- MVP 的数据库操作由 Next.js 服务端使用 Service Role 执行。
- Service Role Key 不得出现在客户端代码、日志或 Git 历史中。
- 接入 Auth 后，必须补充用户归属字段和 RLS policy。

## 7. 变更规范

1. 数据结构变更先更新 PRD 和本文档。
2. 使用可重复执行的 SQL migration。
3. 生产环境变更前验证备份和回滚方案。
4. 破坏性变更必须提供数据迁移计划。

## 8. 待规划

- 用户名标准化或别名映射表。
- 操作审计字段。
- 多租户和用户归属模型。
- Storage 对象生命周期策略。

## 9. Sprint 1 兼容策略

- 保留 `classes`、`class_attendees` 和旧字段，现有 API 可以继续运行。
- 长期模型字段以可空外键方式加入，待后续阶段回填和双写。
- `class-screenshots` 暂时保持公开，以兼容现有图片 URL；改为私有 Bucket 必须与签名 URL 改造同阶段完成。
- 所有新业务表已启用 RLS；当前仅由服务端 Service Role 访问，Auth policy 留待权限模型确认后添加。

## 10. Sprint 5 canonical model

V2 新增 `gyms`、`courses`、`class_sessions`、`attendances`、`uploads`、`vision_jobs`，并复用稳定身份表 `coaches`、`members`。迁移只新增对象，不修改当前页面依赖的 `classes`、`class_attendees`。

`class_sessions.legacy_class_id` 和 `attendances.legacy_attendee_id` 为后续可验证回填提供一对一映射。当前 Repository 继续读取 MVP 表，待双写与数据校验完成后再切换到 V2。

## 11. Member CRM 稳定身份策略

- 稳定会员主键已预留为 `members.id` / `class_attendees.member_id`，Member CRM 优先使用该关联。
- 默认 workspace 为 `coach-insight`；会员唯一身份使用 `members.id`。
- 标准化规则为 NFKC、trim、连续空白折叠和英文大小写归一；标点与 emoji 保留。
- `captured_username` 保留截图/确认时昵称，`username` 保持兼容原值。
- 新课程由 `create_class_with_member_identities` 原子写入 member、alias、class 与 attendance，禁止 N+1 和半成品数据。
- 仅 `member_id is null` 的旧记录允许 fallback；详情路由只接受 `members.id`。
- 合并功能未启用，不同昵称不会自动归并。详见 `docs/MEMBER_IDENTITY.md`。

生产回填结果（2026-08-05）：默认 workspace 1 个、member 22 个、有效
alias 22 条、attendance 22 条且 `member_id` 全部非空；原有课程仍为 1 节，
签到 21 条、未签到 1 条。修复 migration 移除了 PostgreSQL 不支持的 UUID
聚合，改为先确认唯一名称组再直接 join member。执行顺序和人工回滚方案见
`docs/MEMBER_IDENTITY.md`。
