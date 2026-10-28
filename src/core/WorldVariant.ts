/** Boot-only layout selection. No second scene or renderer is constructed. */
export function parseWorldVariant(value: string | null | undefined): 'classic' | 'sloneczne' {
  return value === 'sloneczne' ? 'sloneczne' : 'classic';
}

export const WORLD_VARIANT = parseWorldVariant(
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('layout'),
);
export const IS_SLONECZNE = WORLD_VARIANT === 'sloneczne';
