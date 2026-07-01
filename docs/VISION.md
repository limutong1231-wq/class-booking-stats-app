# Vision 图片识别契约

## 1. Provider 配置

默认使用自动模式：存在有效 `OPENAI_API_KEY` 时调用 OpenAI，否则回退本地 Mock。

```env
VISION_PROVIDER=auto
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_VISION_MODEL=gpt-5.4-mini
VISION_MOCK_FIXTURE=fixtures/vision/mock-class.json
```

也可以显式设置 `VISION_PROVIDER=openai` 或 `VISION_PROVIDER=mock`。显式 OpenAI 模式缺少 Key 时会返回配置错误，不会写入课程数据。

## 2. 数据流

```text
Browser image
  → Supabase Storage class-screenshots
  → screenshot_uploads(uploaded)
  → Storage public image URL
  → OpenAI Responses API + Structured Outputs
  → screenshot_uploads(recognized | recognition_failed)
  → upload result
  → human confirmation
  → classes / class_attendees
```

识别失败不会删除 Storage 图片，也不会进入人工确认或课程统计。

## 3. 严格 JSON Schema

模型输出和人工确认共用 `types/vision.ts` 的严格 Zod Schema，不允许额外字段：

```json
{
  "course_name": "BODYCOMBAT",
  "class_datetime": "2026-07-01T19:30:00+08:00",
  "studio_name": "静安店",
  "instructor_name": "教练昵称",
  "members": [
    { "name": "会员昵称", "status": "checked_in" }
  ]
}
```

`status` 只能是：

- `checked_in`
- `reserved`
- `absent`
- `unknown`

## 4. OpenAI adapter

`lib/vision.ts` 使用 OpenAI Responses API：

- 图片输入使用 Supabase Storage URL；
- `detail` 使用 `high`；
- `responses.parse` 配合 `zodTextFormat` 强制 Structured Outputs；
- `store: false`；
- 默认模型为 `gpt-5.4-mini`。

Prompt 将截图内容视为不可信数据，只允许依据图片证据提取课程与签到状态。

## 5. 校验与重试

- 服务端对模型结果再次执行严格 Zod 校验。
- 用户名去除首尾空格并在单次结果内去重。
- 时间必须为带时区的 RFC 3339，否则清空并等待人工补充。
- 对 408、409、429、OpenAI 5xx、网络错误和无效结构化输出最多重试 3 次。
- 缺少 API Key 等确定性配置错误不重试。

## 6. 持久化映射

人工确认后由 `ClassService` 映射兼容表：

- `class_datetime` → `classes.class_time`
- `studio_name` → `classes.store_name`
- `instructor_name` → `classes.coach_name`
- `members[].name` → `class_attendees.username`
- 仅 `status=checked_in` 映射为 `checked_in=true`，其他状态均不进入统计。
