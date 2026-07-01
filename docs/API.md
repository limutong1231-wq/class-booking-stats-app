# API 设计文档

## 1. 通用约定

- Base URL：当前站点 `/api`
- 数据格式：除文件上传和 CSV 外均为 JSON
- 时间格式：ISO 8601 UTC 字符串
- 文本编码：UTF-8
- 鉴权：MVP 暂未开放客户端鉴权，后续接入 Supabase Auth

## 2. 通用错误格式

```json
{
  "error": "面向用户或开发者的错误信息"
}
```

建议状态码：

| 状态码 | 场景 |
| --- | --- |
| 400 | 请求参数或文件不合法 |
| 401/403 | 未认证或无权限（预留） |
| 404 | 资源不存在 |
| 409 | 图片或数据重复 |
| 500 | 服务端或数据库错误 |
| 503 | 外部服务或配置不可用 |

## 3. 接口清单

### `POST /api/vision`

接收单张课程截图并返回稳定的 Vision JSON；不访问数据库。

- Content-Type：`multipart/form-data`
- 文件字段：`image`
- 支持：JPEG、PNG、WebP
- 大小限制：10MB
- 成功响应：直接返回 `docs/VISION.md` 定义的 `VisionExtraction`，不增加动态 wrapper。
- `503`：缺少 OpenAI 配置。
- `502`：OpenAI 服务失败或结构化结果在重试后仍无效。

完整 Prompt、Schema、重试及人工确认数据契约见 [`VISION.md`](./VISION.md)。

### `POST /api/upload`

上传图片、生成哈希、检查重复、保存至 Storage、创建 `screenshot_uploads` 记录，并调用当前 Vision Provider。Mock/OpenAI 模式返回相同的 `extracted` 结构。

请求：`multipart/form-data`，字段 `image`。

成功响应：

```json
{
  "upload_id": "uuid",
  "image_url": "https://...",
  "image_hash": "sha256...",
  "provider": "mock",
  "extracted": {
    "schema_version": "1.0",
    "course_name": "课程名称",
    "class_time": "2026-06-30T11:30:00.000Z",
    "store_name": "门店",
    "coach_name": "教练",
    "attendees": [{ "username": "用户", "attendance_status": "checked_in" }],
    "raw_text": "OCR 原始文本",
    "warnings": [],
    "confidence": {
      "overall": 0.99,
      "course_name": 0.99,
      "class_time": 0.99,
      "store_name": 0.99,
      "coach_name": 0.99,
      "attendees": 0.99
    }
  }
}
```

### `POST /api/classes`

保存人工确认后的课程和学员数据。推荐请求格式为 `{ source_image_url, image_hash, vision }`，其中 `vision` 必须匹配 `VisionExtraction`；服务端负责映射兼容字段。旧版平铺请求在过渡期继续兼容。

请求主体包含课程字段、`source_image_url`、`image_hash`、`raw_ocr_text` 和 `attendees`。

成功状态：`201 Created`。

### `DELETE /api/classes/{id}`

删除课程；关联学员通过数据库外键级联删除。

成功状态：`204 No Content`。

### `GET /api/stats`

查询已签到用户统计。

| 参数 | 格式 | 说明 |
| --- | --- | --- |
| `month` | `YYYY-MM` | 月度筛选 |
| `quarter` | `YYYY-Q1` 至 `YYYY-Q4` | 季度筛选 |
| `username` | string | 用户名模糊查询 |

`month` 与 `quarter` 同时出现时，以 `month` 为准。

### `GET /api/export`

复用统计筛选参数，返回带 UTF-8 BOM 的 CSV 文件。

列：用户名、上课次数、最近上课时间。

## 4. 版本与兼容性

- 当前 API 版本：未版本化（MVP 内部接口）。
- 破坏性变更必须先更新 PRD、本文档和 CHANGELOG。
- 对外开放前应引入 `/api/v1` 或等价版本策略。

## 5. 待补充

- Auth token 和权限约定。
- 请求追踪 ID。
- OCR 超时与重试策略。
- API 自动化契约测试。
