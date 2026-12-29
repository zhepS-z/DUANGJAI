import { getAllMbti, mbtiGroups, type MbtiProfile } from '@duangjai/core';
import { useId } from 'react';
import { features } from '../features.ts';
import type { PersonDraft } from '../state/reading.ts';

export function MbtiSelect({ value, onChange, label = 'MBTI', optional = true }: { value: string; onChange(v: string): void; label?: string; optional?: boolean }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <small>ไม่บังคับ</small>}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {optional && <option value="">ไม่ระบุ</option>}
        {(Object.keys(mbtiGroups) as MbtiProfile['group'][]).map((g) => (
          <optgroup key={g} label={mbtiGroups[g]}>
            {getAllMbti().filter((p) => p.group === g).map((p) => <option key={p.type} value={p.type}>{p.type} {p.name}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

interface Props { value: PersonDraft; onChange(v: PersonDraft): void; requireDate?: boolean; nameLabel?: string }

export function PersonFields({ value, onChange, requireDate = false, nameLabel = 'ชื่อที่อยากให้เรียก' }: Props) {
  const id = useId();
  const set = (patch: Partial<PersonDraft>) => onChange({ ...value, ...patch });
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return (
    <div className="fields">
      <div className="field">
        <label htmlFor={`${id}n`}>{nameLabel}<small>ไม่บังคับ</small></label>
        <input id={`${id}n`} value={value.name} maxLength={40} autoComplete="off" onChange={(e) => set({ name: e.target.value })} />
      </div>
      {features.mbti && <MbtiSelect value={value.mbti} onChange={(mbti) => set({ mbti })} />}
      <div className="field">
        <label htmlFor={`${id}d`}>วันเกิด (ค.ศ.){!requireDate && <small>ไม่บังคับ</small>}</label>
        <input id={`${id}d`} type="date" min={`${now.getFullYear() - 119}-01-01`} max={today} required={requireDate} value={value.birthDate} onChange={(e) => set({ birthDate: e.target.value, ...(!e.target.value && { birthTime: '' }) })} />
      </div>
      <div className="field">
        <label htmlFor={`${id}t`}>เวลาเกิด<small>ไม่บังคับ</small></label>
        <input id={`${id}t`} type="time" value={value.birthTime} disabled={!value.birthDate} onChange={(e) => set({ birthTime: e.target.value })} />
      </div>
    </div>
  );
}
