import { elementNames, relateElements } from '../birth/birth.ts';
import type { DrawnCard } from '../tarot/draw.ts';
import { getCardById, getCardMeaning } from '../tarot/repository.ts';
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
  origin: ['เรื่องนี้มีรากอยู่ที่{t} {m}', 'ก่อนจะมาถึงตรงนี้ {t}เคยเป็นเรื่องใหญ่ {m}', 'สิ่งที่ยังส่งผลจากอดีตคือ{t} {m}'],
  present: ['ตอนนี้{t}อยู่กลางโต๊ะ {m}', 'ช่วงนี้ชีวิตหมุนรอบ{t} {m}', 'สิ่งที่กำลังเกิดขึ้นพูดเรื่อง{t} {m}'],
  hidden: ['ใต้ผิวน้ำมีเรื่อง{t}ที่ยังไม่ได้พูดถึง {m}', 'สิ่งที่อาจมองข้ามไปคือ{t} {m}', 'มีแรงเงียบ ๆ จาก{t} {m}'],
  challenge: ['ด่านที่ต้องผ่านคือ{t} {m}', 'ส่วนที่ยากของเรื่องนี้อยู่ที่{t} {m}', 'ไพ่วาง{t}ไว้เป็นโจทย์ {m}'],
  guidance: ['ทิศที่เปิดอยู่ชี้ไปทาง{t} {m}', 'ถ้าเดินต่อด้วยความรู้ตัว {t}จะเป็นเข็มทิศที่ดี {m}', 'คำแนะนำของไพ่อยู่ที่{t} {m}'],
  personA: ['คุณอาจพา{t}เข้ามาในความสัมพันธ์นี้ {m}', 'ฝั่งของคุณมีเรื่อง{t}เด่นขึ้นมา {m}', 'มุมที่คุณมองอยู่เกี่ยวกับ{t} {m}'],
  personB: ['มุมที่เป็นไปได้ของอีกฝ่ายคือ{t} {m}', 'ถ้าลองนั่งเก้าอี้ของอีกฝ่าย อาจเห็นเรื่อง{t} {m}', 'ไพ่เสนอให้ลองมองอีกฝ่ายผ่าน{t} {m}'],
  bond: ['สิ่งที่ผูกสองคนไว้คือ{t} {m}', 'ตรงกลางระหว่างกันมี{t} {m}', 'สายใยของคู่นี้ทอด้วย{t} {m}'],
};
const pointsForward = (role: PositionRole) => role === 'guidance' || role === 'bond';
const labelOf = (p: PlacedCard) => (pointsForward(p.position.role) ? forwardLabel(p.theme) : themes[p.theme].label);
const directionFrame = 'ทั้งนี้ในระยะยาว ';

export function interpretCard(p: PlacedCard, topic: Topic): string {
  const frame = frames[p.position.role][(p.card.rank + p.card.symbolism[0]!.length) % 3]!;
  const text = frame.replace('{t}', labelOf(p)).replace('{m}', p.meaning);
  // Life direction shares the general meaning, so it also draws on growth
  return topic === 'direction' ? `${text} ${directionFrame}${p.card[p.drawn.orientation].personal_growth}` : text;
}

const suitStory: Record<Element, string> = {
  fire: 'ไพ่ธาตุไฟมีมากที่สุด เรื่องนี้จึงขับด้วยแรงอยากและการลงมือมากกว่าการรอ',
  water: 'ไพ่ธาตุน้ำมีมากที่สุด เรื่องนี้จึงเดินด้วยความรู้สึกและความสัมพันธ์เป็นหลัก',
  air: 'ไพ่ธาตุลมมีมากที่สุด เรื่องนี้จึงเกิดขึ้นในความคิดและคำพูดเป็นส่วนใหญ่',
  earth: 'ไพ่ธาตุดินมีมากที่สุด เรื่องนี้จึงต้องการสิ่งที่จับต้องได้ เวลา และความสม่ำเสมอ',
};
const nameOf = (p: PlacedCard) => `${p.card.name}${p.drawn.orientation === 'reversed' ? ' กลับหัว' : ''}`;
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
  if (majors === null) parts.push('คุณเปิดจากไพ่ชุดใหญ่ล้วน คำอ่านนี้จึงพูดถึงบทเรียนและจุดเปลี่ยน มากกว่าเรื่องเล็กน้อยรายวัน');
  else if (majors >= 3) parts.push(`มีไพ่ชุดใหญ่ถึง ${majors} ใบ ตามธรรมเนียมจะอ่านว่าเป็นช่วงที่บทเรียนใหญ่กว่าเรื่องประจำวัน`);
  else if (majors === 0) parts.push('ไพ่ทั้งห้าเป็นชุดเล็ก เรื่องนี้จึงอยู่ในชีวิตประจำวันและขยับได้ด้วยการกระทำเล็ก ๆ');
  if (dominant) parts.push(suitStory[dominant]);
  if (reversed >= 4) parts.push('ไพ่ส่วนใหญ่กลับหัว พลังจึงหันเข้าข้างในและอาจยังไม่พร้อมแสดงออก');
  else if (reversed === 0) parts.push('ไม่มีไพ่กลับหัวเลย เรื่องราวจึงเปิดเผยและไหลไปทางเดียวกัน');
  if (!parts.length) parts.push('ไพ่ชุดนี้ผสมหลายธาตุและหลายจังหวะ ไม่มีด้านไหนของชีวิตที่พูดเสียงดังอยู่ฝ่ายเดียว');
  return parts.join(' ');
}

