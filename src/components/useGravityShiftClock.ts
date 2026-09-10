import type { GravityDirection } from '../game';

export function arrowForGravity(dir: GravityDirection | null | undefined): string {
  if (dir === 'up') return '↑';
  if (dir === 'down') return '↓';
  return '·';
}
