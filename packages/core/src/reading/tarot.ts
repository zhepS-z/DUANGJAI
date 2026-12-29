import { elementNames, relateElements } from '../birth/birth.ts';
import type { DrawnCard } from '../tarot/draw.ts';
import { cardName, getCardById, getCardMeaning } from '../tarot/repository.ts';
import type { PositionRole, Spread, SpreadPosition } from '../tarot/spreads.ts';
import type { Element, TarotCard, ThemeId, Topic } from '../tarot/types.ts';
import { contrasts, forwardLabel, themes } from './themes.ts';

export interface PlacedCard { card: TarotCard; drawn: DrawnCard; position: SpreadPosition; theme: ThemeId; tone: number; meaning: string }

/** Joins drawn cards to positions. Prefers a theme no earlier card has used, so five cards do not repeat one idea. */
export function placeCards(drawn: DrawnCard[], spread: Spread, topic: Topic): PlacedCard[] {
  const used = new Set<ThemeId>();
  return drawn.map((d, i) => {
    const card = getCardById(d.cardId);
    const theme = card.associated_themes.find((t) => !used.has(t)) ?? card.associated_themes[0]!;
    used.add(theme);
    return { card, drawn: d, position: spread.positions[i]!, theme, tone: card.tone[d.orientation], meaning: getCardMeaning(card.id, d.orientation, topic) };
  });
}

const frames: Record<PositionRole, [string, string, string]> = {
  origin: ['เรื่องนี้มีที่มาจาก{t} {m}', 'ก่อนจะมาถึงตรงนี้ {t}เคยเป็นเรื่องใหญ่ {m}', 'เรื่องจากอดีตที่ยังส่งผลอยู่คือ{t} {m}'],
  present: ['ตอนนี้เรื่องที่อยู่ตรงหน้าคือ{t} {m}', 'ช่วงนี้หลายอย่างวนอยู่กับ{t} {m}', 'สิ่งที่กำลังเกิดขึ้นเกี่ยวกับ{t} {m}'],
  hidden: ['ลึก ๆ แล้วมีเรื่อง{t}ที่ยังไม่ได้พูดถึง {m}', 'สิ่งที่อาจมองข้ามไปคือ{t} {m}', 'เบื้องหลังเรื่องนี้มี{t}ซ่อนอยู่ {m}'],
  challenge: ['ด่านที่ต้องผ่านคือ{t} {m}', 'ส่วนที่ยากของเรื่องนี้อยู่ที่{t} {m}', 'โจทย์ของช่วงนี้คือ{t} {m}'],
  guidance: ['ทางที่เปิดอยู่พาไปหา{t} {m}', 'ถ้าจะเดินต่อ ลองใช้{t}เป็นเข็มทิศ {m}', 'ไพ่แนะนำให้ใส่ใจเรื่อง{t} {m}'],
  personA: ['คุณอาจพา{t}เข้ามาในความสัมพันธ์นี้ {m}', 'ฝั่งของคุณมีเรื่อง{t}เด่นขึ้นมา {m}', 'มุมที่คุณมองอยู่คือเรื่อง{t} {m}'],
  personB: ['มุมที่เป็นไปได้ของอีกฝ่ายคือ{t} {m}', 'ถ้าลองมองจากฝั่งของอีกฝ่าย อาจเห็นเรื่อง{t} {m}', 'ไพ่ชวนให้ลองมองอีกฝ่ายผ่านเรื่อง{t} {m}'],
  bond: ['สิ่งที่ผูกสองคนไว้คือ{t} {m}', 'ตรงกลางระหว่างกันมี{t} {m}', 'สายใยของคู่นี้คือ{t} {m}'],
};
const pointsForward = (role: PositionRole) => role === 'guidance' || role === 'bond';
const labelOf = (p: PlacedCard) => (pointsForward(p.position.role) ? forwardLabel(p.theme) : themes[p.theme].label);
const directionFrame = 'ถ้ามองไกลกว่านั้น ';

export function interpretCard(p: PlacedCard, topic: Topic): string {
  const frame = frames[p.position.role][(p.card.rank + p.card.symbolism[0]!.length) % 3]!;
  const text = frame.replace('{t}', labelOf(p)).replace('{m}', p.meaning);
  // Life direction shares the general meaning, so it also draws on growth
  return topic === 'direction' ? `${text} ${directionFrame}${p.card[p.drawn.orientation].personal_growth}` : text;
}

