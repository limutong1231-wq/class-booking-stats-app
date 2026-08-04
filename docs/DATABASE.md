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

## 11. Member CRM 身份兼容策略

- 稳定会员主键已预留为 `members.id` / `class_attendees.member_id`，Member CRM 优先使用该关联。
- 现有生产出勤记录的 `member_id` 尚未回填，因此兼容读取按完全一致的 `username` 分组，不自动合并别名、大小写差异或中英文变体。
- 兼容路由使用最早出勤 UUID，不使用显示名称作 URL 唯一标识。
- 不同昵称可能属于同一会员，是当前数据的已知身份风险；后续需通过明确审核的会员合并流程处理。
- Sprint 3 不新增 migration、不回填 `member_id`、不修改任何已保存课程或出勤数据。
