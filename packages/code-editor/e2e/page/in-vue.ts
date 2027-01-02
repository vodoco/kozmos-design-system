import { createApp, h } from "vue";
import { KozmosCodeEditor } from "../../src/vue";
import type { Shown } from "./editors";

export function mount(
  root: HTMLElement,
  editors: readonly Shown[],
  tell: (id: string, name: string, what: unknown) => void,
) {
  createApp({
    render: () =>
      editors.map(({ id, props }) =>
        h("section", { key: id, "data-testid": id }, [
          h("form", { onSubmit: (event: Event) => event.preventDefault() }, [
            h(KozmosCodeEditor, {
              ...props,
              // As a template has it, beside React's.
              maxlength: props.maxLength,
              "onUpdate:modelValue": (text) => tell(id, "change", text),
              onFormat: (text) => tell(id, "format", text),
              onCheck: (error) => tell(id, "check", error),
            }),
          ]),
        ]),
      ),
  }).mount(root);
}
