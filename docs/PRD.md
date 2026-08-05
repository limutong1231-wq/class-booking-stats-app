# 产品需求文档（PRD）

## 1. 文档信息

| 项目 | 内容 |
| --- | --- |
| 产品名称 | 团课约课截图统计 App |
| 文档状态 | Draft |
| 当前阶段 | Phase 2：真实 OpenAI Vision 识别 |
| 文档负责人 | 待指定 |
| 最近更新 | 2026-07-01 |

> 本文档是项目需求的唯一基准。后续开发必须先参考本文件；范围、规则或验收标准发生变化时，应先更新本文档再实施。

## 2. 产品背景

产品定位为 AI 团课教练助手。首个业务入口通过课程约课截图获取课程及学员信息，逐步支持多教练、多门店、多品牌、结构化导入、Dashboard 与 AI 数据分析。项目不依赖第三方官方 API，优先使用截图识别和人工确认流程降低接入成本与统计错误。

## 3. 产品目标

- 支持快速上传课程截图。
- 自动提取课程及学员信息。
- 入库前必须允许人工确认和修正。
- 准确统计已签到用户的上课次数。
- 支持按时间和用户名筛选并导出 CSV。

## 4. 非目标

- 不接入超级猩猩官方 API。
- MVP 不实现复杂权限、计费、消息通知或自动抓取。
- OCR 第一版不承诺完全自动化或零误差。

## 5. 目标用户

| 角色 | 核心需求 |
| --- | --- |
| 教练/运营人员 | 每日上传截图、核对名单、查看统计、导出结果 |
| 管理员（预留） | 管理账号、数据权限和系统配置 |

## 6. 核心用户流程

1. 用户进入上传页并选择课程截图。
2. 系统存储图片、生成哈希并检查重复上传。
3. OCR/AI adapter 返回课程信息和用户列表草稿。
4. 用户人工确认或修改识别结果。
5. 系统保存课程与学员记录。
6. 用户在统计页按月份、季度或用户名查询并导出 CSV。

## 7. MVP 功能范围

### 7.1 截图上传与确认

- 支持常见图片格式上传。
- 图片保存至 Supabase Storage。
- 使用图片哈希阻止重复课程截图入库。
- OCR 模块保持可替换接口。
- 入库前展示人工确认表单。

### 7.2 课程管理

- 展示课程名称、时间、门店、教练和人数。
- 支持查看课程用户及签到状态。
- 支持删除错误课程及其关联学员记录。

### 7.3 统计与导出

- 支持月度和季度筛选。
- 支持按用户名搜索。
- 默认仅统计 `checked_in = true` 的记录。
- 展示用户上课次数、最近上课时间和排行榜。
- 支持导出 CSV。

## 8. 业务规则

1. 一个已签到用户参加一节课计 1 次。
2. 同一课程、同一用户名最多计 1 次。
3. 相同图片哈希最多对应一条课程记录。
4. 未签到记录保留，但默认不进入上课次数统计。
5. 月度和季度边界按 `Asia/Shanghai` 时区计算。
6. OCR 结果未经人工确认不得写入正式课程统计数据。

## 9. 非功能需求

- 移动端优先，适合教练单手快速操作。
- 界面简洁、深色、关键操作反馈明确。
- 服务端密钥不得发送到客户端。
- 数据库约束必须承担最终去重职责。
- 核心页面应有可理解的加载、空状态和错误状态。

## 10. MVP 验收标准

- [ ] 可成功上传一张有效截图。
- [ ] 可查看并编辑 OCR 识别草稿。
- [ ] 可保存课程和去重后的用户名列表。
- [ ] 重复图片和同课程重复用户名不会重复统计。
- [ ] `/upload`、`/classes`、`/stats` 可正常访问和跳转。
- [ ] 月度统计结果符合业务规则。
- [ ] CSV 内容与当前筛选结果一致。
- [ ] TypeScript 检查及生产构建通过。

## 11. 待确认事项

- 真实 OCR/AI 服务提供商及费用预算。
- 用户名大小写、空格和别名归一化规则。
- Supabase Auth 的角色和数据隔离策略。
- 图片保留期限和删除策略。

