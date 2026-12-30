import type { Meta, StoryObj } from "@storybook/react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./Dialog";
import { Button } from "../Button/Button";
import { Input } from "../Input/Input";

const meta = {
  id: "components-dialog",
  title: "Core/Overlays/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Edit Profile</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <Input id="name" label="Name" defaultValue="Pedro Duarte" />
          <Input id="username" label="Username" defaultValue="@peduarte" />
        </div>
        <DialogFooter>
          <Button variant="outline" type="button">
            Cancel
          </Button>
          <Button type="submit">Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

/**
 * Decision 245 (GAP-360): a confirmation its own buttons close, with
 * `showClose={false}`. No close is drawn; Escape and the footer's buttons
 * still close it.
 */
export const WithoutClose: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Delete source</Button>
      </DialogTrigger>
      <DialogContent showClose={false}>
        <DialogHeader>
          <DialogTitle>Delete this source?</DialogTitle>
          <DialogDescription>
            Its floors and places stop updating. You can add it again later.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive">Delete</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

/**
 * GAP-531: what may be lost, with `tone="warning"` on the header. A mark and
 * a tint that fades out behind the title show it, and a screen reader hears
 * "Warning" before the title.
 */
export const Warning: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Close the editor</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader tone="warning">
          <DialogTitle>Leave without saving?</DialogTitle>
          <DialogDescription>
            Your changes to this building will be lost.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep editing</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive">Discard changes</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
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
 * Decision 323: the four statuses a dialog can be about, `warning`,
 * `critical`, `success` and `info`, each with its own mark and tint.
 */
export const Statuses: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {STATUSES.map((status) => (
        <Dialog key={status.tone}>
          <DialogTrigger asChild>
            <Button variant="outline">{status.trigger}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader tone={status.tone}>
              <DialogTitle>{status.title}</DialogTitle>
              <DialogDescription>{status.description}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">{status.cancel}</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  variant={
                    status.tone === "warning" || status.tone === "critical"
                      ? "destructive"
                      : "default"
                  }
                >
                  {status.action}
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  ),
};
