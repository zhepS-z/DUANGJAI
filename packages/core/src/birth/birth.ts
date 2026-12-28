import type { Element } from '../tarot/types.ts';

export interface BirthInput { date: string; time?: string | null }
export interface BirthContext {
  age: number;
  sign: { name: string; element: Element; quality: string };
  weekday: { name: string; quality: string; adjusted: boolean };
  /** Null when no time was given. Never guessed. */
  time: { part: string; quality: string } | null;
  birthCardId: string;
}
export type BirthError = 'invalid-date' | 'future-date' | 'too-old' | 'invalid-time';

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function validateBirth({ date, time }: BirthInput, now = new Date()): BirthError | null {
  const m = DATE.exec(date);
  if (!m) return 'invalid-date';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const parsed = new Date(Date.UTC(y, mo - 1, d));
  if (parsed.getUTCMonth() !== mo - 1 || parsed.getUTCDate() !== d) return 'invalid-date';
  // Local calendar date: a visitor in Bangkok may already be a day ahead of UTC
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (date > today) return 'future-date';
  if (now.getFullYear() - y > 120) return 'too-old';
  return time && !TIME.test(time) ? 'invalid-time' : null;
}

/** Sun signs by last day, tropical convention. */
const signs: [month: number, lastDay: number, name: string, element: Element, quality: string][] = [
  [1, 19, 'มังกร', 'earth', 'ความอดทนและเป้าหมายระยะยาว'], [2, 18, 'กุมภ์', 'air', 'ความคิดอิสระและมุมมองต่อส่วนรวม'], [3, 20, 'มีน', 'water', 'จินตนาการและความเห็นใจ'],
  [4, 19, 'เมษ', 'fire', 'ความกล้าเริ่มก่อน'], [5, 20, 'พฤษภ', 'earth', 'ความมั่นคงและความสุขจากสัมผัส'], [6, 20, 'เมถุน', 'air', 'ความอยากรู้และการสื่อสาร'],
  [7, 22, 'กรกฎ', 'water', 'การดูแลและความทรงจำ'], [8, 22, 'สิงห์', 'fire', 'ความอบอุ่นและการแสดงตัวตน'], [9, 22, 'กันย์', 'earth', 'ความละเอียดและการปรับให้ดีขึ้น'],
  [10, 22, 'ตุลย์', 'air', 'ความสมดุลและความสัมพันธ์'], [11, 21, 'พิจิก', 'water', 'ความลึกและการเปลี่ยนผ่าน'], [12, 21, 'ธนู', 'fire', 'การออกค้นหาความหมาย'],
];
const weekdays: [string, string][] = [
  ['อาทิตย์', 'ความเป็นผู้นำและความภูมิใจในตัวเอง'], ['จันทร์', 'ความอ่อนโยนและการปรับตัวตามคน'], ['อังคาร', 'ความขยันและความกล้าสู้'], ['พุธ', 'การเจรจาและไหวพริบ'],
  ['พฤหัสบดี', 'การเรียนรู้และหลักการ'], ['ศุกร์', 'ความรักในศิลปะและความสุข'], ['เสาร์', 'ความอดทนและการพึ่งตัวเอง'],
];

const partOfDay = (hour: number): { part: string; quality: string } =>
  hour < 6 ? { part: 'ก่อนรุ่งสาง', quality: 'การฟักตัวและเสียงข้างใน' }
    : hour < 12 ? { part: 'ช่วงเช้า', quality: 'การเริ่มต้นและความตื่นตัว' }
      : hour < 18 ? { part: 'ช่วงบ่าย', quality: 'การลงมือและการออกไปพบโลก' }
        : { part: 'ช่วงค่ำ', quality: 'การทบทวนและความผูกพัน' };

/** Symbolic context only. Assumes the input already passed validateBirth. */
export function birthContext({ date, time }: BirthInput, now = new Date()): BirthContext {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  const current = signs[m - 1]!;
  const [, , name, element, quality] = d <= current[1] ? current : signs[m % 12]!;

  // Thai tradition counts the day from about 06:00, which only matters when the time is known
  const hour = time ? Number(time.slice(0, 2)) : null;
  const adjusted = hour !== null && hour < 6;
  const day = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + (adjusted ? 6 : 0)) % 7;
  const wednesdayNight = day === 3 && hour !== null && (hour >= 18 || hour < 6);
  const weekday = wednesdayNight ? { name: 'พุธกลางคืน', quality: 'ความกล้าแหวกแนวและการพลิกแพลง', adjusted } : { name: weekdays[day]![0], quality: weekdays[day]![1], adjusted };

  let sum = [...date].reduce((s, c) => s + (Number(c) || 0), 0);
  while (sum > 22) sum = [...String(sum)].reduce((s, c) => s + Number(c), 0);
  return { age, sign: { name, element, quality }, weekday, time: hour === null ? null : partOfDay(hour), birthCardId: `major-${String(sum % 22).padStart(2, '0')}` };
}

export const elementNames: Record<Element, string> = { fire: 'ไฟ', water: 'น้ำ', air: 'ลม', earth: 'ดิน' };
export type ElementRelation = 'same' | 'support' | 'tension' | 'neutral';
export function relateElements(a: Element, b: Element): ElementRelation {
  if (a === b) return 'same';
  const key = [a, b].sort().join('-');
  if (key === 'air-fire' || key === 'earth-water') return 'support';
  return key === 'fire-water' || key === 'air-earth' ? 'tension' : 'neutral';
}
