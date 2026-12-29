import type { FeatureId } from '@duangjai/core';
import { Brain, Heart, LockKeyhole, Split, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { create } from 'zustand';
import { features } from '../features.ts';
import { GlassIconButton, GlassSelectionCard } from './glass/Glass.tsx';

/** How each switchable feature is introduced while it is locked. Whether it is locked is decided in core. */
const upcoming: Record<FeatureId, { icon: LucideIcon; title: string; note: string }> = {
  mbti: { icon: Brain, title: 'MBTI กับไพ่', note: 'อ่านไพ่ใบเดียวกันผ่านมุมมองของคนทั้ง 16 แบบ' },
  whatIf: { icon: Split, title: 'ถ้าหากเลือกอีกทาง', note: 'สำรวจเส้นทางสมมติ ว่าอะไรอาจต่างออกไป' },
  relationship: { icon: Heart, title: 'ไพ่ความสัมพันธ์', note: 'เปิดไพ่เรื่องของคุณกับใครอีกคน' },
};
const locked = (Object.keys(upcoming) as FeatureId[]).filter((id) => !features[id]);

const useDialog = create<{ feature: FeatureId | null }>()(() => ({ feature: null }));
export const showComingSoon = (feature: FeatureId) => useDialog.setState({ feature });

export const ComingSoonBadge = () => <span className="soon-badge"><LockKeyhole aria-hidden="true" />Coming Soon</span>;

function Message({ feature, as: Heading }: { feature: FeatureId; as: 'h1' | 'h2' }) {
  const { icon: Icon, title, note } = upcoming[feature];
  return (
    <>
      <span className="orb soon__orb" aria-hidden="true"><Icon /></span>
      <ComingSoonBadge />
      <Heading id="soon-title">{title}</Heading>
      <p>{note}</p>
      <p className="muted">สิ่งพิเศษกำลังจะมา เรากำลังเตรียมประสบการณ์ที่ลึกขึ้นให้คุณ รอติดตามบทต่อไปของ DUANGJAI</p>
    </>
  );
}

/** One dialog for the whole app. It opens only when someone presses a locked feature. */
export function ComingSoonDialog() {
  const { feature } = useDialog();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (feature) dialog.current?.showModal(); }, [feature]);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className="dialog soon" aria-labelledby="soon-title" onClose={() => useDialog.setState({ feature: null })} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      {feature && (
        <div className="soon__body">
          <span className="soon__close"><GlassIconButton icon={X} label="ปิด" onClick={close} /></span>
          <Message feature={feature} as="h2" />
          <button type="button" className="btn btn--primary" onClick={close}>ไว้เจอกัน</button>
        </div>
      )}
    </dialog>
  );
}

/** What a direct link to a locked feature shows. */
export const ComingSoonPage = ({ feature, children }: { feature: FeatureId; children?: ReactNode }) => (
  <section className="page page--narrow soon soon--page">
    <Message feature={feature} as="h1" />
    {children ?? <Link className="btn btn--primary" to="/reading">เปิดไพ่ตอนนี้</Link>}
  </section>
);

/** Guards a route. The feature's code is not even downloaded while it is locked. */
export const FeatureGate = ({ feature, children }: { feature: FeatureId; children: ReactNode }) => (features[feature] ? children : <ComingSoonPage feature={feature} />);

/** The features still to come, on the home page. Gone once everything is open. */
export function ComingSoonShelf() {
  if (!locked.length) return null;
  return (
    <section className="band shelf">
      <h2>บทต่อไปของ DUANGJAI</h2>
      <div className="shelf__items">
        {locked.map((id) => {
          const { icon, title, note } = upcoming[id];
          return <GlassSelectionCard key={id} icon={icon} title={title} note={note} selected={false} badge={<ComingSoonBadge />} onSelect={() => showComingSoon(id)} />;
        })}
      </div>
    </section>
  );
}
