import * as recipe from "#kozmos-recipes";
import type { KozmosOnScreenKeyboardLayout } from "./types";

/**
 * The alphabets React exports beside its OnScreenKeyboard, by the same names:
 * the shared recipe's own (`recipes/on-screen-keyboard.ts`). Each is given its
 * type here, so the package's declarations name nothing outside it.
 */
export const ON_SCREEN_KEYBOARD_ENGLISH: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_ENGLISH;
export const ON_SCREEN_KEYBOARD_GERMAN: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_GERMAN;
export const ON_SCREEN_KEYBOARD_FRENCH: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_FRENCH;
export const ON_SCREEN_KEYBOARD_SPANISH: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_SPANISH;
export const ON_SCREEN_KEYBOARD_TURKISH: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_TURKISH;
export const ON_SCREEN_KEYBOARD_RUSSIAN: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_RUSSIAN;
export const ON_SCREEN_KEYBOARD_ARABIC: KozmosOnScreenKeyboardLayout =
  recipe.ON_SCREEN_KEYBOARD_ARABIC;
