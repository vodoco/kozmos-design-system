import type { Meta, StoryObj } from "@storybook/vue3";
import { HelpCircle } from "@kozmos-ds/icons/vue";
import { reactive } from "vue";
import {
  KozmosButton,
  KozmosCheckbox,
  KozmosIcon,
  KozmosIconButton,
  KozmosList,
  KozmosListItem,
  KozmosListItemStatus,
  KozmosTag,
  KozmosText,
} from "../../index";

/**
 * Vue's List: the stories React's has, with the same names, each inside the
 * KozmosThemeProvider the Storybook's decorator gives every story. Each is
 * drawn by its own render, as React's is; test/parity/list.parity.spec.ts
 * draws each in both and holds Vue's render to React's.
 */
const meta: Meta = {
  title: "Vue/Core/Data display/List",
  component: KozmosList,
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem },
    template: `
      <KozmosList>
        <KozmosListItem>First item</KozmosListItem>
        <KozmosListItem>Second item</KozmosListItem>
        <KozmosListItem>Third item</KozmosListItem>
      </KozmosList>
    `,
  }),
};

export const Compact: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem },
    template: `
      <KozmosList density="compact">
        <KozmosListItem>First item</KozmosListItem>
        <KozmosListItem>Second item</KozmosListItem>
        <KozmosListItem>Third item</KozmosListItem>
      </KozmosList>
    `,
  }),
};

/**
 * The Get started checklist (GAP-195, decision 135): each tour is a
 * KozmosListItem filled in. A status mark at the start, read before the
 * name; the title with its role tag; a description; a meta line; one action
 * at the end.
 */
export const Checklist: Story = {
  render: () => ({
    components: {
      KozmosButton,
      KozmosList,
      KozmosListItem,
      KozmosListItemStatus,
      KozmosTag,
    },
    template: `
      <KozmosList class="w-mobile">
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="done" /></template>
          <template #title>Explore the map</template>
          <template #titleAddon><KozmosTag variant="secondary">Viewer</KozmosTag></template>
          <template #description>Pan, zoom and change levels.</template>
          <template #meta>2 min</template>
          <template #trailing><KozmosButton size="sm" variant="outline">Replay</KozmosButton></template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="inProgress" /></template>
          <template #title>Add a point of interest</template>
          <template #titleAddon><KozmosTag variant="secondary">Editor</KozmosTag></template>
          <template #description>Place it, name it and choose its type.</template>
          <template #meta>Step 2 of 4 · 3 min</template>
          <template #trailing><KozmosButton size="sm">Resume</KozmosButton></template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="todo" /></template>
          <template #title>Publish your changes</template>
          <template #titleAddon><KozmosTag variant="secondary">Admin</KozmosTag></template>
          <template #description>Review what changed and make it live.</template>
          <template #meta>4 min</template>
          <template #trailing><KozmosButton size="sm">Start</KozmosButton></template>
        </KozmosListItem>
      </KozmosList>
    `,
  }),
};

/**
 * One step status for Pointr Cloud's publish steps and MapScale's processing
 * (GAP-357, decision 244), as React's StepStatus: done, running (its name
 * semibold; the arc rests under reduced motion) and not started. Only the
 * mark is coloured; the trailing word is drawn only, the mark says it first.
 */
export const StepStatus: Story = {
  render: () => ({
    components: {
      KozmosList,
      KozmosListItem,
      KozmosListItemStatus,
      KozmosText,
    },
    template: `
      <KozmosList density="compact" class="w-mobile">
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="done" /></template>
          <template #title>Check the connection</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="running" /></template>
          <template #title>Match the records</template>
          <template #trailing><KozmosText as="span" size="sm" color="muted" aria-hidden="true">Running</KozmosText></template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="todo" /></template>
          <template #title>Save the source</template>
        </KozmosListItem>
      </KozmosList>
    `,
  }),
};

/** A step that failed and the steps after it skipped, as React's. */
export const StepStatusFailed: Story = {
  render: () => ({
    components: {
      KozmosList,
      KozmosListItem,
      KozmosListItemStatus,
      KozmosText,
    },
    template: `
      <KozmosList density="compact" class="w-mobile">
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="done" /></template>
          <template #title>Check the connection</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="failed" /></template>
          <template #title>Match the records</template>
          <template #trailing><KozmosText as="span" size="sm" color="muted" aria-hidden="true">Failed</KozmosText></template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="skipped" /></template>
          <template #title>Save the source</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="skipped" /></template>
          <template #title>Publish</template>
        </KozmosListItem>
      </KozmosList>
    `,
  }),
};