const suitStory: Record<Element, string> = {
  fire: 'ไพ่ธาตุไฟมีมากที่สุด เรื่องนี้เลยเดินหน้าด้วยความอยากและการลงมือทำมากกว่ารอ',
  water: 'ไพ่ธาตุน้ำมีมากที่สุด เรื่องนี้เลยมีความรู้สึกและความสัมพันธ์เป็นตัวนำ',
  air: 'ไพ่ธาตุลมมีมากที่สุด เรื่องนี้เลยอยู่ในความคิดและคำพูดเป็นส่วนใหญ่',
  earth: 'ไพ่ธาตุดินมีมากที่สุด เรื่องนี้เลยต้องอาศัยสิ่งที่จับต้องได้ เวลา และความสม่ำเสมอ',
};
const nameOf = (p: PlacedCard) => `${cardName(p.card)}${p.drawn.orientation === 'reversed' ? ' กลับหัว' : ''}`;
const label = labelOf;

export interface SpreadPattern { dominant: Element | null; majors: number | null; reversed: number; repeated: { theme: ThemeId; cards: PlacedCard[] } | null; contrast: string | null; shift: number }

export function analyseSpread(placed: PlacedCard[]): SpreadPattern {
  const count = new Map<Element, number>();
  for (const p of placed) count.set(p.card.element, (count.get(p.card.element) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1])[0]!;
  const byTheme = new Map<ThemeId, PlacedCard[]>();
  for (const p of placed) for (const t of p.card.associated_themes) byTheme.set(t, [...(byTheme.get(t) ?? []), p]);
  const repeated = [...byTheme].filter(([, c]) => c.length > 1).sort((a, b) => b[1].length - a[1].length)[0];
  return {
    dominant: top[1] >= 3 ? top[0] : null,
    majors: placed.filter((p) => p.card.arcana === 'major').length,
    reversed: placed.filter((p) => p.drawn.orientation === 'reversed').length,
    repeated: repeated ? { theme: repeated[0], cards: repeated[1] } : null,
    contrast: contrasts.find(([a, b]) => byTheme.has(a) && byTheme.has(b))?.[2] ?? null,
    shift: placed[4]!.tone - placed[0]!.tone,
  };
}

function opening({ majors, reversed, dominant }: SpreadPattern): string {
  const parts: string[] = [];
  if (majors === null) parts.push('คุณเปิดจากไพ่ชุดใหญ่ล้วน คำอ่านนี้เลยพูดถึงบทเรียนและจุดเปลี่ยน มากกว่าเรื่องเล็ก ๆ ในแต่ละวัน');
  else if (majors >= 3) parts.push(`มีไพ่ชุดใหญ่ถึง ${majors} ใบ ตามธรรมเนียมจะอ่านว่า ช่วงนี้มีบทเรียนที่ใหญ่กว่าเรื่องประจำวัน`);
  else if (majors === 0) parts.push('ไพ่ทั้งห้าเป็นชุดเล็ก เรื่องนี้เลยอยู่ในชีวิตประจำวัน และขยับได้ด้วยการลงมือทำทีละนิด');
  if (dominant) parts.push(suitStory[dominant]);
  if (reversed >= 4) parts.push('ไพ่ส่วนใหญ่กลับหัว หลายอย่างเลยยังอยู่ข้างใน และอาจยังไม่พร้อมแสดงออกมา');
  else if (reversed === 0) parts.push('ไม่มีไพ่กลับหัวเลย เรื่องราวเลยค่อนข้างเปิดเผยและไปในทางเดียวกัน');
  if (!parts.length) parts.push('ไพ่ชุดนี้มีหลายธาตุและหลายจังหวะปนกัน ไม่มีด้านไหนของชีวิตเด่นอยู่ด้านเดียว');
  return parts.join(' ');
}

const bridge = (from: PlacedCard, to: PlacedCard) => {
  const d = to.tone - from.tone;
  if (d >= 2) return 'เทียบกับที่ผ่านมาแล้ว เรื่องเบาลงชัดเจน';
  if (d <= -2) return 'เรื่องหนักขึ้นกว่าเดิม ถ้าช่วงนี้รู้สึกเหนื่อยกว่าที่เคยก็ไม่แปลก';
  if (to.tone < 0) return from.tone < 0 ? 'บรรยากาศยังหนักต่อเนื่อง อย่าลืมถนอมแรงของตัวเอง' : 'เรื่องหนักขึ้นเล็กน้อย แต่ยังดูแลได้';
  return 'จังหวะของสองช่วงนี้ค่อนข้างต่อเนื่องกัน';
};

