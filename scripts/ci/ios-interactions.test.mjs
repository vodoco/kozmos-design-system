import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  IPAD_ONLY,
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
test("a test that needs an iPad is counted on to skip itself, and nothing else is", () => {
  const elsewhere = ["testAction()"];
  verifyInteractionResults(result("Skipped"), ["testAction()"], elsewhere);
  for (const state of ["Passed", "Failed", undefined])
    assert.throws(() =>
      verifyInteractionResults(result(state), ["testAction()"], elsewhere),
    );
  assert.throws(() =>
    verifyInteractionResults(result("Skipped"), ["testAction()"], ["other()"]),
  );
});
test("the tests that skip themselves on a phone are the ones named for an iPad", () => {
  const source = readFileSync(
    new URL(
      "../../packages/ios/UITestHost/UITests/InteractionTests.swift",
      import.meta.url,
    ),
    "utf8",
  );
  const skips = source
    .split(/\bfunc (?=test\w+\()/)
    .slice(1)
    .filter((body) =>
      /XCTSkipIf\(UIDevice\.current\.userInterfaceIdiom != \.pad/.test(body),
    )
    .map((body) => /^test\w+/.exec(body)[0]);
  assert.deepEqual(skips, IPAD_ONLY);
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

/** Settle on a clock of its own: `cores` in turn, and `push` for its retries. */
function settle(cores, push = [0]) {
  let [clock, turn] = [0, -1];
  const used = [5, 5, 5];
  const at = (list) => list[turn] ?? list.at(-1);
  const said = [];
  const settled = settleSimulator({
    udid: UDID,
    read: () => {
      if (turn >= 0) {
        used[0] += 10 * at(cores);
        used[1] += 4 * at(push);
        used[2] += 6 * at(push);
      }
      turn += 1;
      return ps(
        ...["dasd", "apsd", "diagnosticd"].map((name, index) => [
          11 + index,
          `0:${used[index].toFixed(3)}`,
          name,
        ]),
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
  const paused = settle([2, 1.5, 0.1, 0.1, 0.1, 0.1, 0.1, 0.9, 0.3]);
  assert.deepEqual([paused.settled, paused.clock], [true, 140]);
  assert.match(
    paused.said,
    /^Simulator settled after 140 s; .*: 2\.00 1\.50 0\.10.*; and its push retries: 0\.00 /,
  );
});

// The last minute of the two waits of run 52547882949, on GitHub's machines on
// 29 Dec 2026: the push retries took up to 0.92 of a core, the rest a quarter.
test("push retries that never end do not hold the touch tests up", () => {
  for (const push of [0.3, 0.92]) {
    const { settled, clock, said } = settle([1.2, 0.8, 0.25], [push]);
    assert.deepEqual([settled, clock], [true, 80]);
    assert.match(said, new RegExp(`push retries: ${push.toFixed(2)} `));
  }
  assert.match(
    settle([0.25], [0.92]).said,
    /last minute: diagnosticd 0\.55, apsd 0\.37, dasd 0\.25$/,
  );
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
