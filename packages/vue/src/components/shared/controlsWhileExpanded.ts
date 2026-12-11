import { getCurrentInstance, onBeforeUnmount, onMounted, onUpdated } from "vue";

/**
 * A trigger names what it opens (`aria-controls`) only while it is open
 * (`aria-expanded="true"`), as Radix's triggers do from their 15 June 2026
 * releases. For a Reka UI trigger that writes its `aria-controls` always
 * (MenuSubTrigger): the component calling this draws that trigger as its
 * root element. Vue writes the attribute only when its value changes, so it
 * is put back here as the trigger opens. `changed` hears the element each
 * time its state may have changed.
 */
export function useControlsWhileExpanded(changed?: (element: Element) => void) {
  const instance = getCurrentInstance();
  let named: string | null = null;
  let observed: Element | null = null;
  let observer: MutationObserver | undefined;

  const apply = (element: Element) => {
    const current = element.getAttribute("aria-controls");
    if (current) named = current;
    if (element.getAttribute("aria-expanded") === "true") {
      if (!current && named) element.setAttribute("aria-controls", named);
    } else if (current !== null) element.removeAttribute("aria-controls");
    changed?.(element);
  };

  const sync = () => {
    const element = instance?.proxy?.$el as unknown;
    if (typeof Element === "undefined" || !(element instanceof Element)) return;
    if (element !== observed) {
      observer?.disconnect();
      observed = element;
      if (typeof MutationObserver !== "undefined") {
        observer = new MutationObserver(() => apply(element));
        observer.observe(element, {
          attributes: true,
          attributeFilter: ["aria-expanded", "aria-controls"],
        });
      }
    }
    apply(element);
  };

  onMounted(sync);
  onUpdated(sync);
  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = undefined;
    observed = null;
  });
}
