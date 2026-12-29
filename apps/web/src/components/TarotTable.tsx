import { asset } from '../services/hosting.ts';
import { deckCards, getAllCards, CARD_BACK, type DeckId, type TarotCard } from '@duangjai/core';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { sounds } from '../audio/SoundEngine.ts';
import { TarotScene, type HoverInfo, type SceneEvents, type SceneMode } from '../three/TarotScene.ts';
import { Loading } from './Loading.tsx';

export const faces = getAllCards().map((c) => ({ id: c.id, label: c.name, front: asset(c.artwork.front) }));
export const cardByFace = (index: number): TarotCard => getAllCards()[index]!;

interface Props {
  ref?: Ref<TarotScene | null>;
  mode: SceneMode;
  /** Which deck lies on the table. */
  deck?: DeckId;
  slotLabels?: readonly string[];
  label: string;
  onReady?: (scene: TarotScene) => void;
  onPlaced?: SceneEvents['placed'];
  onRevealed?: SceneEvents['revealed'];
  onFocused?: SceneEvents['focused'];
  onFailed: () => void;
}

const noSlots: readonly string[] = [];

/** Mounts the scene once and forwards events. React state never recreates 3D objects. */
export function TarotTable({ ref, mode, deck = 'full', slotLabels = noSlots, label, ...callbacks }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<TarotScene | null>(null);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const latest = useRef(callbacks);
  latest.current = callbacks;
  useImperativeHandle(ref, () => scene as TarotScene, [scene]);

  useEffect(() => {
    let instance: TarotScene;
    try {
      instance = new TarotScene(host.current!, {
        faces: faces.slice(0, deckCards(deck).length), back: asset(CARD_BACK), mode, slotLabels,
        events: {
          ready: () => { setReady(true); latest.current.onReady?.(instance); },
          hover: setHover,
          placed: (f, s) => latest.current.onPlaced?.(f, s),
          revealed: (f, s) => latest.current.onRevealed?.(f, s),
          focused: (f) => latest.current.onFocused?.(f),
          sound: (name) => sounds.play(name),
          failed: () => latest.current.onFailed(),
        },
      });
    } catch (error) {
      console.warn('WebGL is unavailable, using the 2D table.', error);
      latest.current.onFailed();
      return;
    }
    setScene(instance);
    if (import.meta.env.DEV) (window as unknown as { tarotScene: TarotScene }).tarotScene = instance;
    const unlock = () => sounds.unlock();
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);
    return () => {
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', unlock);
      sounds.suspend();
      setReady(false);
      setHover(null);
      setScene(null);
      instance.dispose();
    };
  }, [mode, deck, slotLabels]);

  const text = hover && (hover.faceIndex === null ? `ใบที่ ${hover.order}` : `${cardByFace(hover.faceIndex).name}, ${cardByFace(hover.faceIndex).name_th}`);
  return (
    <div
      ref={host}
      className="table3d"
      role="application"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') scene?.stepHover(e.key === 'ArrowRight' ? 1 : -1);
        else if (e.key === 'Enter' || e.key === ' ') scene?.activateHovered();
        else return;
        e.preventDefault();
      }}
    >
      {!ready && <div className="table3d__loading"><Loading label="กำลังจัดโต๊ะไพ่" /></div>}
      {hover && <div className="table3d__tip" style={{ left: hover.x, top: hover.y }}>{text}</div>}
      <div className="visually-hidden" aria-live="polite">{text}</div>
    </div>
  );
}
