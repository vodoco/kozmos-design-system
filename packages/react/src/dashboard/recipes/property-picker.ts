/** What the picker reads of a property. */
export interface PropertyPickerEntry {
  id: string;
  name: string;
  type: string;
  description?: string;
  suggested?: boolean;
}
export type PropertyPickerTab = "suggested" | "others";

/** A property as a Listbox option: its type, then its description, under its name. */
function toOption(property: PropertyPickerEntry, group?: string) {
  const description = property.description?.trim();
  return {
    value: property.id,
    label: property.name,
    description: description
      ? `${property.type} · ${description}`
      : property.type,
    group,
  };
}

/**
 * What the picker lists for what is typed and the tab chosen, and the list's
 * name. Browsing with suggestions: a tab each. Searching (case-insensitive,
 * on the name only, as Cloud's search is): one list across both, under their
 * groups while anything is suggested. Nothing suggested: one list.
 */
export function readPropertyPicker(
  properties: PropertyPickerEntry[],
  query: string,
  tab: PropertyPickerTab,
  labels: { suggested: string; others: string; list: string },
) {
  const suggested = properties.filter((property) => property.suggested);
  const others = properties.filter((property) => !property.suggested);
  const needle = query.trim().toLocaleLowerCase();
  const searching = needle.length > 0;
  const withTabs = !searching && suggested.length > 0;
  const list = (from: PropertyPickerEntry[], group?: string) =>
    from
      .filter((property) => property.name.toLocaleLowerCase().includes(needle))
      .map((property) => toOption(property, group));
  return {
    searching,
    withTabs,
    name: withTabs ? labels[tab] : labels.list,
    options: withTabs
      ? list(tab === "suggested" ? suggested : others)
      : suggested.length > 0
        ? [...list(suggested, labels.suggested), ...list(others, labels.others)]
        : list(others),
  };
}

/**
 * Whether a key pressed in the list gives the search the focus: Up from the
 * first option, as it came, which the list must not hear too (`taken`), and
 * typing, whose letter the search then takes.
 */
export function propertyPickerToSearch(
  event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">,
  list: Element,
): { taken: boolean } | null {
  if (
    event.key === "ArrowUp" &&
    list.getAttribute("aria-activedescendant") === `${list.id}-option-0`
  )
    return { taken: true };
  return event.key.length === 1 &&
    event.key !== " " &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
    ? { taken: false }
    : null;
}
