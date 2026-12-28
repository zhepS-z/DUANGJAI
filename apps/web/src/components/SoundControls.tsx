import { useSettings } from '../state/settings.ts';

export function SoundControls() {
  const { volume, muted, set } = useSettings();
  return (
    <div className="sound">
      <button type="button" className="btn btn--small" aria-pressed={muted} onClick={() => set({ muted: !muted })}>{muted ? 'เปิดเสียง' : 'ปิดเสียง'}</button>
      <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume} aria-label="ระดับเสียง" onChange={(e) => set({ volume: Number(e.target.value), muted: false })} />
    </div>
  );
}
