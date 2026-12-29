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
    ...children.map(([pid, time]) => `${pid} 10 ${time} /usr/libexec/dasd -x`),
  ].join("\n");

test("a simulator's CPU is its own processes', not another's or the machine's", () => {
  assert.deepEqual(
    simulatorCpu(
      ps([11, "0:01.50"], [12, "61:02.25"], [13, "1:00:01.00"]),
      UDID,
    ),
    new Map([
      ["11", 1.5],
      ["12", 3662.25],
      ["13", 3601],
    ]),
  );
  assert.equal(simulatorCpu(ps(), "not-running"), null);
});

/** Settle on a clock of its own, the simulator using `cores` in turn. */
function settle(cores) {
  let [clock, used, turn] = [0, 5, -1];
  const said = [];
  const quiet = settleSimulator({
    udid: UDID,
    read: () => {
      if (turn >= 0) used += 10 * (cores[turn] ?? cores.at(-1));
      turn += 1;
      return ps([11, `0:${used.toFixed(2)}`]);
    },
    now: () => clock,
    sleep: (seconds) => (clock += seconds),
    log: (line) => said.push(line),
  });
  return { quiet, clock, said: said.join("\n") };
}

test("the touch tests wait until the simulator has been quiet for half a minute", () => {
  assert.equal(settle([0.05]).clock, 30);
  // A pause in the work is not its end.
  const paused = settle([2, 1.5, 0.1, 0.1, 0.9, 0.1, 0.2, 0.1]);
  assert.deepEqual([paused.quiet, paused.clock], [true, 80]);
  assert.match(paused.said, /^Simulator quiet after 80 s; .*2\.00 1\.50 0\.10/);
});

test("a simulator that never goes quiet is said to be busy, and the wait ends", () => {
  const busy = settle([1]);
  assert.deepEqual([busy.quiet, busy.clock], [false, 480]);
  assert.match(busy.said, /^::warning::Simulator still busy after 480 s/);
  assert.throws(
    () => settleSimulator({ udid: "not-running", read: () => ps() }),
    /not running/,
  );
});
