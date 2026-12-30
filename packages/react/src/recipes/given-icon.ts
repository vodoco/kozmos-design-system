/**
 * The icon a product gave for a name (decisions 121 and 140): the map cards
 * draw an `iconName` only from the components the product hands them,
 * `{ calendar: Calendar }`. Not `<Icon name>`: a lookup by name keeps every
 * icon a name reaches in the app's bundle (86, about 20 KB gzip), where a
 * result list alone is 19 KB (tests/bundle/result-icons.spec.ts). React's and
 * Vue's POIResultCard and POIDetailPanel read it. Framework-free
 * (`recipes.framework-free.test.ts`): each framework passes its own icon
 * components.
 *
 * Only the map's own keys: an inherited name such as `constructor` draws
 * nothing.
 */
export function givenIcon<Icon>(
  icons: Readonly<Partial<Record<string, Icon>>> | undefined,
  name: string | undefined,
): Icon | undefined {
  if (!icons || !name || !Object.prototype.hasOwnProperty.call(icons, name))
    return undefined;
  return icons[name];
}
