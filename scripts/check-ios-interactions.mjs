import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * What a run of check-ios-poi.mjs covers. No option is everything, as a local
 * run is. CI runs the two suites as jobs of their own (ci.yml, ios):
 * `--only components` is the package's test target, `--only interactions` the
 * tests that touch a real app, and `--part 1/2` the first of two halves of
 * those. An option it does not know is refused, never read as everything.
 */
export function iosTestRun(argv) {
  const run = { components: true, interactions: true, part: null };
  for (let index = 0; index < argv.length; index += 2) {
    const [option, value] = [argv[index], argv[index + 1]];
    if (
      option === "--only" &&
      (value === "components" || value === "interactions")
    ) {
      run.components = value === "components";
      run.interactions = value === "interactions";
    } else if (option === "--part" && /^[1-9]\d*\/[1-9]\d*$/.test(value)) {
      const [number, count] = value.split("/").map(Number);
      if (number > count) throw new Error(`--part ${value}: no such part`);
      run.part = { number, count };
    } else
      throw new Error(
        `Unknown option: ${option} ${value ?? ""}. Give --only components, ` +
          "--only interactions, or --only interactions --part 1/2.",
      );
  }
  if (run.part && run.components)
    throw new Error("--part is for --only interactions");
  return run;
}

/** The tests a part runs: every nth, so all the parts together run each once. */
export const interactionsIn = (declared, part) =>
  part
    ? declared.filter((_, index) => index % part.count === part.number - 1)
    : declared;

/** Run the offline public-XCUITest host and reject absent or skipped tests. */
export function checkIOSInteractions({ root, destination, output, part }) {
  const host = join(root, "packages/ios/UITestHost");
  const resultPath = join(output, "InteractionResults.xcresult");
  const declared = [
    ...readFileSync(
      join(host, "UITests/InteractionTests.swift"),
      "utf8",
    ).matchAll(/\bfunc (test\w+)\(/g),
  ].map((match) => match[1]);
  const chosen = interactionsIn(declared, part);
  const run = spawnSync(
    "xcodebuild",
    [
      "-project",
      join(host, "KozmosInteractionHost.xcodeproj"),
      "-scheme",
      "KozmosInteractions",
      "-destination",
      destination,
      "-derivedDataPath",
      join(output, "InteractionDerivedData"),
      "-resultBundlePath",
      resultPath,
      ...(part ? chosen : []).map(
        (name) =>
          `-only-testing:KozmosInteractionTests/InteractionTests/${name}`,
      ),
      "CODE_SIGNING_ALLOWED=NO",
      "test",
    ],
    { cwd: host, stdio: "inherit" },
  );
  if (run.error) throw run.error;
  if (run.status !== 0)
    throw new Error(`iOS interaction tests failed (${run.status})`);
  const readback = spawnSync(
    "xcrun",
    ["xcresulttool", "get", "test-results", "tests", "--path", resultPath],
    { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 },
  );
  if (readback.status !== 0)
    throw new Error(readback.stderr || "No interaction result readback");
  verifyInteractionResults(
    JSON.parse(readback.stdout),
    chosen.map((name) => `${name}()`),
  );
  console.log(
    `Verified ${chosen.length} of ${declared.length} named iOS interaction tests: ${resultPath}`,
  );
}

export function verifyInteractionResults(results, declared) {
  if (!declared.length) throw new Error("No interaction tests declared");
  const cases = [];
  function visit(node) {
    if (node.nodeType === "Test Case") cases.push(node);
    for (const child of node.children ?? []) visit(child);
  }
  for (const node of results.testNodes ?? []) visit(node);
  for (const name of declared) {
    const matches = cases.filter((node) => node.name === name);
    if (matches.length !== 1 || matches[0].result !== "Passed") {
      throw new Error(
        `Interaction ${name}: expected one Passed result, got ${JSON.stringify(matches)}`,
      );
    }
  }
}
