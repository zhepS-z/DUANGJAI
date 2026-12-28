import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { asset } from '../services/hosting.ts';

const links = [
  ['/reading', 'เปิดไพ่'],
  ['/mbti', 'MBTI กับไพ่'],
  ['/what-if', 'ถ้าหาก'],
  ['/deck', 'สำรับไพ่'],
  ['/history', 'บันทึก'],
  ['/profile', 'ข้อมูลของฉัน'],
  ['/settings', 'ตั้งค่า'],
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const immersive = pathname === '/reading/table' || pathname === '/deck';
  useEffect(() => {
    setOpen(false);
    scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return (
    <div className={immersive ? 'shell shell--immersive' : 'shell'}>
      <a className="skip" href="#main">ข้ามไปยังเนื้อหา</a>
      <header className="nav">
        <Link className="brand" to="/" aria-label="DUANGJAI หน้าแรก">
          <img src={asset('/favicon.svg')} alt="" width="30" height="30" />
          <span>DUANGJAI</span>
        </Link>
        <button className="nav__toggle" type="button" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
          {open ? 'ปิด' : 'เมนู'}
        </button>
        <nav id="nav-links" className={open ? 'nav__links is-open' : 'nav__links'} aria-label="เมนูหลัก">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      {!immersive && (
        <footer className="footer">
          <p>DUANGJAI ใช้ไพ่ทาโรต์ MBTI และสัญลักษณ์วันเกิดเป็นเครื่องมือชวนคิด ไม่ใช่คำทำนายที่พิสูจน์ได้ และไม่ใช้แทนคำแนะนำจากแพทย์ นักกฎหมาย หรือที่ปรึกษาการเงิน</p>
        </footer>
      )}
    </div>
  );
}
