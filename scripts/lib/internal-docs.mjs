/**
 * Where the maintainers' internal documents are, on a machine that has them.
 *
 * The gap register and the plans are not in this repository, which is public.
 * They are kept in the main checkout's git-ignored `.notes/internal/`, one
 * copy for every worktree, so a fresh clone and CI have none. A check that
 * reads one says that it was not read; it never passes in silence.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const REGISTER_NAME = "product-design-gap-register.md";

/** The main checkout of the worktree at `root`, or null outside git. */
function mainCheckout(root) {
  try {
    return path.dirname(
      execFileSync(
        "git",
        ["rev-parse", "--path-format=absolute", "--git-common-dir"],
        { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      ).trim(),
    );
  } catch {
    return null;
  }
}

/**
 * The gap register's file: `KOZMOS_REGISTER` when it is set, which must
 * exist, else the main checkout's copy, or null when there is none.
 */
export function findRegister(root, env = process.env) {
  if (env.KOZMOS_REGISTER) {
    const named = path.resolve(root, env.KOZMOS_REGISTER);
    if (!fs.existsSync(named))
      throw new Error(`KOZMOS_REGISTER names ${named}, which does not exist.`);
    return named;
  }
  const main = mainCheckout(root);
  if (main === null) return null;
  const kept = path.join(main, ".notes", "internal", REGISTER_NAME);
  return fs.existsSync(kept) ? kept : null;
}
