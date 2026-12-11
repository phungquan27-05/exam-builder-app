import lottie from 'lottie-web/build/player/lottie_light';
import { useEffect, useRef } from 'react';
import animation from '@/assets/qr-scan.json';
import { ScanGlyph } from './ScanGlyph';

export function ScanAnimation({ reducedMotion }: { reducedMotion: boolean }) {
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion || !overlay.current) return;
    const player = lottie.loadAnimation({
      container: overlay.current,
      renderer: 'svg',
      animationData: animation,
      autoplay: true,
      loop: true,
    });
    return () => player.destroy();
  }, [reducedMotion]);

  return (
    <div aria-hidden style={{ position: 'relative', width: 32, height: 32, pointerEvents: 'none' }}>
      <ScanGlyph hideCorners={!reducedMotion} />
      {!reducedMotion ? <div ref={overlay} data-testid="qr-scan-sweep" style={{ position: 'absolute', inset: 0 }} /> : null}
    </div>
  );
}
