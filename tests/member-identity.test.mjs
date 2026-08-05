import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  assertNoDuplicateMemberNames,
  memberIdentityKey,
  normalizeMemberName,
  planMemberIdentities,
  planMemberIdentityBackfill,
} from "../lib/member-identity.ts";

const workspaceA = "00000000-0000-4000-8000-000000000001";
const workspaceB = "00000000-0000-4000-8000-000000000002";

test("normalizeMemberName performs the conservative normalization contract", () => {
  assert.equal(normalizeMemberName("  Lucy  "), "lucy");
  assert.equal(normalizeMemberName("Lucy   Lu"), "lucy lu");
  assert.equal(normalizeMemberName("Ｌｕｃｙ"), "lucy");
  assert.equal(normalizeMemberName("Lucy💫._-"), "lucy💫._-");
});

test("case and surrounding whitespace reuse the same exact identity", () => {
  const plans = planMemberIdentities(workspaceA, ["lucy", " Lucy "], [{ id: "m1", workspace_id: workspaceA, normalized_name: "lucy" }]);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].action, "reuse");
  assert.equal(plans[0].member_id, "m1");
});

test("punctuation and mixed-language names are not merged", () => {
  const plans = planMemberIdentities(workspaceA, ["Lucy", "Lucy.", "Lucy璐"], []);
  assert.deepEqual(plans.map((plan) => plan.normalized_name), ["lucy", "lucy.", "lucy璐"]);
});

test("members never match across workspaces", () => {
  const plans = planMemberIdentities(workspaceA, ["Lucy"], [{ id: "m2", workspace_id: workspaceB, normalized_name: "lucy" }]);
  assert.equal(plans[0].action, "create");
});

test("batch planning creates and reuses members without N+1 decisions", () => {
  const plans = planMemberIdentities(workspaceA, ["Lucy", "Elbe", "Lucy"], [{ id: "m1", workspace_id: workspaceA, normalized_name: "lucy" }]);
  assert.deepEqual(plans.map(({ normalized_name, action }) => ({ normalized_name, action })), [
    { normalized_name: "lucy", action: "reuse" },
    { normalized_name: "elbe", action: "create" },
  ]);
});

test("ambiguous exact candidates are conflicts", () => {
  const plans = planMemberIdentities(workspaceA, ["Lucy"], [
    { id: "m1", workspace_id: workspaceA, normalized_name: "lucy" },
    { id: "m2", workspace_id: workspaceA, normalized_name: "lucy" },
  ]);
  assert.equal(plans[0].action, "conflict");
});

test("backfill only updates unlinked, unambiguous attendance", () => {
  const plan = planMemberIdentityBackfill(workspaceA, [
    { id: "a1", username: "Lucy", member_id: null },
    { id: "a2", username: "Lucy", member_id: "existing" },
  ], [{ id: "m1", workspace_id: workspaceA, normalized_name: "lucy" }]);
  assert.deepEqual(plan.attendance_updates, [{ attendance_id: "a1", member_id: "m1" }]);
  assert.equal(plan.skipped_attendance_ids.length, 0);
});

test("backfill skips ambiguous attendance", () => {
  const plan = planMemberIdentityBackfill(workspaceA, [{ id: "a1", username: "Lucy" }], [
    { id: "m1", workspace_id: workspaceA, normalized_name: "lucy" },
    { id: "m2", workspace_id: workspaceA, normalized_name: "lucy" },
  ]);
  assert.deepEqual(plan.skipped_attendance_ids, ["a1"]);
  assert.equal(plan.conflicts.length, 1);
});

test("identity keys prefer member_id and never double-count one attendance", () => {
  assert.equal(memberIdentityKey({ member_id: "m1", username: "Lucy" }), "member:m1");
  assert.equal(memberIdentityKey({ member_id: null, username: " LUCY " }), "legacy:lucy");
});

test("same-course normalized duplicate names are rejected", () => {
  assert.throws(() => assertNoDuplicateMemberNames(["Lucy", " lucy "]), /重复会员昵称/);
  assert.doesNotThrow(() => assertNoDuplicateMemberNames(["Lucy", "Lucy.", "Lucy璐"]));
});

test("member identity migrations never aggregate UUID member IDs", async () => {
  const files = [
    "supabase/migrations/202608050001_member_identity_foundation.sql",
    "supabase/migrations/202608050002_fix_member_identity_backfill_uuid.sql",
  ];
  for (const file of files) {
    const sql = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(sql, /\b(?:min|max)\s*\(\s*(?:m\.)?id\b/iu, `${file} must not aggregate UUID IDs`);
    assert.doesNotMatch(sql, /\b(?:min|max)\s*\(\s*(?:m\.)?id\s*::\s*text/iu, `${file} must not sort UUIDs as text`);
  }
});
