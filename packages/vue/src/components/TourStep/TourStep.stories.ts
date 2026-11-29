import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type ComponentPublicInstance } from "vue";
import { HelpCircle } from "@kozmos-ds/icons/vue";
import {
  KozmosButton,
  KozmosDensityScope,
  KozmosIconButton,
  KozmosStack,
  KozmosTable,
  KozmosTableBody,
  KozmosTableCell,
  KozmosTableHead,
  KozmosTableHeader,
  KozmosTableRow,
  KozmosTag,
  KozmosThemeProvider,
  KozmosTourStep,
} from "../../index";

/**
 * Vue's TourStep: the stories React's has, with the same names, each drawn
 * as React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story. A
 * template ref on a KozmosButton is the step's target. Each opens shut on
 * the docs page, where an open step would dim the page's text.
 * test/parity/tour-step.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;
type Instance = ComponentPublicInstance | null;
type Context = { viewMode?: string; globals?: Record<string, unknown> };

const meta: Meta<Args> = {
  title: "Vue/Core/Overlays/TourStep",
  component: KozmosTourStep,
};

export default meta;
type Story = StoryObj<Args>;

/** The button that opens a step on the docs page. */
const showStep = (onShow: () => void) =>
  h("div", null, [
    h(
      KozmosButton,
      { variant: "ghost", onClick: onShow },
      () => "Show the step",
    ),
  ]);

const compact = (child: () => ReturnType<typeof h>) =>
  h(KozmosDensityScope, { density: "compact" }, child);

/**
 * GAP-188: one TourStep through a whole tour, as a product holds it. "Start
 * the tour" opens it; Back and Next move it on, the cut-out glides to the
 * next target, and the card is drawn anew for each step, with focus on its
 * Next. The last step says Done, which ends the tour.
 */
export const Default: Story = {
  render: () => ({
    setup: () => {
      const floor = ref<Instance>(null);
      const room = ref<Instance>(null);
      const publish = ref<Instance>(null);
      const steps = [
        {
          target: floor,
          title: "Choose a floor",
          body: "Every floor of the building has its own map.",
          instruction: "Choose a floor, or select Next to open the first one.",
        },
        {
          target: room,
          title: "Draw a room",
          body: "Click each corner of the room, then click the first again.",
          instruction: "Draw a room; the tour moves on when it is drawn.",
        },
        {
          target: publish,
          title: "Publish",
          body: "Apps show the new room once the site is published.",
          instruction: "Select Publish, or Done to finish the tour.",
        },
      ];
      const open = ref(false);
      const at = ref(0);
      return () => {
        const step = steps[at.value];
        return h(KozmosStack, { gap: 6, style: { minHeight: "30rem" } }, () => [
          h(KozmosStack, { direction: "row", gap: 2, wrap: "wrap" }, () => [
            h(
              KozmosButton,
              { ref: floor, variant: "outline" },
              () => "Choose a floor",
            ),
            h(
              KozmosButton,
              { ref: room, variant: "outline" },
              () => "Draw a room",
            ),
            h(KozmosButton, { ref: publish }, () => "Publish"),
          ]),
          h("div", null, [
            h(
              KozmosButton,
              {
                variant: "ghost",
                onClick: () => {
                  at.value = 0;
                  open.value = true;
                },
              },
              () => "Start the tour",
            ),
          ]),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target: step.target.value,
              side: "bottom",
              align: "start",
              step: at.value + 1,
              stepCount: steps.length,
              ...(at.value > 0 ? { onBack: () => (at.value -= 1) } : {}),
              onNext: () =>
                at.value < steps.length - 1
                  ? (at.value += 1)
                  : (open.value = false),
              nextLabel: at.value < steps.length - 1 ? "Next" : "Done",
              onClose: () => (open.value = false),
            },
            {
              tourLabel: () => "Add a room",
              title: () => step.title,
              body: () => step.body,
              instruction: () => step.instruction,
            },
          ),
        ]);
      };
    },
  }),
};

/**
 * The MAP-64 welcome card (US1-Welcome, D9 and D20), at compact density:
 * "Welcome", a title and a body beside the help button. No position, no
 * progress, no Back and no Close. The dismiss link makes the card 432 wide.
 */