/** Every status, one row each, in its default words, as React's. */
export const AllStatuses: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem, KozmosListItemStatus },
    template: `
      <KozmosList density="compact" class="w-mobile">
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="todo" /></template>
          <template #title>Not started</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="inProgress" /></template>
          <template #title>In progress</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="running" /></template>
          <template #title>Running</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="done" /></template>
          <template #title>Done</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="failed" /></template>
          <template #title>Failed</template>
        </KozmosListItem>
        <KozmosListItem>
          <template #leading><KozmosListItemStatus status="skipped" /></template>
          <template #title>Skipped</template>
        </KozmosListItem>
      </KozmosList>
    `,
  }),
};

/**
 * Pointr Cloud's Map Persona Visibility list: a persona's mark (here a
 * stand-in; the mark is GAP-106's), its name, an info button and a checkbox
 * at the end, the row tinted while it is ticked.
 */
export const PersonaVisibility: Story = {
  render: () => ({
    components: {
      HelpCircle,
      KozmosCheckbox,
      KozmosIcon,
      KozmosIconButton,
      KozmosList,
      KozmosListItem,
    },
    setup() {
      const shown = reactive<Record<string, boolean>>({
        Visitor: true,
        Staff: false,
        Contractor: true,
      });
      return { shown };
    },
    template: `
      <KozmosList density="compact" class="w-mobile">
        <KozmosListItem v-for="(on, persona) in shown" :key="persona" :selected="on">
          <template #leading><KozmosIcon name="user" size="sm" color="muted" /></template>
          <template #title>{{ persona }}</template>
          <template #titleAddon>
            <KozmosIconButton :aria-label="'About ' + persona" size="sm" variant="ghost">
              <HelpCircle aria-hidden="true" class="h-4 w-4" />
            </KozmosIconButton>
          </template>
          <template #trailing>
            <KozmosCheckbox
              :aria-label="'Show to ' + persona"
              :checked="on"
              @update:checked="(checked) => (shown[persona] = checked === true)"
            />
          </template>
        </KozmosListItem>
      </KozmosList>
    `,
  }),
};

/**
 * Steps in order (GAP-502): a list of words, not of rows. The numbers are the
 * list's own, so they stand dot under dot, a wrapped line hangs under its
 * words, and a screen reader hears a list of so many. A step may hold a list
 * of its own.
 */
export const Numbered: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem },
    template: `
      <div class="max-w-mobile text-foreground">
        <KozmosList marker="number">
          <KozmosListItem>Open the app on the day you need a desk.</KozmosListItem>
          <KozmosListItem>Choose a desk on the map:<KozmosList marker="bullet">
              <KozmosListItem>green is free all day;</KozmosListItem>
              <KozmosListItem>striped is free for a part of it, and its card says which.</KozmosListItem>
            </KozmosList>
          </KozmosListItem>
          <KozmosListItem>Press Book. Your desk is held for fifteen minutes after its start.</KozmosListItem>
        </KozmosList>
      </div>
    `,
  }),
};

/** A list that goes on from another: `start` is its first number (GAP-502). */
export const NumberedFrom: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem },
    template: `
      <div class="max-w-mobile text-foreground">
        <KozmosList marker="number" :start="9">
          <KozmosListItem>Leave the lift on the second floor.</KozmosListItem>
          <KozmosListItem>Turn left at the reception.</KozmosListItem>
          <KozmosListItem>The room is the last door on the right.</KozmosListItem>
        </KozmosList>
      </div>
    `,
  }),
};

/** Things in no order (GAP-502). */
export const Bulleted: Story = {
  render: () => ({
    components: { KozmosList, KozmosListItem },
    template: `
      <div class="max-w-mobile text-foreground">
        <KozmosList marker="bullet">
          <KozmosListItem>A window seat</KozmosListItem>
          <KozmosListItem>Two screens, one of them on an arm that turns to stand upright</KozmosListItem>
          <KozmosListItem>A socket at the desk</KozmosListItem>
        </KozmosList>
      </div>
    `,
  }),
};
