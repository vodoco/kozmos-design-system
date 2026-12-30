import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosButton,
  KozmosDialog,
  KozmosDialogClose,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogFooter,
  KozmosDialogHeader,
  KozmosDialogTitle,
  KozmosDialogTrigger,
  KozmosInput,
} from "../../index";

/**
 * Vue's Dialog: the stories React's has, with their names, drawn as React's story
 * draws it, from Kozmos parts only, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity/dialog.parity.spec.ts
 * draws it in both, closed and open.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Overlays/Dialog",
  component: KozmosDialog,
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosDialog, null, () => [
        h(KozmosDialogTrigger, { asChild: true }, () =>
          h(KozmosButton, { variant: "outline" }, () => "Edit Profile"),
        ),
        h(KozmosDialogContent, { class: "sm:max-w-md" }, () => [
          h(KozmosDialogHeader, null, () => [
            h(KozmosDialogTitle, null, () => "Edit profile"),
            h(
              KozmosDialogDescription,
              null,
              () =>
                "Make changes to your profile here. Click save when you're done.",
            ),
          ]),
          h("div", { class: "flex flex-col gap-4 py-4" }, [
            h(KozmosInput, {
              id: "name",
              label: "Name",
              defaultValue: "Pedro Duarte",
            }),
            h(KozmosInput, {
              id: "username",
              label: "Username",
              defaultValue: "@peduarte",
            }),
          ]),
          h(KozmosDialogFooter, null, () => [
            h(
              KozmosButton,
              { variant: "outline", type: "button" },
              () => "Cancel",
            ),
            h(KozmosButton, { type: "submit" }, () => "Save changes"),
          ]),
        ]),
      ]),
  }),
};

/**
 * React's WithoutClose (decision 245, GAP-360): a confirmation its own
 * buttons close, with `show-close` false. No close is drawn; Escape and the
 * footer's buttons still close it.
 */
export const WithoutClose: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosDialog, null, () => [
        h(KozmosDialogTrigger, { asChild: true }, () =>
          h(KozmosButton, { variant: "outline" }, () => "Delete source"),
        ),
        h(KozmosDialogContent, { showClose: false }, () => [
          h(KozmosDialogHeader, null, () => [
            h(KozmosDialogTitle, null, () => "Delete this source?"),
            h(
              KozmosDialogDescription,
              null,
              () =>
                "Its floors and places stop updating. You can add it again later.",
            ),
          ]),
          h(KozmosDialogFooter, null, () => [
            h(KozmosDialogClose, { asChild: true }, () =>
              h(KozmosButton, { variant: "outline" }, () => "Keep it"),
            ),
            h(KozmosDialogClose, { asChild: true }, () =>
              h(KozmosButton, { variant: "destructive" }, () => "Delete"),
            ),
          ]),
        ]),
      ]),
  }),
};

/**
 * React's Warning (GAP-531): what may be lost, with `tone="warning"` on the
 * header. A mark and a tint that fades out behind the title show it, and a
 * screen reader hears "Warning" before the title.
 */
export const Warning: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosDialog, null, () => [
        h(KozmosDialogTrigger, { asChild: true }, () =>
          h(KozmosButton, { variant: "outline" }, () => "Close the editor"),
        ),
        h(KozmosDialogContent, null, () => [
          h(KozmosDialogHeader, { tone: "warning" }, () => [
            h(KozmosDialogTitle, null, () => "Leave without saving?"),
            h(
              KozmosDialogDescription,
              null,
              () => "Your changes to this building will be lost.",
            ),
          ]),
          h(KozmosDialogFooter, null, () => [
            h(KozmosDialogClose, { asChild: true }, () =>
              h(KozmosButton, { variant: "outline" }, () => "Keep editing"),
            ),
            h(KozmosDialogClose, { asChild: true }, () =>
              h(
                KozmosButton,
                { variant: "destructive" },
                () => "Discard changes",
              ),
            ),
          ]),
        ]),
      ]),
  }),
};

const STATUSES = [
  {
    tone: "warning",
    trigger: "Leave",
    title: "Leave without saving?",
    description: "Your changes to this building will be lost.",
    cancel: "Keep editing",
    action: "Discard changes",
  },
  {
    tone: "critical",
    trigger: "Delete",
    title: "Delete this building?",
    description: "Its floors and places go with it. This cannot be undone.",
    cancel: "Cancel",
    action: "Delete building",
  },
  {
    tone: "success",
    trigger: "Publish",
    title: "Building published",
    description: "People see the new map from now on.",
    cancel: "Done",
    action: "View map",
  },
  {
    tone: "info",
    trigger: "Review",
    title: "A new map version is ready",
    description: "See what changed before you publish it.",
    cancel: "Later",
    action: "See changes",
  },
] as const;

/**
 * React's Statuses (decision 323): the four statuses a dialog can be about,
 * each with its own mark and tint.
 */
export const Statuses: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "flex flex-wrap gap-2" },
        STATUSES.map((status) =>
          h(KozmosDialog, { key: status.tone }, () => [
            h(KozmosDialogTrigger, { asChild: true }, () =>
              h(KozmosButton, { variant: "outline" }, () => status.trigger),
            ),
            h(KozmosDialogContent, null, () => [
              h(KozmosDialogHeader, { tone: status.tone }, () => [
                h(KozmosDialogTitle, null, () => status.title),
                h(KozmosDialogDescription, null, () => status.description),
              ]),
              h(KozmosDialogFooter, null, () => [
                h(KozmosDialogClose, { asChild: true }, () =>
                  h(KozmosButton, { variant: "outline" }, () => status.cancel),
                ),
                h(KozmosDialogClose, { asChild: true }, () =>
                  h(
                    KozmosButton,
                    {
                      variant:
                        status.tone === "warning" || status.tone === "critical"
                          ? "destructive"
                          : "default",
                    },
                    () => status.action,
                  ),
                ),
              ]),
            ]),
          ]),
        ),
      ),
  }),
};
