import assert from "node:assert/strict";
import test from "node:test";
import {
  settleSimulator,
  simulatorCpu,
  verifyInteractionResults,
} from "../check-ios-interactions.mjs";

const result = (state) => ({
  testNodes: [
    {
      children: [
        { nodeType: "Test Case", name: "testAction()", result: state },
      ],
    },
  ],
});

test("iOS interaction evidence accepts a named passing test", () => {
  verifyInteractionResults(result("Passed"), ["testAction()"]);
});
test("iOS interaction evidence rejects empty, wrong, skipped and failed targets", () => {
  assert.throws(() => verifyInteractionResults(result("Passed"), []));
  assert.throws(() =>
    verifyInteractionResults({ testNodes: [] }, ["testAction()"]),
  );
  assert.throws(() =>
    verifyInteractionResults(result("Passed"), ["testMissing()"]),
  );
  for (const state of ["Skipped", "Failed", undefined]) {
    assert.throws(() =>
      verifyInteractionResults(result(state), ["testAction()"]),
    );
  }
});
test("iOS interaction evidence rejects duplicate results", () => {
  const duplicate = result("Passed");
  duplicate.testNodes.push(...result("Passed").testNodes);
  assert.throws(() => verifyInteractionResults(duplicate, ["testAction()"]));
});

const UDID = "8060E8D6-ADAF-40E7-B4A5-AB3667C76B6F";
const OTHER = "51937B59-CEAE-4BC7-BC34-FEB17E28FAE7";
/** `ps` with this device's launchd at 10 and another's at 20. */
const ps = (...children) =>
  [
    `   10     1   0:09.00 launchd_sim /Devices/${UDID}/data/var/run/launchd_bootstrap.plist`,
    `   20     1   0:09.00 launchd_sim /Devices/${OTHER}/data/var/run/launchd_bootstrap.plist`,
    "   21    20  90:00.00 /usr/libexec/searchd",
    "   30     1 700:00.00 /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild",
    ...children.map(
      ([pid, time, name = "dasd"]) =>
        `${pid} 10 ${time} /Volumes/iOS 26.5.simruntime/Contents/Resources/RuntimeRoot/usr/libexec/${name} -x /a/b`,
    ),
  ].join("\n");

test("a simulator's CPU is its own processes', not another's or the machine's", () => {
  assert.deepEqual(
    simulatorCpu(
      ps([11, "0:01.50"], [12, "61:02.25", "apsd"], [13, "1:00:01.00"]),
      UDID,
    ),
    new Map([
      ["11", { seconds: 1.5, name: "dasd" }],
      ["12", { seconds: 3662.25, name: "apsd" }],
      ["13", { seconds: 3601, name: "dasd" }],
    ]),
  );
  assert.equal(simulatorCpu(ps(), "not-running"), null);
});

/** Settle on a clock of its own, the simulator using `cores` in turn. */
function settle(cores) {
  let [clock, used, turn] = [0, 5, -1];
  const said = [];
  const settled = settleSimulator({
    udid: UDID,
    read: () => {
      if (turn >= 0) used += 10 * (cores[turn] ?? cores.at(-1));
      turn += 1;
      return ps(
        [11, `0:${(used / 4).toFixed(3)}`],
        [12, `0:${((used * 3) / 4).toFixed(3)}`, "apsd"],
      );
    },
    now: () => clock,
    sleep: (seconds) => (clock += seconds),
    log: (line) => said.push(line),
  });
  return { settled, clock, said: said.join("\n") };
}

test("the touch tests wait until the simulator has been settled for a minute", () => {
  assert.equal(settle([0.05]).clock, 60);
  // A pause in the work is not its end.
  const paused = settle([2, 1.5, 0.1, 0.1, 0.1, 0.1, 0.1, 0.9, 0.4]);
  assert.deepEqual([paused.settled, paused.clock], [true, 140]);
  assert.match(
    paused.said,
    /^Simulator settled after 140 s; .*2\.00 1\.50 0\.10.*; most in the last minute: apsd 0\.30, dasd 0\.10$/,
  );
});

// What `ps` read on GitHub's machines on 29 Dec 2026 (run 52534648747), where
// a simulator that has settled still uses about half a core.
const HALVES = [
  "1.06 0.98 1.32 1.41 0.76 0.72 0.66 0.88 0.54 0.67 0.64 0.54 0.60 0.90 0.61 0.62 0.54 0.50 0.57 0.46 0.60 0.56 0.48 0.79",
  "1.15 1.63 1.29 1.38 1.72 1.68 2.03 1.33 1.11 1.05 0.83 0.48 0.62 0.81 0.47 0.63 0.46 0.53 0.38 0.22 0.17 0.28 0.43 0.39",
];
test("a simulator on GitHub's machines is seen to settle", () => {
  for (const half of HALVES) {
    const { settled, clock } = settle(half.split(" ").map(Number));
    assert.deepEqual([settled, clock], [true, 200]);
  }
});

test("a simulator that never settles is said to be busy, and the wait ends", () => {
  const busy = settle([1]);
  assert.deepEqual([busy.settled, busy.clock], [false, 480]);
  assert.match(busy.said, /^::warning::Simulator still busy after 480 s/);
  assert.throws(
    () => settleSimulator({ udid: "not-running", read: () => ps() }),
    /not running/,
  );
});
