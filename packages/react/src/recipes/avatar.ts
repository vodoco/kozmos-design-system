/**
 * Avatar's recipe: the classes an avatar, its image and its fallback draw
 * with, for every framework that draws one. React's `Avatar` (on Radix) and
 * Vue's `KozmosAvatar` both build their elements from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/**
 * `default`, 40, its initials at 14/20 medium, or `sm`, 24 (decision 221),
 * its initials at 12/16: for a row that keeps its own height, such as an option's media (decision 215).
 */
export type AvatarSize = "default" | "sm";

/**
 * The avatar's own box, round, at its size, and what marks a small one
 * (`data-size`; a default one carries none). One call, so React's bundle
 * pays for one.
 */
export function avatarBox(
  size: AvatarSize | undefined,
): [className: string, dataSize: "sm" | undefined] {
  const small = size === "sm";
  return [
    `relative flex shrink-0 overflow-hidden rounded-pill ${small ? "h-6 w-6 text-xs font-normal" : "h-10 w-10 text-sm font-medium"}`,
    small ? "sm" : undefined,
  ];
}

/** The image, filling the box: cropped to it, never squashed into it. */
export const AVATAR_IMAGE_CLASS = "aspect-square h-full w-full object-cover";

/** The fallback, the initials centred on background/200, as in Figma. */
export const AVATAR_FALLBACK_CLASS =
  "flex h-full w-full items-center justify-center rounded-pill bg-secondary text-secondary-foreground";