const bridge = (from: PlacedCard, to: PlacedCard) => {
  const d = to.tone - from.tone;
  if (d >= 2) return 'น้ำหนักเบาลงชัดเจนเมื่อเทียบกับที่ผ่านมา';
  if (d <= -2) return 'น้ำหนักเพิ่มขึ้นจากเดิม จึงไม่แปลกถ้าช่วงนี้รู้สึกเหนื่อยกว่าที่เคย';
  if (to.tone < 0) return from.tone < 0 ? 'บรรยากาศยังหนักต่อเนื่อง การดูแลแรงของตัวเองจึงสำคัญ' : 'มีน้ำหนักเพิ่มเข้ามาเล็กน้อย ยังอยู่ในระยะที่ดูแลได้';
  return 'จังหวะค่อนข้างต่อเนื่องกัน';
};

const relationText = {
  same: 'ทั้งสองใบเป็นธาตุเดียวกัน จึงขยายกันและกัน', support: 'ธาตุของสองใบส่งเสริมกัน เข้าใจใบหนึ่งแล้วอีกใบจะง่ายขึ้น',
  tension: 'ธาตุของสองใบขัดกัน ความอึดอัดส่วนหนึ่งจึงมาจากความต้องการสองอย่างที่ไปด้วยกันยาก', neutral: 'สองใบนี้มาจากคนละด้านของชีวิต แต่แตะเรื่องเดียวกัน',
};

/** Reads the cards as one story: how the past led here, what sits underneath, and where it opens. */
export function narrate(placed: PlacedCard[], pattern: SpreadPattern, relationship: boolean): string[] {
  const [one, two, three, four, five] = placed as [PlacedCard, PlacedCard, PlacedCard, PlacedCard, PlacedCard];
  const out = [opening(pattern)];
  if (relationship) {
    const link = relateElements(one.card.element, two.card.element);
    out.push(`ฝั่งของคุณคือ ${nameOf(one)} ที่พูดเรื่อง${label(one)} ส่วนมุมที่เป็นไปได้ของอีกฝ่ายคือ ${nameOf(two)} ที่พูดเรื่อง${label(two)} ${relationText[link]}`);
    out.push(`${nameOf(three)} ตรงกลางบอกว่าสิ่งที่ยังเชื่อมกันอยู่คือ${label(three)} และ ${nameOf(four)} เตือนว่า${label(four)}เป็นจุดที่ต้องดูแล ถ้าใช้สิ่งแรกเป็นฐาน การคุยเรื่องหลังจะไม่น่ากลัวเท่าเดิม`);
  } else {
    out.push(`เรื่องเริ่มจาก ${nameOf(one)} ซึ่งพูดถึง${label(one)} แล้วพามาสู่ ${nameOf(two)} ในปัจจุบันที่เป็นเรื่องของ${label(two)} ${bridge(one, two)}`);
    out.push(`สิ่งที่ซ่อนอยู่คือ ${nameOf(three)} หรือ${label(three)} และมันเกี่ยวกับ ${nameOf(four)} ที่เป็นอุปสรรคโดยตรง ${relationText[relateElements(three.card.element, four.card.element)]} ถ้าเรื่อง${label(four)}ยังไม่ขยับ ลองย้อนกลับไปดูเรื่อง${label(three)}ก่อน`);
  }
  if (pattern.contrast) out.push(pattern.contrast);
  else if (pattern.repeated) out.push(`เรื่อง${themes[pattern.repeated.theme].label}ปรากฏซ้ำใน ${pattern.repeated.cards.map(nameOf).join(' และ ')} การซ้ำแบบนี้ชวนให้หยุดดูเรื่องนี้นานกว่าเรื่องอื่น`);
  const ending = pattern.shift >= 2 ? 'เมื่อเทียบกับจุดเริ่ม เรื่องมีแนวโน้มคลี่คลายขึ้น' : pattern.shift <= -2 ? 'ปลายทางขอความระมัดระวังมากกว่าจุดเริ่ม ซึ่งเป็นข้อมูลให้เตรียมตัว ไม่ใช่คำตัดสิน' : 'ปลายทางไม่ได้เปลี่ยนฉับพลัน แต่ขึ้นกับสิ่งเล็ก ๆ ที่เลือกทำต่อจากนี้';
  out.push(`${nameOf(five)} ปิดท้ายด้วยเรื่อง${label(five)} ${ending}`);
  return out;
}

export const summarise = (placed: PlacedCard[], relationship: boolean) => {
  const [a, b, c, d, e] = placed.map(label) as [string, string, string, string, string];
  return relationship
    ? `${a}ของคุณกับ${b}ที่อาจเป็นมุมของอีกฝ่าย มี${c}เป็นสะพาน และมี${e}เป็นทิศให้เดินต่อ`
    : `จาก${a}มาถึง${b} โดยมี${d}เป็นด่านสำคัญ และ${e}เป็นทิศที่เปิดอยู่`;
};
export { nameOf, elementNames };
