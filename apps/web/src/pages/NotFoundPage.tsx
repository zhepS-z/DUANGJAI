import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="page page--narrow center">
      <h1>ไม่พบหน้านี้</h1>
      <p className="lead">ลิงก์อาจเปลี่ยนไปแล้ว</p>
      <Link className="btn" to="/">กลับหน้าแรก</Link>
    </section>
  );
}
