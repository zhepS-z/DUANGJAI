import { Download, ImageUp, Link2, RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { canShareStory, downloadStory, drawLink, shareStory, siteAddress, storyFile } from '../story/share.ts';
import { templateNames, type StoryContent, type StoryTemplate } from '../story/content.ts';
import { GlassIconButton } from './glass/Glass.tsx';

interface Made { url: string; file: File; canShare: boolean }
interface Props {
  content: StoryContent;
  /** The public link for this result. Asked for only when someone copies it. */
  getLink(): Promise<string>;
  /** What the link shows to people who open it. */
  linkNote: string;
}

export function StoryShare({ content, getLink, linkNote }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [template, setTemplate] = useState<StoryTemplate>('spread');
  const [seed, setSeed] = useState(0);
  const [made, setMade] = useState<Made | null>(null);
  const [state, setState] = useState<'drawing' | 'ready' | 'failed'>('drawing');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const key = JSON.stringify(content);

  useEffect(() => {
    if (!open) return;
    let current = true;
    let url = '';
    setState('drawing');
    // The drawing code is only downloaded by people who open this
    import('../story/draw.ts').then((m) => m.drawStory(JSON.parse(key) as StoryContent, template, seed, siteAddress(), drawLink())).then((blob) => {
      if (!current) return;
      const file = storyFile(blob);
      url = URL.createObjectURL(blob);
      setMade({ url, file, canShare: canShareStory(file) });
      setState('ready');
    }).catch(() => { if (current) setState('failed'); });
    return () => { current = false; setMade(null); if (url) URL.revokeObjectURL(url); };
  }, [open, template, seed, key]);

  const show = () => { setMessage(''); setLink(''); setOpen(true); dialog.current?.showModal(); };
  const close = () => dialog.current?.close();
  const share = async () => {
    if (!made) return;
    setBusy(true);
    setMessage('');
    const result = await shareStory(made.file);
    setBusy(false);
    setMessage({
      'handed-over': 'ส่งรูปให้แอปที่เลือกแล้ว ถ้าเลือก Instagram ให้กดโพสต์ในแอปอีกครั้ง',
      cancelled: 'ยังไม่ได้แชร์ รูปยังอยู่ตรงนี้ กดแชร์ใหม่ได้เลย',
      failed: 'เปิดหน้าแชร์ไม่สำเร็จ ลองอีกครั้ง หรือดาวน์โหลดรูปไปลงเอง',
    }[result]);
  };
  const download = () => { if (made) { downloadStory(made.url); setMessage('เริ่มดาวน์โหลดรูปแล้ว'); } };
  const copy = async () => {
    setBusy(true);
    setMessage('');
    setLink('');
    let url = '';
    try {
      url = await getLink();
      await navigator.clipboard.writeText(url);
      setMessage(`คัดลอกลิงก์แล้ว วางในสติกเกอร์ลิงก์ของสตอรี่ได้เลย ${linkNote}`);
    } catch {
      // Some phones refuse to copy after waiting for the link, so show it to be copied by hand
      if (url) { setLink(url); setMessage('คัดลอกให้ไม่ได้ กดค้างที่ลิงก์เพื่อคัดลอกเอง'); } else setMessage('สร้างลิงก์ไม่สำเร็จ ลองอีกครั้ง');
    }
    setBusy(false);
  };
  const touch = matchMedia('(pointer: coarse)').matches;
  const ready = state === 'ready' && !!made;
  return (
    <>
      <button type="button" className="btn btn--primary" aria-haspopup="dialog" onClick={show}><ImageUp aria-hidden="true" />แชร์ลง Instagram Story</button>
      <dialog ref={dialog} className="dialog story" aria-labelledby="story-title" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        {open && (
          <div className="story__body">
            <div className="story__head"><h2 id="story-title">รูปสำหรับสตอรี่</h2><GlassIconButton icon={X} label="ปิด" onClick={close} /></div>
            <div className="story__preview" aria-busy={state === 'drawing'}>
              {made && <img src={made.url} alt={`ตัวอย่างรูปสตอรี่แบบ${templateNames[content.kind][template]}`} />}
              {state === 'drawing' && <p className="muted">กำลังวาดรูป</p>}
              {state === 'failed' && <p>วาดรูปไม่สำเร็จ <button type="button" className="btn btn--small" onClick={() => setSeed(seed + 1)}>ลองใหม่</button></p>}
            </div>
            <div className="story__side">
              <div className="story__looks">
                <div className="tabs" role="group" aria-label="แบบของรูป">
                  {(['spread', 'focus'] as const).map((t) => <button key={t} type="button" aria-pressed={t === template} onClick={() => setTemplate(t)}>{templateNames[content.kind][t]}</button>)}
                </div>
                <button type="button" className="btn btn--small" disabled={state === 'drawing'} onClick={() => setSeed(seed + 1)}><RefreshCw aria-hidden="true" />เปลี่ยนแสง</button>
              </div>
              {ready && !made.canShare && (
                <p className="story__how">{touch
                  ? 'เบราว์เซอร์นี้ส่งรูปเข้าแอปตรง ๆ ไม่ได้ ดาวน์โหลดรูปหรือกดค้างที่รูปเพื่อบันทึก แล้วเปิด Instagram สร้างสตอรี่ และเลือกรูปนี้'
                  : 'บนคอมพิวเตอร์ ดาวน์โหลดรูปแล้วส่งเข้ามือถือ หรือคัดลอกลิงก์ไปเปิดบนมือถือแล้วแชร์จากตรงนั้น'}</p>
              )}
              <div className="story__actions">
                {made?.canShare && <button type="button" className="btn btn--primary" disabled={!ready || busy} onClick={() => void share()}><ImageUp aria-hidden="true" />เลือกแอปที่จะแชร์</button>}
                <button type="button" className={`btn ${made?.canShare ? '' : 'btn--primary'}`} disabled={!ready} onClick={download}><Download aria-hidden="true" />ดาวน์โหลดรูป</button>
                <button type="button" className="btn" disabled={busy} onClick={() => void copy()}><Link2 aria-hidden="true" />คัดลอกลิงก์</button>
              </div>
              {link && <input className="story__link" readOnly aria-label="ลิงก์ของผลนี้" value={link} onFocus={(e) => e.target.select()} />}
              <p role="status" className="story__status">{message}</p>
              {ready && made.canShare && !message && <p className="muted">เลือก Instagram จากรายการแอป ถ้าไม่มีในรายการ ให้ดาวน์โหลดรูปไปลงเอง</p>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
