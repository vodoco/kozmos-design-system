import assert from "node:assert/strict";
import test from "node:test";
import {
  assignments,
  falsesInAttributes,
  renderDocument,
  unreadFiles,
} from "../lib/code-connect-render.mjs";

// The shape `figma connect parse` gives a React document.
const doc = (body, props = {}, variant) => ({
  component: "Part",
  figmaNode: "https://figma.com/design/x?node-id=1-2",
  variant,
  templateData: {
    props,
    imports: ["import { Part } from '@kozmos-ds/react';"],
  },
  template: `const figma = require('figma')\n${body}`,
});
const enumProp = (name, valueMapping) => ({
  kind: "enum",
  args: { figmaPropName: name, valueMapping },
});

test("each enum value and each boolean is rendered once, around the first values", () => {
  const props = {
    size: enumProp("Size", { Small: "sm", Large: "lg" }),
    on: { kind: "boolean", args: { figmaPropName: "On" } },
  };
  assert.deepEqual(assignments(doc("", props)), [
    { Size: "Small", On: false },
    { Size: "Large", On: false },
    { Size: "Small", On: true },
  ]);
  assert.deepEqual(assignments(doc("", props, { Size: "Large" })), [
    { Size: "Large", On: false },
    { Size: "Large", On: true },
  ]);
});

test("a template renders its properties as Figma substitutes them", () => {
  const rendered = renderDocument(
    doc(
      `const size = figma.currentLayer.__properties__.enum('Size', {"Small": 'sm', "Large": 'lg'})
const on = figma.currentLayer.__properties__.boolean('On')
export default { ...figma.tsx\`<Part size="\${size}" on={\${on}}>\${figma.currentLayer.__properties__.instance('Icon')}</Part>\`, metadata: {} }`,
      { size: enumProp("Size", { Small: "sm", Large: "lg" }) },
    ),
  );
  // On is read by the template, so it is rendered both ways, though the
  // parse lists no prop for it.
  assert.deepEqual(
    rendered.map((r) => r.code),
    [
      '<Part size="sm" on={false}><></></Part>',
      '<Part size="lg" on={false}><></></Part>',
      '<Part size="sm" on={true}><></></Part>',
    ],
  );
});

test("a value mapped to undefined, or listed by another prop, is rendered", () => {
  // RouteSetupPanel's State=Incomplete, 12 Dec 2026: ready mapped it and
  // pending did not, so pending's keys stood for State's; and the parse's
  // JSON drops a key mapped to undefined. Neither was ever rendered.
  const states = assignments(
    doc(
      `const ready = figma.currentLayer.__properties__.enum('State', {"Incomplete": undefined, "Ready": true, "Pending": true})
const pending = figma.currentLayer.__properties__.enum('State', {"Pending": true})
export default figma.tsx\`<Part />\``,
      {
        ready: enumProp("State", { Ready: true, Pending: true }),
        pending: enumProp("State", { Pending: true }),
      },
    ),
  ).map((assignment) => assignment.State);
  assert.deepEqual(states, ["Incomplete", "Ready", "Pending"]);
});

test("a boolean read inside another's mapping is rendered both ways", () => {
  // A tree row's Checked, read only when Checkable is on.
  const rendered = assignments(
    doc(
      `const checked = figma.currentLayer.__properties__.boolean('Checkable', { "true": figma.currentLayer.__properties__.boolean('Checked'), "false": undefined })
export default figma.tsx\`<Part />\``,
      {
        checked: {
          kind: "boolean",
          args: {
            figmaPropName: "Checkable",
            valueMapping: {
              true: { kind: "boolean", args: { figmaPropName: "Checked" } },
            },
          },
        },
      },
    ),
  );
  assert.ok(
    rendered.some((assignment) => assignment.Checked === true),
    `Checked is never on: ${JSON.stringify(rendered)}`,
  );
});

test("a template that throws in Figma throws here, and says so", () => {
  // POIMediaGallery's, 22 Nov 2026: `${current}` meant for the snippet's own
  // template literal was read by the template's.
  const [rendered] = renderDocument(
    doc(
      "export default figma.tsx`<Part label={(current) => \\`${current}\\`} />`",
    ),
  );
  assert.match(rendered.error, /current is not defined/);
});

test("a nested instance in a prop renders as Figma's helper takes it, not dropped", () => {
  // MapControlButton's required `icon`, 22 Nov 2026: a section type Figma's
  // isReactComponentArray does not know was dropped, and the prop with it.
  const [rendered] = renderDocument(
    doc(
      `${"function _fcc_renderReactProp(name, prop) { return Array.isArray(prop) && prop.every((item) => item.type === 'INSTANCE') ? figma.tsx\` \${name}={\${prop}}\` : '' }"}
const icon = figma.currentLayer.__properties__.instance('Icon')
export default figma.tsx\`<Part\${_fcc_renderReactProp('icon', icon)} />\``,
    ),
  );
  assert.equal(rendered.code, "<Part icon={<></>} />");
});

test("a false mapped to an attribute or children is found; one in a literal is written", () => {
  // DialogContent's showClose, #684: mapped to false, written as nothing.
  const found = falsesInAttributes(
    doc(
      `const showClose = figma.currentLayer.__properties__.boolean('Show Close', { "false": false })
const wrap = figma.currentLayer.__properties__.boolean('Wrap')
const items = figma.currentLayer.__properties__.enum('Count', { "One": false })
const label = figma.currentLayer.__properties__.enum('Label', { "Off": false })
export default figma.tsx\`<Part\${_fcc_renderReactProp('showClose', showClose)}\${_fcc_renderReactProp('wrap', wrap)} items={[\${_fcc_renderPropValue(items)}]}>\${_fcc_renderReactChildren(label)}</Part>\``,
      {
        showClose: {
          kind: "boolean",
          args: { figmaPropName: "Show Close", valueMapping: { false: false } },
        },
        wrap: { kind: "boolean", args: { figmaPropName: "Wrap" } },
        items: enumProp("Count", { One: false }),
        label: enumProp("Label", { Off: false }),
      },
    ),
  );
  assert.deepEqual(found.dropped, [
    {
      expression: "showClose",
      path: "Show Close=false",
      where: "showClose={…}",
    },
    {
      expression: "wrap",
      path: "Wrap, a bare figma.boolean",
      where: "wrap={…}",
    },
    { expression: "label", path: "Label=Off", where: "its children" },
  ]);
  assert.equal(
    found.written,
    1,
    "the false inside items' array literal is written",
  );
});

test("a file no document came from is unread, and a longer name does not stand for it", () => {
  const docs = [
    { _codeConnectFilePath: "/repo/packages/react/src/A/A.figma.tsx" },
    { _codeConnectFilePath: "/repo/packages/react/src/B/BigDialog.figma.tsx" },
  ];
  assert.deepEqual(
    unreadFiles(
      ["src/A/A.figma.tsx", "src/B/Dialog.figma.tsx", "Dialog.figma.tsx"],
      docs,
    ),
    ["src/B/Dialog.figma.tsx", "Dialog.figma.tsx"],
  );
});
