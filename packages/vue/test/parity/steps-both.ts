import type * as React from "react";
import { act } from "react";
import type { VNode } from "vue";
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";
import { body, mountReact, mountVue, read, settle } from "./overlays";

/**
 * One owner's tree mounted in both, as an app holds it (its state in the
 * tree), and the same steps run on each: React's, then Vue's. What an
 * owner's listeners say (`hear`), what each reported to its analytics and
 * the document after each step are returned, for the spec to compare. The
 * order of what is heard is the order it was said in, analytics apart: an
 * event is dispatched in a batch, so its place among the listeners is read
 * from what a listener sees, never from here. Shared by the search and
 * browse parts' specs (SDK S3).
 */
export interface Side {
  heard: string[];
  events: ReturnType<typeof read>;
  /** The document as drawn, then after each step. */
  drawn: string[];
}
type Hear = (what: string) => void;

export async function stepsBoth({
  react,
  vue,
  steps,
}: {
  /** React's owner: a component, so it may hold state. */
  react: (hear: Hear) => () => React.ReactElement;
  /** Vue's owner's render, its refs made outside it. */
  vue: (hear: Hear) => () => VNode | VNode[];
  steps: (() => unknown)[];
}): Promise<{ react: Side; vue: Side }> {
  const run = async (side: "react" | "vue"): Promise<Side> => {
    const heard: string[] = [];
    const events: KozmosAnalyticsEvent[] = [];
    const hear: Hear = (what) => void heard.push(what);
    const drawn = [
      side === "react"
        ? await mountReact(react(hear), events)
        : await mountVue(vue(hear), events),
    ];
    for (const step of steps) {
      if (side === "react") await act(async () => void (await step()));
      else await step();
      await settle();
      drawn.push(body());
    }
    return { heard, events: read(events), drawn: drawn.map(plain) };
  };
  return { react: await run("react"), vue: await run("vue") };
}

/**
 * What is each framework's own way of writing the same document, left out:
 * a field's `value` attribute (React writes a controlled input's text to it
 * too, Vue to the property alone, which a spec reads), and the empty
 * `style` attribute React leaves on an element whose declarations it took
 * away.
 */
const plain = (html: string) =>
  html
    .replace(/(<input[^>]*?) value(?:="[^"]*")?/g, "$1")
    .replace(/ style(?:="")?(?=[ >])/g, "");
