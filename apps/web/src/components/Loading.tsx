export function Loading({ label = 'กำลังเตรียมไพ่' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading__cards" aria-hidden="true"><i /><i /><i /></span>
      {label}
    </div>
  );
}
