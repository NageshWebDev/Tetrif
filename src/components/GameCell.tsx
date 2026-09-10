import type { CSSProperties } from 'react';

/** Shared cell face — same visuals as in-game board blocks. */
export function GameCell({
  tint,
  className,
  style,
}: {
  tint: number;
  className?: string;
  style?: CSSProperties;
}) {
  return <div className={`gg-block tint-${tint} ${className ?? ''}`} style={style} />;
}
