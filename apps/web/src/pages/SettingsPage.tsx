import { useRef, useState } from 'react';
import { sounds } from '../audio/SoundEngine.ts';
import { BROWSER_ONLY, SHOWS_ADS } from '../services/hosting.ts';
import { errorText } from '../services/api.ts';
import { features } from '../features.ts';
import { useProfile } from '../state/profile.ts';
import { useSettings } from '../state/settings.ts';

const toggles = [
  ['ambience', 'เพลงบรรยากาศที่โต๊ะไพ่', 'เสียงคลอเบา ๆ เล่นหลังจากคุณแตะโต๊ะครั้งแรก'],
  ['useMbti', 'ใช้ MBTI ในคำอ่าน', 'ปิดแล้วคำอ่านจะไม่มีมุมของ MBTI'],
  ['useBirth', 'ใช้สัญลักษณ์วันเกิดในคำอ่าน', 'ปิดแล้วคำอ่านจะไม่กล่าวถึงราศีและวันเกิด'],
] as const;

export function SettingsPage() {
  const settings = useSettings();
  const removeAll = useProfile((s) => s.removeAll);
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('');
  return (
    <section className="page page--narrow">
      <h1>ตั้งค่า</h1>
      <div className="setting">
        <label htmlFor="volume"><strong>ระดับเสียง</strong><span>{settings.muted ? 'ปิดเสียงอยู่' : `${Math.round(settings.volume * 100)}%`}</span></label>
        <input id="volume" type="range" min="0" max="1" step="0.05" value={settings.muted ? 0 : settings.volume} onChange={(e) => settings.set({ volume: Number(e.target.value), muted: false })} onPointerUp={() => { sounds.unlock(); sounds.play('reveal'); }} />
      </div>
      {toggles.filter(([key]) => key !== 'useMbti' || features.mbti).map(([key, label, hint]) => (
        <label key={key} className="setting">
          <span><strong>{label}</strong><span>{hint}</span></span>
          <input type="checkbox" role="switch" checked={settings[key]} onChange={(e) => settings.set({ [key]: e.target.checked })} />
        </label>
      ))}
      <h2>ข้อมูลที่เก็บไว้</h2>
      <p>เราเก็บข้อมูลของคุณ คำอ่านที่กดบันทึก รวมถึงชื่อ MBTI ราศี และไพ่ประจำวันเกิดของอีกฝ่ายในคำอ่านนั้น {BROWSER_ONLY ? 'ไว้ในเบราว์เซอร์นี้เท่านั้น ไม่ส่งไปที่เซิร์ฟเวอร์ คนที่ใช้เบราว์เซอร์เดียวกันอาจเปิดดูได้ และถ้าล้างข้อมูลเว็บไซต์ ข้อมูลทั้งหมดจะหายไป' : 'โดยผูกกับเบราว์เซอร์นี้ ไม่มีอีเมลหรือรหัสผ่าน ถ้าล้างคุกกี้จะเปิดข้อมูลเดิมไม่ได้'}</p>
      <button type="button" className="btn btn--danger" onClick={() => dialog.current?.showModal()}>ลบข้อมูลทั้งหมด</button>
      <p role="status">{message}</p>
      {SHOWS_ADS && (
        <>
          <h2>โฆษณาบนเว็บนี้</h2>
          <p>เว็บนี้ใช้ Google AdSense เพื่อให้เปิดไพ่ได้ฟรี Google และพาร์ตเนอร์อาจใช้คุกกี้ ที่อยู่ IP และหน้าที่คุณเปิด เพื่อเลือกและวัดผลโฆษณา เราไม่ส่งชื่อ วันเกิด หรือคำอ่านของคุณให้ Google</p>
          <p><a href="https://policies.google.com/technologies/partner-sites?hl=th" target="_blank" rel="noreferrer">Google ใช้ข้อมูลอย่างไร</a> และ <a href="https://myadcenter.google.com/" target="_blank" rel="noreferrer">ปิดโฆษณาตามความสนใจ</a></p>
        </>
      )}
      <dialog ref={dialog} className="dialog" aria-labelledby="delete-title">
        <h2 id="delete-title">ลบข้อมูลทั้งหมดไหม</h2>
        <p>ข้อมูลของคุณ {BROWSER_ONLY ? 'และคำอ่านที่บันทึกไว้จะถูกลบถาวร กู้คืนไม่ได้ ลิงก์ที่แชร์ไปแล้วยังเปิดได้ เพราะในลิงก์มีแค่ไพ่และหัวข้อ' : 'คำอ่านที่บันทึกไว้ และลิงก์ที่แชร์จะถูกลบถาวร กู้คืนไม่ได้'}</p>
        <div className="row">
          <button type="button" className="btn btn--danger" onClick={() => { dialog.current?.close(); void removeAll().then(() => setMessage('ลบข้อมูลทั้งหมดแล้ว'), (e) => setMessage(errorText(e))); }}>ลบทั้งหมด</button>
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>เก็บไว้</button>
        </div>
      </dialog>
    </section>
  );
}