export const Welcome: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const help = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() =>
          h(KozmosStack, { gap: 4, style: { minHeight: "22rem" } }, () => [
            h(KozmosStack, { direction: "row", justify: "end" }, () =>
              h(
                KozmosIconButton,
                { ref: help, variant: "ghost", "aria-label": "Help" },
                () => h(HelpCircle, { "aria-hidden": "true" }),
              ),
            ),
            showStep(() => (open.value = true)),
            h(
              KozmosTourStep,
              {
                open: open.value,
                target: help.value,
                side: "bottom",
                align: "end",
                onDismiss: close,
                onSecondary: close,
                onNext: close,
                nextLabel: "Show me the tours",
              },
              {
                tourLabel: () => "Welcome",
                title: () => "Welcome to Pointr Cloud",
                body: () =>
                  "Learn the basics in your own maps. Tours, documentation and help for the page you are on now live under this button, on every page.",
              },
            ),
          ]),
        );
    },
  }),
};

/**
 * A step of the MAP-64 tour "Add users and assign permissions" (US2-A1S1),
 * at compact density: its name and position, Close, the title, the body,
 * the instruction, the progress bar with "1 of 4", and Next, pointing at
 * Settings, which the cut-out lights. Focus is on Next.
 */
export const Step: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const settings = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() =>
          h(KozmosStack, { gap: 4, style: { minHeight: "26rem" } }, () => [
            h(
              KozmosStack,
              { direction: "row", gap: 2, justify: "center", wrap: "wrap" },
              () => [
                h(KozmosButton, { variant: "ghost" }, () => "Maps"),
                h(KozmosButton, { variant: "ghost" }, () => "Analytics"),
                h(
                  KozmosButton,
                  { ref: settings, variant: "ghost" },
                  () => "Settings",
                ),
              ],
            ),
            showStep(() => (open.value = true)),
            h(
              KozmosTourStep,
              {
                open: open.value,
                target: settings.value,
                side: "bottom",
                align: "end",
                step: 1,
                stepCount: 4,
                onNext: close,
                closeLabel: "Close tour",
                onClose: close,
              },
              {
                tourLabel: () => "Add users and assign permissions",
                title: () => "Open User Management in Settings",
                body: () =>
                  "User Management is where you give people access to Pointr Cloud. It is in Settings.",
                instruction: () =>
                  "Open Settings, then User Management, or select Next to go there.",
              },
            ),
          ]),
        );
    },
  }),
};

/**
 * A step its own action completes (US2-A5S5, D4 and D11), at compact
 * density: Next is drawn disabled, not hidden, and the card takes focus
 * itself, above the tool it points at.
 */
export const DoStep: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const polygon = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() => [
          h(
            KozmosStack,
            { gap: 4, justify: "end", style: { minHeight: "28rem" } },
            () => [
              showStep(() => (open.value = true)),
              h(
                KozmosStack,
                { direction: "row", gap: 2, justify: "center", wrap: "wrap" },
                () => [
                  h(KozmosButton, { variant: "ghost" }, () => "Select"),
                  h(
                    KozmosButton,
                    { ref: polygon, variant: "ghost" },
                    () => "Polygon",
                  ),
                  h(KozmosButton, { variant: "ghost" }, () => "Point"),
                  h(KozmosButton, { variant: "ghost" }, () => "Circle"),
                ],
              ),
            ],
          ),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target: polygon.value,
              side: "top",
              align: "center",
              step: 5,
              stepCount: 5,
              onBack: () => {},
              onNext: close,
              nextDisabled: true,
              closeLabel: "Close tour",
              onClose: close,
            },
            {
              tourLabel: () => "Add an office desk",
              title: () => "Draw the desk's outline",
              body: () =>
                "Polygon draws a closed shape on the map: click each corner, then click the first again to finish. Save is enabled once the outline is valid.",
              instruction: () =>
                "Select Polygon and draw the outline, finish it, then Save; the tour finishes when the desk is saved.",
            },
          ),
        ]);
    },
  }),
};

