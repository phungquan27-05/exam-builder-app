import lottie from 'lottie-web/build/player/lottie_light';
import { Scan } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import animation from '@/assets/qr-scan.json';

export function ScanAnimation() {
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!overlay.current) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const player = lottie.loadAnimation({
      container: overlay.current,
      renderer: 'svg',
      animationData: animation,
      autoplay: false,
      loop: true,
    });

    function syncPlayback() {
      if (preference.matches) {
        player.goToAndStop(0, true);
      } else {
        player.play();
      }
    }

    syncPlayback();
    preference.addEventListener('change', syncPlayback);
    return () => {
      preference.removeEventListener('change', syncPlayback);
      player.destroy();
    };
  }, []);

  return (
    <div aria-hidden style={{ position: 'relative', width: 26, height: 26, pointerEvents: 'none' }}>
      <Scan color="#fff" size={26} strokeWidth={1.8} />
      <div ref={overlay} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
}
