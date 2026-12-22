/** Where the gap register is found (scripts/lib/internal-docs.mjs). */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { findRegister, REGISTER_NAME } from "./internal-docs.mjs";

const git = (cwd, ...args) =>
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd, stdio: "ignore" },
  );

/** A main checkout and a worktree of it, with no register yet. */
function checkouts(t) {
  const at = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "kozmos-internal-")),
  );
  t.after(() => fs.rmSync(at, { recursive: true, force: true }));
  const main = path.join(at, "main");
  const worktree = path.join(at, "worktree");
  fs.mkdirSync(main);
  git(main, "init", "-q", "-b", "main");
  git(main, "commit", "-q", "--allow-empty", "-m", "first");
  git(main, "worktree", "add", "-q", "-b", "other", worktree);
  return { at, main, worktree };
}

test("a worktree reads the main checkout's register, and a clone without one has none", (t) => {
  const { main, worktree } = checkouts(t);
  assert.equal(findRegister(main, {}), null);
  assert.equal(findRegister(worktree, {}), null);
  const kept = path.join(main, ".notes", "internal", REGISTER_NAME);
  fs.mkdirSync(path.dirname(kept), { recursive: true });
  fs.writeFileSync(kept, "# register\n");
  assert.equal(findRegister(main, {}), kept);
  assert.equal(findRegister(worktree, {}), kept);
});

test("KOZMOS_REGISTER names another file, and one that does not exist fails", (t) => {
  const { at, main } = checkouts(t);
  const named = path.join(at, "register.md");
  fs.writeFileSync(named, "# register\n");
  assert.equal(findRegister(main, { KOZMOS_REGISTER: named }), named);
  assert.throws(
    () => findRegister(main, { KOZMOS_REGISTER: path.join(at, "gone.md") }),
    /does not exist/,
  );
});
