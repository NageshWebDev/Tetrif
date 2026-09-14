import { useEffect, useState } from 'react';
import { Monitor } from 'lucide-react';
import { isDesktopClient } from '../player/device';
import './DesktopOnly.css';

type Props = {
  /** When true, fills the screen as a blocking overlay. */
  fullscreen?: boolean;
};

export function useIsDesktopClient(): boolean {
  const [desktop, setDesktop] = useState(() =>
    typeof window !== 'undefined' ? isDesktopClient() : true,
  );

  useEffect(() => {
    const update = () => setDesktop(isDesktopClient());
    update();
    window.addEventListener('resize', update);
    const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqWide = window.matchMedia('(min-width: 901px)');
    mqFine.addEventListener('change', update);
    mqWide.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mqFine.removeEventListener('change', update);
      mqWide.removeEventListener('change', update);
    };
  }, []);

  return desktop;
}

export function DesktopOnlyNotice({ fullscreen = false }: Props) {
  return (
    <div className={`gg-desktop-only${fullscreen ? ' fullscreen' : ''}`} role="status">
      <Monitor size={28} strokeWidth={2.2} aria-hidden />
      <p className="gg-desktop-only-title">Desktop only for now</p>
      <p className="gg-desktop-only-body">
        Tetrif needs a keyboard — please open it on a <strong>PC or laptop</strong>. Mobile and
        tablet play are coming later.
      </p>
    </div>
  );
}
