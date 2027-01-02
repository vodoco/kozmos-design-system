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

/**
 * CPU seconds each of a simulator's processes has used, by process id, read
 * from `ps -Axo pid=,ppid=,time=,command=`. A simulator's processes are the
 * children of its own launchd_sim, whose command names the device.
 */
export function simulatorCpu(ps, udid) {
  const processes = ps.split("\n").flatMap((line) => {
    const [, pid, parent, time, command] =
      /^\s*(\d+)\s+(\d+)\s+([\d:.]+)\s+(.*)$/.exec(line) ?? [];
    if (!pid) return [];
    const seconds = time.split(":").reduce((sum, n) => sum * 60 + Number(n), 0);
    return [{ pid, parent, seconds, command }];
  });
  const launchd = processes.find(
    ({ command }) => command.includes("launchd_sim") && command.includes(udid),
  );
  if (!launchd) return null;
  return new Map(
    processes
      .filter(({ parent }) => parent === launchd.pid)
      .map(({ pid, seconds, command }) => [
        pid,
        // Its own name: the runtime's folder has a space in it, arguments follow.
        {
          seconds,
          name: command
            .split("/RuntimeRoot/")
            .at(-1)
            .split(" ")[0]
            .split("/")
            .at(-1),
        },
      ]),
  );
}

/** What works on for as long as a simulator runs on GitHub's machines: below. */
const PUSH_RETRIES = new Set(["apsd", "diagnosticd"]);

/**
 * Wait until the simulator has done its first start's own work. A phone that
 * has just started indexes, fetches and sets up its widgets for minutes after
 * it says it has started, and beside a build it gets little of that done. A
 * tap then reaches the app up to a second late, after XCUITest has counted the
 * app as idle and the test has read what the tap should have changed. When CI
 * first ran the touch tests in halves, each on a simulator of its own, that
 * failed three tests in two runs, all in a half's first four minutes (29 Dec
 * 2026); before, the component tests had kept it running for half an hour.
 *
 * Settled is under 0.4 of a core for a whole minute, push apart. On GitHub's
 * machines `apsd` retries Apple's push service some 40 times a second for as
 * long as the simulator runs, never reaches it, and `diagnosticd` passes each
 * line it logs on. The two took from 0.3 to 0.9 of a core in the last minute of
 * two waits on 29 Dec 2026, when everything else together took a quarter: no
 * wait outlasts them, so they are counted apart and both are printed. What used
 * the most is named. One that is still busy after eight minutes is said to be,
 * and the tests then decide.
 */
export function settleSimulator({
  udid,
  read = () =>
    spawnSync("ps", ["-Axo", "pid=,ppid=,time=,command="], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }).stdout,
  now = () => performance.now() / 1000,
  sleep = (seconds) =>
    Atomics.wait(
      new Int32Array(new SharedArrayBuffer(4)),
      0,
      0,
      seconds * 1000,
    ),
  log = console.log,
}) {
  const [EVERY, SETTLED_CORES, SETTLED_READS, LONGEST] = [10, 0.4, 6, 480];
  const started = now();
  let before = simulatorCpu(read(), udid);
  if (!before) throw new Error(`Simulator ${udid} is not running`);
  let at = started;
  const reads = [];
  const settled = () =>
    reads.length >= SETTLED_READS &&
    reads.slice(-SETTLED_READS).every(({ cores }) => cores < SETTLED_CORES);
  while (!settled() && now() - started < LONGEST) {
    sleep(EVERY);
    const used = simulatorCpu(read(), udid);
    if (!used) throw new Error(`Simulator ${udid} stopped`);
    const time = now();
    const by = [...used].map(([pid, { seconds, name }]) => ({
      name,
      cores:
        Math.max(0, seconds - (before.get(pid)?.seconds ?? 0)) / (time - at),
    }));
    const sum = (push) =>
      by.reduce(
        (total, { name, cores }) =>
          PUSH_RETRIES.has(name) === push ? total + cores : total,
        0,
      );
    reads.push({ by, cores: sum(false), push: sum(true) });
    [before, at] = [used, time];
  }
  const busiest = new Map();
  for (const { by } of reads.slice(-SETTLED_READS))
    for (const { name, cores } of by)
      busiest.set(name, (busiest.get(name) ?? 0) + cores / SETTLED_READS);
  log(
    `${settled() ? "Simulator settled" : "::warning::Simulator still busy"} after ` +
      `${Math.round(now() - started)} s; cores it used, every ${EVERY} s: ` +
      reads.map(({ cores }) => cores.toFixed(2)).join(" ") +
      "; and its push retries: " +
      reads.map(({ push }) => push.toFixed(2)).join(" ") +
      "; most in the last minute: " +
      [...busiest]
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name, cores]) => `${name} ${cores.toFixed(2)}`)
        .join(", "),
  );
  return settled();
}

/**
 * The touch tests of a tablet's layout. CI's simulator is an iPhone, where each
 * skips itself: a run there counts on that, and says they were not run. After a
 * change to the map shell run each on an iPad's simulator, in
 * packages/ios/UITestHost: `xcodebuild test -project
 * KozmosInteractionHost.xcodeproj -scheme KozmosInteractions -destination
 * 'platform=iOS Simulator,id=<the iPad>'
 * -only-testing:KozmosInteractionTests/InteractionTests/<name>`.
 */
export const IPAD_ONLY = [
  "testOnATabletTheCornersBesideTheSheetTakeTheirOwnPresses",
];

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
  const xcodebuild = (action, options = []) => {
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
        ...options,
        "CODE_SIGNING_ALLOWED=NO",
        action,
      ],
      { cwd: host, stdio: "inherit" },
    );
    if (run.error) throw run.error;
    return run.status;
  };
  // Built first, so the simulator settles with the machine to itself.
  const built = xcodebuild("build-for-testing");
  if (built !== 0)
    throw new Error(`iOS interaction tests did not build (${built})`);
  const udid = /\bid=([\w-]+)/.exec(destination)?.[1];
  if (udid) settleSimulator({ udid });
  const status = xcodebuild("test-without-building", [
    "-resultBundlePath",
    resultPath,
    ...(part ? chosen : []).map(
      (name) => `-only-testing:KozmosInteractionTests/InteractionTests/${name}`,
    ),
  ]);
  if (status !== 0) throw new Error(`iOS interaction tests failed (${status})`);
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
    IPAD_ONLY.map((name) => `${name}()`),
  );
  const skipped = chosen.filter((name) => IPAD_ONLY.includes(name));
  console.log(
    `Verified ${chosen.length - skipped.length} of ${declared.length} named iOS interaction tests: ${resultPath}`,
  );
  if (skipped.length)
    console.log(`Not run, they need an iPad: ${skipped.join(", ")}`);
}

/** Each declared test passed, once; each of `elsewhere` skipped itself. */
export function verifyInteractionResults(results, declared, elsewhere = []) {
  if (!declared.length) throw new Error("No interaction tests declared");
  const cases = [];
  function visit(node) {
    if (node.nodeType === "Test Case") cases.push(node);
    for (const child of node.children ?? []) visit(child);
  }
  for (const node of results.testNodes ?? []) visit(node);
  for (const name of declared) {
    const matches = cases.filter((node) => node.name === name);
    const expected = elsewhere.includes(name) ? "Skipped" : "Passed";
    if (matches.length !== 1 || matches[0].result !== expected) {
      throw new Error(
        `Interaction ${name}: expected one ${expected} result, got ${JSON.stringify(matches)}`,
      );
    }
  }
}
