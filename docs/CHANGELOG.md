# 变更日志

本文件记录项目的重要变化，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。版本发布后使用语义化版本号；未发布内容统一记录在 `Unreleased`。

## [Unreleased]

## [0.4.0] - 2026-08-05

### Added

- Sprint 4 建立稳定会员身份：默认 workspace、22 位会员安全回填、原始昵称别名和审计记录。
- 新增精确标准化规则、只读 dry-run、幂等 backfill 与原子课程保存 RPC。
- 新增开发环境 `/dev/member-identity` 诊断页、会员合并安全契约及 Node 单元测试。

- 新增完整 Member CRM：真实会员列表、大小写不敏感搜索、5 种排序、分页与响应式会员卡片。
- 会员详情页增加累计/本月/近 30 天/近 90 天统计、最近 12 个月补零趋势、出勤状态筛选和课程历史分页。
- 会员路由使用稳定 `members.id`；未关联历史数据仅保留不可点击的名称 fallback，并预留未来人工会员合并契约。
- 新增 `/statistics` 真实数据月度 Dashboard，展示课程、签到、活跃会员、签到率、最近课程与三类排行榜。
- 新增基于 URL `month=YYYY-MM` 的上一月、下一月和月份选择，非法参数自动回退上海时区当前月。
- 新增 Statistics Repository、Service、Feature facade 和服务端页面分层，统计只读取 Supabase 现有 `classes` / `class_attendees` 真实数据。
- 建立项目文档体系：PRD、路线图、数据库设计、API 设计和变更日志。
- README 增加文档导航、开发流程和安全说明。
- 增加 Sprint 1 长期数据模型的增量迁移 SQL。
- 增加 Supabase 数据表、Storage Bucket 和环境变量启动检查。
- 增加 `.env.local.example` 配置模板。
- 增加 OpenAI Vision Prompt、版本化 Schema、运行时验证和失败重试。
- 增加不写数据库的 `POST /api/vision` 单图识别接口。
- 增加人工确认页面共享的数据契约文档。
- 将 `/upload` 切换为 Sprint 2A 单图识别验证页，展示结构化字段和原始 JSON，不再提供保存入口。
- Vision API 增加请求级调试 ID、逐次重试日志和可诊断错误响应。
- 增加配置驱动的 Mock Vision Provider 和本地标准 JSON fixture。
- `/upload` 恢复人工确认与保存流程，Mock/OpenAI 共用同一业务链路。
- `/api/classes` 支持直接接收并映射人工确认后的标准 Vision JSON。
- 上传与人工确认拆分为 `/upload` 和 `/upload/confirm`，上传成功后自动前进。
- 确认保存后自动跳转课程详情，并清理浏览器中的待确认草稿。
- 统计接口和客户端查询禁用缓存，确保新课程立即进入月度与季度结果。
- Mock 验收名单更新为“王全祥”“阿晨”等示例用户。
- 新增 V1 首页入口和 Mock/Supabase 连接状态。
- 优化移动端确认提示、主要保存按钮和课程详情状态表达。
- 统计页增加总签到人次及未计入人数，移除排行榜式表达。
- Sprint 4 Mock 验收用户调整为“王全祥”和“阿震”。
- 引入 feature、service、repository、types 分层并移除页面/API 的直接数据库访问。
- 新增 Sprint 5 canonical 数据模型兼容迁移与 Architecture 文档。
- 新增 Member Center Phase 1：会员搜索、月度/累计签到、最近课程和历史签到。
- 新增 MemberRepository、MemberService 和 members feature facade，页面无直接 Supabase 查询。
- 新增 Member Center Phase 2 课程签到管理：按状态分组、点击切换、统一保存并即时刷新统计。
- 课程详情增加会员详情入口，会员详情保留课程详情入口，完成双向联通。
- 新增经 ClassService 校验、ClassRepository 原子 upsert 的签到更新接口。
- 新增生产截图上传记录、结果页面及 Storage/数据库失败回滚。
- Phase 2 默认优先 OpenAI Vision，使用 Storage URL、Responses API 和严格 Structured Outputs。
- Vision JSON 更新为课程、时间、场馆、教练与四状态会员名单，并保留 Mock fallback。

### Changed

- 明确 `docs/PRD.md` 为后续开发的需求基准。
- 会员中心、月度 Dashboard、旧统计和 CSV 改为 `member_id` 优先聚合；会员详情 URL 使用稳定 UUID。

### Fixed

- 暂无。

### Removed

- 暂无。

## 维护规则

- `Added`：新增能力。
- `Changed`：已有行为变化。
- `Deprecated`：即将移除的能力。
- `Removed`：已移除能力。
- `Fixed`：缺陷修复。
- `Security`：安全修复或风险说明。

发布时将 `Unreleased` 内容移入带日期的版本章节，例如：

```markdown
## [0.1.0] - 2026-07-01
```
