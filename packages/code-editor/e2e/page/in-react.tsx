import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CodeEditor } from "../../src";
import type { Shown } from "./editors";

export function mount(
  root: HTMLElement,
  editors: readonly Shown[],
  tell: (id: string, name: string, what: unknown) => void,
) {
  createRoot(root).render(
    <StrictMode>
      {editors.map(({ id, props }) => (
        <section key={id} data-testid={id}>
          <form onSubmit={(event) => event.preventDefault()}>
            <CodeEditor
              {...props}
              onChange={(text) => tell(id, "change", text)}
              onFormat={(text) => tell(id, "format", text)}
              onCheck={(error) => tell(id, "check", error)}
            />
          </form>
        </section>
      ))}
    </StrictMode>,
  );
}