## 12. 需求变更记录

| 日期 | 变更 | 原因 | 决策人 |
| --- | --- | --- | --- |
| 2026-06-30 | 建立 PRD 基线 | Sprint 0 文档治理 | 待指定 |
| 2026-06-30 | 产品定位升级为 AI 团课教练助手；确认长期数据模型 | Sprint 1 数据模型评审 | 待指定 |
| 2026-08-05 | 会员身份切换为 workspace 内稳定 member UUID，精确匹配且禁止自动合并 | Sprint 4 Identity Foundation | 已确认方案 A |

## 12.1 Sprint 4 Member Identity Foundation

- 默认 workspace 为 `coach-insight`，历史 attendance 仅在 `member_id` 为空时安全回填。
- 统一名称标准化为 NFKC、trim、空白折叠和英文大小写归一；不执行模糊匹配。
- 人工确认保存必须原子创建/复用 member、alias、课程和 attendance。
- 所有会员统计优先按 `member_id`，详情路由使用稳定会员 UUID。
- 本 Sprint 仅提供重复候选与合并预览契约，不执行真实合并。

## 13. Sprint 1 第一阶段范围

- 配置 Supabase Database 与 Storage 基础设施。
- 提供兼容现有 MVP 表的数据迁移 SQL。
- 提供 `.env.local` 示例和启动连接检查。
- 本阶段不新增 AI 识别、统计页面或其他业务功能。

## 14. Sprint 2 范围

- 接收单张课程截图并调用 OpenAI Vision。
- 使用版本化 Structured Outputs Schema 返回稳定 JSON。
- 对瞬时故障和无效结构化结果进行有限重试。
- AI 输出必须经过服务端运行时验证。
- 人工确认页与未来数据库写入共用同一个数据契约。
- 本阶段不将 Vision 输出写入数据库。

## 15. Sprint 2A 原始验收范围（已被第 16 节调整）

- `/upload` 每次只接收一张课程截图。
- 页面调用 `/api/vision`，展示课程、门店、教练、时间、用户和签到状态。
- 页面同时展示未经包装的标准 JSON，便于核对 Schema 稳定性。
- 失败时展示错误代码、调试 ID、原因和重试日志。
- 此阶段“不保存”的限制已由第 16 节 Mock 完整链路要求替代；仍不执行批量识别或新增统计功能。

## 16. Sprint 2 Mock 调整

- Vision 通过 `VISION_PROVIDER` 在 `mock` 与 `openai` 间切换。
- Mock Provider 从本地版本化 JSON fixture 读取结果，并执行与 OpenAI 相同的 Schema 校验。
- `/upload` 支持上传、识别、人工编辑、确认保存及跳转现有统计。
- 所有数据库写入基于人工确认后的 `VisionExtraction` JSON。
- 切换真实 OpenAI Provider 不得要求修改页面、上传或保存业务代码。

## 17. Sprint 3 范围

- 上传成功后自动进入独立人工确认页面。
- 人工确认页允许修改课程字段、用户名和签到状态。
- 确认保存后自动跳转课程详情。
- 月度和季度统计查询禁止缓存，保存后立即可见。
- Mock 验收数据至少包含已签到用户“王全祥”和“阿晨”，二者保存后分别统计 1 节。
- 本阶段不开发 Dashboard、AI 分析、批量能力或新的排行榜功能。

## 18. Sprint 4 范围

- 首页提供上传、课程记录、统计三个入口，并显示 Mock/Supabase 状态。
- 上传与确认页面移动端优先，突出待确认状态和保存操作。
- 课程详情明确区分已签到与已预约但不计入统计。
- 统计默认本月，展示会员课次、总签到人次、未计入人数并支持用户名搜索。
- Mock 验收用户为“王全祥”和“阿震”，两者均为已签到。
- 不开发登录、真实 OpenAI Vision、AI 分析、多门店管理、权限系统或复杂 Dashboard。

## 19. Sprint 5 范围

- 在不改变 UI/API 行为的前提下引入 feature、service、repository、types 分层。
- 页面和 API route 不得直接访问 Supabase 表或 Storage。
- 新增 Gym、Coach、Member、Course、ClassSession、Attendance、Upload、VisionJob canonical model。
- V2 migration 必须纯增量并保留现有 MVP 表作为兼容存储。
- 本阶段不增加任何用户功能。