/** The last step of adding a user, at compact density (US2-A1S4, D24, US2-SaveFail). */
const addUser = (warning: boolean) => ({
  render: (_args: Args, { viewMode }: Context) => ({
    setup: () => {
      const add = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() => [
          h(
            KozmosStack,
            { gap: 4, justify: "end", style: { minHeight: "30rem" } },
            () => [
              showStep(() => (open.value = true)),
              h(
                KozmosStack,
                { direction: "row", gap: 2, justify: "center", wrap: "wrap" },
                () => [
                  h(KozmosButton, { variant: "secondary" }, () => "Cancel"),
                  h(KozmosButton, { ref: add }, () => "Add User"),
                ],
              ),
            ],
          ),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target: add.value,
              side: "top",
              align: "center",
              step: 4,
              stepCount: 4,
              ...(warning ? { instructionTone: "warning" } : {}),
              onBack: () => {},
              onSecondary: close,
              secondaryLabel: "Finish without adding",
              closeLabel: "Close tour",
              onClose: close,
            },
            {
              tourLabel: () => "Add users and assign permissions",
              title: () => "Add the user",
              body: () =>
                "The user has access as soon as they are saved: you do not need to publish any site first.",
              instruction: () =>
                warning
                  ? "Fix what the Dashboard's message says and select Add User again; the tour finishes when the user is added, or select Finish without adding."
                  : "Select Add User; the tour finishes when the user is added, or select Finish without adding.",
            },
          ),
        ]);
    },
  }),
});

/**
 * The tour's last step (US2-A1S4, D24), at compact density: Back, and
 * Finish without adding as the secondary action, and no Next.
 */
export const LastStep: Story = addUser(false);

/**
 * When the step can't go on as it should (US2-SaveFail), at compact
 * density: the instruction in the warning tone, with the warning's own mark.
 */
export const Warning: Story = addUser(true);

/**
 * "This step can't be shown" (US2-NoStep, US2-UP2), at compact density: with
 * no target the whole page is dimmed and the card, with no arrow, places
 * itself in the middle of the window, 420 wide (decision 139).
 */
export const NoTarget: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() =>
          h(KozmosStack, { gap: 4, style: { minHeight: "28rem" } }, () => [
            showStep(() => (open.value = true)),
            h(
              KozmosTourStep,
              {
                open: open.value,
                step: 1,
                stepCount: 4,
                instructionTone: "warning",
                onSecondary: close,
                secondaryLabel: "Close tour",
                onNext: close,
                closeLabel: "Close tour",
                onClose: close,
              },
              {
                tourLabel: () => "Add users and assign permissions",
                title: () => "Open User Management in Settings",
                body: () =>
                  "User Management is where you give people access to Pointr Cloud.",
                instruction: () =>
                  "This step can't be shown on this version of the Dashboard. Continue to the next step or close the tour.",
              },
            ),
          ]),
        );
    },
  }),
};

/**
 * A tour's ending (US2-A2End), at compact density: no `stepCount`, the
 * tour's name carrying "completed", Done, and the next tour offered as the
 * secondary action, in the middle of the window.
 */
export const Ending: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        compact(() =>
          h(KozmosStack, { gap: 4, style: { minHeight: "26rem" } }, () => [
            showStep(() => (open.value = true)),
            h(
              KozmosTourStep,
              {
                open: open.value,
                onSecondary: close,
                secondaryLabel: "Start Level indexes",
                onNext: close,
                nextLabel: "Done",
                closeLabel: "Close tour",
                onClose: close,
              },
              {
                tourLabel: () => "How Pointr Cloud is organised · completed",
                title: () => "Changes go live when you publish",
                body: () =>
                  "Any changes you make here don't change the apps immediately. An Admin or Super Admin needs to publish it first. Next: how levels are numbered and named.",
              },
            ),
          ]),
        );
    },
  }),
};

/**
 * Content after the instruction (the design's `extra`), in the card's own
 * ink: a row of Tags, on the last step of "Level indexes". React's story
 * draws a Table under them, which Vue cannot draw yet (no Table part).
 */
