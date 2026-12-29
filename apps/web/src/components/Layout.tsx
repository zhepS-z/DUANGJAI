import type { FeatureId } from '@duangjai/core';
import { Brain, History, Layers, LockKeyhole, Settings, Sparkles, Split, UserRound, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { features } from '../features.ts';
import { asset } from '../services/hosting.ts';
import { ComingSoonBadge, showComingSoon } from './ComingSoon.tsx';
import { BubbleGroup } from './glass/BubbleGroup.tsx';
import { GlassTooltip } from './glass/Glass.tsx';

const main: [string, string, LucideIcon, FeatureId?][] = [
  ['/reading', 'เปิดไพ่', Sparkles],
  ['/deck', 'สำรับ', Layers],
  ['/mbti', 'MBTI', Brain, 'mbti'],
  ['/what-if', 'ถ้าหาก', Split, 'whatIf'],
  ['/history', 'บันทึก', History],
];
const personal = [
  ['/profile', 'ข้อมูลของฉัน', UserRound],
  ['/settings', 'ตั้งค่า', Settings],
] as const;

/** Glass navigation: a floating bar on top of wide screens, a tab bar at the bottom of small ones. */
function GlassNavigation() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(scrollY > 8);
    update();
    addEventListener('scroll', update, { passive: true });
    return () => removeEventListener('scroll', update);
  }, []);
  return (
    <header className={scrolled ? 'nav is-scrolled' : 'nav'}>
      <Link className="brand" to="/" aria-label="DUANGJAI หน้าแรก">
        <img src={asset('/favicon.svg')} alt="" width="32" height="32" />
        <span>DUANGJAI</span>
      </Link>
      <nav className="dock glass" aria-label="เมนูหลัก">
        <BubbleGroup className="dock__items">
          {main.map(([to, label, Icon, feature]) => feature && !features[feature]
            ? (
              <button key={to} type="button" data-bubble="" className="is-locked" aria-haspopup="dialog" onClick={() => showComingSoon(feature)}>
                <span className="dock__icon"><Icon aria-hidden="true" /><LockKeyhole className="dock__lock" aria-hidden="true" /></span>{label}<ComingSoonBadge />
              </button>
            )
            : <NavLink key={to} to={to} data-bubble=""><Icon aria-hidden="true" />{label}</NavLink>)}
        </BubbleGroup>
      </nav>
      <nav className="glass glass--float" aria-label="ส่วนตัว">
        {personal.map(([to, label, Icon]) => <NavLink key={to} to={to} className="icon-btn" aria-label={label}><Icon aria-hidden="true" /><GlassTooltip>{label}</GlassTooltip></NavLink>)}
      </nav>
    </header>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const immersive = pathname === '/reading/table' || pathname === '/deck';
  useEffect(() => { scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return (
    <div className={immersive ? 'shell shell--immersive' : 'shell'}>
      <a className="skip" href="#main">ข้ามไปยังเนื้อหา</a>
      {!immersive && <GlassNavigation />}
      <main id="main" tabIndex={-1}>{children}</main>
      {!immersive && (
        <footer className="footer">
          <p>DUANGJAI ใช้ไพ่ทาโรต์{features.mbti && ' MBTI'} และสัญลักษณ์วันเกิดเป็นเครื่องมือชวนคิด ไม่ใช่คำทำนายที่พิสูจน์ได้ และไม่ใช้แทนคำแนะนำจากแพทย์ นักกฎหมาย หรือที่ปรึกษาการเงิน</p>
        </footer>
      )}
    </div>
  );
}