## 20. Sprint 6 范围

- 新增会员列表和用户名搜索。
- 会员列表展示姓名、本月签到次数和总签到次数。
- 会员详情展示姓名、本月签到、最近课程和历史签到。
- Phase 1 以已签到记录中的 `username` 作为兼容会员身份键。
- 所有会员数据必须通过 MemberRepository、MemberService 和 feature facade 获取。
- 不修改既有上传流程。

### Phase 2：课程签到管理

- 课程详情按已签到、未签到展示全部预约会员。
- 教练可在课程详情切换会员签到状态，并通过显式保存操作统一提交。
- 保存后立即更新课程详情、会员中心和统计数据。
- 课程详情可进入会员详情；会员详情的课程记录可返回对应课程详情。
- 页面和组件不得直接访问 Supabase；写入必须经过 ClassService 与 ClassRepository。
- 保持 Mock Vision 与 Supabase 持久化链路兼容，不修改上传流程。

## 21. Production Feature 1：截图上传记录

- 首页“上传课程截图”入口进入单图选择页面。
- 图片写入 Supabase Storage 的 `class-screenshots` Bucket。
- Storage 成功后在 `screenshot_uploads` 创建独立上传记录，保存图片 URL、上传时间和上传状态。
- 成功完成现有识别流程后进入上传结果页，再由用户继续人工确认。
- Storage、数据库或识别失败必须向用户提供可理解的反馈。
- 页面不得直接访问 Supabase，上传记录读写必须通过 UploadService 与 UploadRepository。

## 22. Phase 2：真实 OpenAI Vision 识别

- 默认使用 `auto` Provider：配置有效 `OPENAI_API_KEY` 时优先 OpenAI，否则回退 Mock。
- 支持显式 `VISION_PROVIDER=openai` 或 `VISION_PROVIDER=mock`，便于生产校验和离线开发。
- OpenAI 模型由 `OPENAI_VISION_MODEL` 配置，默认 `gpt-5.4-mini`。
- 上传图片成功写入 Supabase Storage 后，将 Storage 图片 URL 作为 OpenAI Responses API 图像输入。
- Structured Outputs 严格返回 `course_name`、`class_datetime`、`studio_name`、`instructor_name`、`members`。
- 会员状态仅允许 `checked_in`、`reserved`、`absent`、`unknown`。
- 识别失败保留 Storage 图片和上传记录，标记 `recognition_failed`，不得写入课程及统计数据。
- 识别成功后进入结果页，再由用户进入人工确认并修改所有课程、会员及状态字段。

## 23. Sprint 2：真实数据统计 Dashboard

- `/statistics` 按 `Asia/Shanghai` 自然月读取已保存课程与出勤真实数据。
- 展示课程数、签到人次、未签到人次、平均到课、去重参与会员和签到率。
- 展示最近 10 节课程、教练课程、热门课程与会员出勤 Top 10，排名相同时按中文名称排序。
- 支持 `month=YYYY-MM` URL 参数、月份选择及前后月切换；非法参数回退当前月。
- 查询和聚合必须分别放在 Repository 与 Service，页面不得直接访问 Supabase。
- 保留 `/stats` 现有会员课次与 CSV 能力，不改变上传、识别、确认与保存链路。

## 24. Sprint 3：Member CRM

- `/members` 基于真实出勤记录展示累计参与、签到、未签到、签到率、本月与近 30 天签到。
- 列表支持中英文大小写不敏感搜索、安全 URL 参数、5 种排序和分页。
- `/members/[id]` 展示完整 KPI、近 12 个月补零趋势与可按签到状态筛选的课程历史。
- 会员身份优先使用 `member_id`；无关联的历史数据按精确昵称兼容聚合，不自动合并或修改数据。
- 所有自然月按 `Asia/Shanghai` 计算，近 30/90 天以服务端当前时间滚动计算。
- Repository 负责批量读取，Service 负责聚合及参数校验，页面不直接访问 Supabase。
