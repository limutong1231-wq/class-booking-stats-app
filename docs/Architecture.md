# Architecture

## 1. Architectural goals

Sprint 5 introduces a layered architecture without changing the MVP UI or HTTP contracts. The active production tables remain `classes` and `class_attendees`; the V2 canonical model is added through an additive migration and can be adopted through later dual-write/backfill sprints.

Dependency direction is one-way:

```text
app / components
       ↓
features / API routes
       ↓
services
       ↓
repositories
       ↓
Supabase Database / Storage
```

UI and route handlers must not import the Supabase client or reference table names.

## 2. Directory structure

```text
app/                  Next.js pages and thin API transport adapters
components/           Presentational and interactive UI components
features/
  home/               Home-page server query facade
  classes/            Class-list/detail server query facade
  members/            Member-list/detail server query facade
  statistics/         Monthly dashboard server query facade
  uploads/            Browser draft/session handoff
services/
  class.service.ts    Validation, Vision-to-persistence mapping, class orchestration
  stats.service.ts    Attendance aggregation and summary rules
  upload.service.ts   Hashing, duplicate detection, Vision and Storage orchestration
  vision.service.ts   Provider selection, prompt, retry and output normalization
  system.service.ts   Runtime health/status composition
  member.service.ts   Member CRM aggregation, search, sorting, paging and trends
  statistics.service.ts Monthly KPI and ranking aggregation
repositories/
  class.repository.ts       Legacy class persistence adapter
  attendance.repository.ts  Attendance fact queries
  upload.repository.ts      Storage persistence
  member.repository.ts      Batched member attendance fact reads
  statistics.repository.ts  Monthly class and attendance fact reads
  supabase/client.ts         Server-only Supabase client factory
types/
  domain.ts            Canonical domain entities
  classes.ts           Class DTOs and compatibility inputs
  stats.ts             Statistics contracts
  upload.ts            Upload workflow contracts
  vision.ts            Versioned Vision schema and types
  members.ts           Member Center view contracts
  stats.ts             Legacy statistics and monthly Dashboard contracts
```

## 3. Canonical ER model

```mermaid
erDiagram
    GYM ||--o{ COACH : "home gym"
    GYM ||--o{ MEMBER : "home gym"
    GYM ||--o{ COURSE : offers
    GYM ||--o{ UPLOAD : owns
    UPLOAD ||--o{ VISION_JOB : processed_by
    GYM ||--o{ CLASS_SESSION : hosts
    COURSE ||--o{ CLASS_SESSION : schedules
    COACH ||--o{ CLASS_SESSION : teaches
    UPLOAD o|--o{ CLASS_SESSION : creates
    CLASS_SESSION ||--o{ ATTENDANCE : records
    MEMBER o|--o{ ATTENDANCE : identifies
```

### Entity responsibilities

| Entity | Responsibility |
| --- | --- |
| Gym | Physical operating location and timezone boundary |
| Coach | Stable coach identity; optionally assigned to a home gym |
| Member | Stable member identity independent of nickname snapshots |
| Course | Reusable course definition offered by a gym |
| ClassSession | One scheduled occurrence of a course |
| Attendance | Member participation fact and attendance status |
| Upload | Source file identity, hash, Storage path and processing state |
| VisionJob | Provider/model/schema execution and structured result |

## 4. Runtime data flows

### Upload and confirmation

```text
POST /api/upload
  → UploadService validates and hashes image
  → ClassRepository checks duplicate hash
  → UploadRepository stores the source image
  → UploadRepository creates screenshot_uploads and tracks recognition status
  → VisionService selects OpenAI/Mock provider
  → lib/vision.ts sends the Supabase Storage URL to OpenAI Responses API
  → strict Structured Output is validated and normalized
  → /upload/result/:id displays the durable upload result
  → confirmation page receives PendingClassUpload
  → POST /api/classes
  → ClassService validates confirmed Vision JSON
  → ClassRepository calls one atomic member-identity/class/attendance RPC
```

### Statistics

```text
GET /api/stats or /api/export
  → StatsService calculates Shanghai period boundaries
  → AttendanceRepository loads attendance facts
  → StatsService applies checked-in rules and aggregates by member_id
  → API returns the existing response/CSV contract
```

### Monthly statistics Dashboard

```text
/statistics?month=YYYY-MM (server component)
  → statistics feature facade validates/falls back to the current Shanghai month
  → StatisticsService calculates Shanghai month boundaries
  → StatisticsRepository performs one bounded classes query with nested attendance facts
  → StatisticsService calculates KPIs, recent 10 classes and top-10 rankings
  → server-rendered Dashboard returns real data, empty state or a safe error state
```

The Dashboard continues to read the active compatibility store (`classes` and
`class_attendees`). It selects only display and aggregation fields, excludes
soft-deleted classes, and never exposes the Supabase service-role credential to
the browser.

### Server-rendered pages

```text
Page → feature/server facade → ClassService/SystemService → Repository → Supabase
```

### Member CRM

```text
/members or /members/[id]
  → features/members/server
  → MemberRepository performs one bounded query for attendance + class facts
  → MemberService groups identities and calculates lifetime/rolling/monthly metrics
  → MemberService applies search, sorting, pagination, status filters and 12-month trends
  → legacy class_attendees/classes compatibility store
```

Identity resolution uses `members.id` and joins `members.display_name` plus active
aliases. The one-time Sprint 4 backfill links historical rows without overwriting an
existing link. A normalized-name fallback remains only for unlinked legacy rows; it is
never counted together with the stable path and cannot produce a member detail URL.
New course saves resolve/create members and aliases and create all attendance rows in
one PostgreSQL transaction. `MemberMergeService` detects candidates and previews only;
real merging remains disabled pending explicit authorization and rollback auditing.

### Attendance management

```text
Class detail client component
  → PUT /api/classes/:id/attendance
  → ClassService validates the complete attendee set and class ownership
  → ClassRepository performs one atomic class_attendees upsert
  → page refreshes; MemberService and StatsService read the updated facts
```

The browser submits only attendee IDs and desired states. Usernames and `class_id` are reconstructed from repository data inside the service, preventing a client from moving or renaming attendance records.

## 5. Compatibility strategy

1. `202607010002_architecture_v2.sql` remains untouched; Sprint 4 uses the focused `202608050001_member_identity_foundation.sql` migration.
2. Current repositories continue using `classes` and `class_attendees`, so existing data and UI remain unchanged.
3. V2 tables include `legacy_class_id` and `legacy_attendee_id` for deterministic backfill.
4. A later sprint can add dual-write inside repositories without touching pages, components, or API contracts.
5. After parity checks, repositories can switch reads to V2 tables; legacy tables can remain as compatibility views until retirement.

## 6. Layer rules

- `app/` handles HTTP/Next.js concerns only.
- `features/` adapts services into page-oriented view data.
- `services/` owns validation, orchestration and business rules.
- `repositories/` owns Supabase query syntax, table names and persistence errors.
- `types/` is the only shared contract source; Zod schemas live beside their inferred types.
- Service role credentials and Supabase clients are server-only.