export const WithContent: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const level = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      const close = () => (open.value = false);
      return () =>
        h(KozmosStack, { gap: 4, style: { minHeight: "40rem" } }, () => [
          h("div", null, [
            h(
              KozmosButton,
              { ref: level, variant: "outline" },
              () => "First Floor (1F)",
            ),
          ]),
          showStep(() => (open.value = true)),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target: level.value,
              side: "bottom",
              align: "start",
              step: 3,
              stepCount: 3,
              onBack: () => {},
              onNext: close,
              nextLabel: "Done",
              onClose: close,
            },
            {
              tourLabel: () => "Level indexes",
              title: () => "Index orders levels; names are what people see",
              body: () =>
                "The index is the level’s place in the building’s stack.",
              instruction: () =>
                "Plan indexes the same way across the buildings of a site.",
              default: () => [
                h(
                  KozmosStack,
                  { direction: "row", gap: 1, wrap: "wrap" },
                  () => [
                    h(KozmosTag, { variant: "outline" }, () => "Client"),
                    h(KozmosTag, { variant: "outline" }, () => "Site"),
                    h(KozmosTag, null, () => "Building"),
                    h(KozmosTag, { variant: "outline" }, () => "Level"),
                  ],
                ),
                h(KozmosTable, null, () => [
                  h(KozmosTableHeader, null, () =>
                    h(KozmosTableRow, null, () =>
                      ["Index", "UK", "US"].map((text) =>
                        h(KozmosTableHead, null, () => text),
                      ),
                    ),
                  ),
                  h(KozmosTableBody, null, () =>
                    [
                      ["1", "First floor", "Second floor"],
                      ["0", "Ground floor", "First floor"],
                    ].map((cells) =>
                      h(KozmosTableRow, null, () =>
                        cells.map((text) =>
                          h(KozmosTableCell, null, () => text),
                        ),
                      ),
                    ),
                  ),
                ]),
              ],
            },
          ),
        ]);
    },
  }),
};

/**
 * A single hint (coachmark, GAP-157): no `stepCount`, no Back and no Next.
 * It closes by its button and by Escape, and takes focus on itself.
 */
export const Coachmark: Story = {
  render: (_args, { viewMode }: Context) => ({
    setup: () => {
      const tool = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      return () =>
        h(KozmosStack, { gap: 4, style: { minHeight: "20rem" } }, () => [
          h(KozmosStack, { direction: "row", gap: 2, wrap: "wrap" }, () => [
            h(KozmosButton, { variant: "outline" }, () => "Select"),
            h(
              KozmosButton,
              { ref: tool, variant: "outline" },
              () => "Draw a room",
            ),
            h(KozmosButton, { variant: "outline" }, () => "Add a door"),
          ]),
          showStep(() => (open.value = true)),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target: tool.value,
              side: "bottom",
              closeLabel: "Dismiss",
              onClose: () => (open.value = false),
            },
            {
              title: () => "Draw rooms here",
              body: () =>
                "Pick the room tool, then click each corner of the room.",
            },
          ),
        ]);
    },
  }),
};

/**
 * Right to left, the card, its sections, the progress bar and the footer
 * mirror. The direction is the provider's, which its portal carries.
 */
export const RightToLeft: Story = {
  render: (_args, { viewMode, globals }: Context) => ({
    setup: () => {
      const site = ref<Instance>(null);
      const open = ref(viewMode !== "docs");
      return () =>
        h(
          KozmosThemeProvider,
          {
            dir: "rtl",
            theme: globals?.theme === "dark" ? "dark" : "light",
            density: globals?.density === "compact" ? "compact" : "touch",
          },
          () =>
            h("div", { lang: "ar" }, [
              h(KozmosStack, { gap: 4, style: { minHeight: "28rem" } }, () => [
                h(
                  KozmosStack,
                  { direction: "row", gap: 2, wrap: "wrap" },
                  () => [
                    h(
                      KozmosButton,
                      { ref: site, variant: "outline" },
                      () => "مركز الرعاية الصحية",
                    ),
                    h(
                      KozmosButton,
                      { variant: "outline" },
                      () => "مطار غلاسكو",
                    ),
                  ],
                ),
                h("div", null, [
                  h(
                    KozmosButton,
                    { variant: "ghost", onClick: () => (open.value = true) },
                    () => "اعرض الخطوة",
                  ),
                ]),
                h(
                  KozmosTourStep,
                  {
                    open: open.value,
                    target: site.value,
                    side: "bottom",
                    align: "start",
                    step: 2,
                    stepCount: 5,
                    positionLabel: "{step} من {count}",
                    progressLabel: "تقدّم الجولة",
                    backLabel: "رجوع",
                    nextLabel: "التالي",
                    closeLabel: "إغلاق",
                    onBack: () => {},
                    onNext: () => {},
                    onClose: () => (open.value = false),
                  },
                  {
                    tourLabel: () => "كيف تنظم Pointr Cloud",
                    title: () => "افتح موقعًا",
                    body: () =>
                      "كل مواقع هذا العميل مدرجة هنا. افتح أحدها لترى مبانيه.",
                    instruction: () =>
                      "افتح موقعًا، أو اختر التالي لفتح أولها.",
                  },
                ),
              ]),
            ]),
        );
    },
  }),
};
