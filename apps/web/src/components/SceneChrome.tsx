import { ArrowLeft, Maximize, Minimize, RotateCcw, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { sounds } from '../audio/SoundEngine.ts';
import { useSettings } from '../state/settings.ts';
import { GlassFloatingControls, GlassIconButton } from './glass/Glass.tsx';

export function SoundToggle() {
  const { volume, muted, set } = useSettings();
  const on = !muted && volume > 0;
  const toggle = () => {
    set(on ? { muted: true } : { muted: false, volume: volume || 0.6 });
    if (!on) { sounds.unlock(); sounds.play('place'); }
  };
  return <GlassIconButton icon={on ? Volume2 : VolumeX} label={on ? 'ปิดเสียง' : 'เปิดเสียง'} className={on ? '' : 'is-off'} onClick={toggle} />;
}

const onFullscreen = (notify: () => void) => { document.addEventListener('fullscreenchange', notify); return () => document.removeEventListener('fullscreenchange', notify); };

/** Hidden where the browser has no page fullscreen, such as Safari on iPhone. */
export function FullscreenToggle() {
  const active = useSyncExternalStore(onFullscreen, () => !!document.fullscreenElement);
  // Other pages have no button to leave fullscreen
  useEffect(() => () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }, []);
  if (!document.fullscreenEnabled) return null;
  const toggle = () => void (active ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return <GlassIconButton icon={active ? Minimize : Maximize} label={active ? 'ออกจากเต็มจอ' : 'เต็มจอ'} onClick={toggle} />;
}

interface Props { back: string; backLabel: string; onReset?: () => void; onZoom?: (factor: number) => void }
/** The only controls on screen beside the 3D table. */
export function SceneChrome({ back, backLabel, onReset, onZoom }: Props) {
  return (
    <div className="chrome">
      <GlassFloatingControls><GlassIconButton icon={ArrowLeft} label={backLabel} to={back} /></GlassFloatingControls>
      <GlassFloatingControls aria-label="ควบคุมโต๊ะไพ่">
        {onZoom && <span className="chrome__zoom">
          <GlassIconButton icon={ZoomIn} label="ซูมเข้า" onClick={() => onZoom(0.75)} />
          <GlassIconButton icon={ZoomOut} label="ซูมออก" onClick={() => onZoom(1.33)} />
        </span>}
        {onReset && <GlassIconButton icon={RotateCcw} label="รีเซ็ตมุมกล้อง" onClick={onReset} />}
        <SoundToggle />
        <FullscreenToggle />
      </GlassFloatingControls>
    </div>
  );
}
