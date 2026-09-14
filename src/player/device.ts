/** True when the client looks like a PC/laptop suitable for keyboard play. */
export function isDesktopClient(): boolean {
  if (typeof window === 'undefined') return true;

  const fineDesktop = window.matchMedia(
    '(min-width: 901px) and (hover: hover) and (pointer: fine)',
  ).matches;
  if (fineDesktop) return true;

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const noHover = window.matchMedia('(hover: none)').matches;
  const touchPoints = navigator.maxTouchPoints ?? 0;
  const narrow = window.innerWidth < 901;

  // Phones / tablets / touch-first devices
  if (coarse || noHover) return false;
  if (touchPoints > 0 && narrow) return false;
  if (narrow) return false;

  return true;
}