const relationText = {
  same: 'ทั้งสองใบเป็นธาตุเดียวกัน เลยยิ่งเสริมให้เด่นขึ้น', support: 'ธาตุของสองใบส่งเสริมกัน พอเข้าใจใบหนึ่ง อีกใบก็ง่ายขึ้น',
  tension: 'ธาตุของสองใบขัดกัน ที่อึดอัดส่วนหนึ่งอาจเพราะต้องการสองอย่างที่ไปด้วยกันยาก', neutral: 'สองใบนี้มาจากคนละด้านของชีวิต แต่เกี่ยวโยงกันในเรื่องนี้',
};

/** Reads the cards as one story: how the past led here, what sits underneath, and where it opens. */
export function narrate(placed: PlacedCard[], pattern: SpreadPattern, relationship: boolean): string[] {
  const [one, two, three, four, five] = placed as [PlacedCard, PlacedCard, PlacedCard, PlacedCard, PlacedCard];
  const out = [opening(pattern)];
  if (relationship) {
    const link = relateElements(one.card.element, two.card.element);
    out.push(`ฝั่งของคุณคือ ${nameOf(one)} ที่พูดเรื่อง${label(one)} ส่วนมุมที่เป็นไปได้ของอีกฝ่ายคือ ${nameOf(two)} ที่พูดเรื่อง${label(two)} ${relationText[link]}`);
    out.push(`${nameOf(three)} ตรงกลางบอกว่าสิ่งที่ยังเชื่อมกันอยู่คือ${label(three)} ส่วน ${nameOf(four)} เตือนว่า${label(four)}เป็นจุดที่ต้องดูแล ถ้าเริ่มจากสิ่งที่เชื่อมกันอยู่ก่อน ก็จะคุยเรื่องยากได้ง่ายขึ้น`);
  } else {
    out.push(`เรื่องเริ่มจาก ${nameOf(one)} ที่พูดถึง${label(one)} พอมาถึงตอนนี้ก็เป็น ${nameOf(two)} ที่พูดถึง${label(two)} ${bridge(one, two)}`);
    out.push(`ลึกลงไปมี ${nameOf(three)} ที่พูดถึง${label(three)} ส่วนด่านที่ต้องผ่านคือ ${nameOf(four)} ที่พูดถึง${label(four)} ${relationText[relateElements(three.card.element, four.card.element)]} ถ้าเรื่อง${label(four)}ยังไม่ขยับ ลองย้อนกลับไปดูเรื่อง${label(three)}ก่อน`);
  }
  if (pattern.contrast) out.push(pattern.contrast);
  else if (pattern.repeated) out.push(`เรื่อง${themes[pattern.repeated.theme].label}โผล่มาซ้ำใน ${pattern.repeated.cards.map(nameOf).join(' และ ')} พอเจอซ้ำแบบนี้ ก็น่าหยุดคิดเรื่องนี้ให้นานกว่าเรื่องอื่น`);
  const ending = pattern.shift >= 2 ? 'เทียบกับตอนเริ่มแล้ว เรื่องมีแนวโน้มคลี่คลายขึ้น' : pattern.shift <= -2 ? 'ปลายทางต้องระวังมากกว่าตอนเริ่ม แต่ไพ่บอกไว้ให้เตรียมตัว ไม่ใช่คำตัดสิน' : 'ปลายทางไม่ได้เปลี่ยนแบบฉับพลัน แต่อยู่ที่เรื่องเล็ก ๆ ที่คุณเลือกทำต่อจากนี้';
  out.push(`${nameOf(five)} ปิดท้ายด้วยเรื่อง${label(five)} ${ending}`);
  return out;
}

export const summarise = (placed: PlacedCard[], relationship: boolean) => {
  const [a, b, c, d, e] = placed.map(label) as [string, string, string, string, string];
  return relationship
    ? `${a}ของคุณกับ${b}ที่อาจเป็นมุมของอีกฝ่าย โดยมี${c}เป็นสะพาน และทางที่เดินต่อได้คือ${e}`
    : `จาก${a}มาถึง${b} ด่านสำคัญคือ${d} และทางที่เปิดอยู่คือ${e}`;
};
export { nameOf, elementNames };
