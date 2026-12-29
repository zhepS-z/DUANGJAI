import { birthContext, elementNames, relateElements, validateBirth } from '../birth/birth.ts';
import { compareMbti, comparisonHeadline } from '../mbti/compare.ts';
import { getMbti } from '../mbti/profiles.ts';
import { cardName, getCardById } from '../tarot/repository.ts';
import { forwardLabel, themes } from '../reading/themes.ts';
import type { PlacedCard } from '../reading/tarot.ts';
import type { Person, RelationshipKind } from '../reading/types.ts';

export interface PersonProfile { name: string; mbti: string | null; mbtiName: string | null; tendencies: string | null; sign: string | null; birthCard: { id: string; name: string; themes: string } | null }
export interface AnalysisSection { id: 'overview' | 'emotional' | 'communication' | 'strengths' | 'conflicts' | 'needs' | 'growth'; title: string; points: string[] }
export interface RelationshipAnalysis { kind: RelationshipKind; people: [PersonProfile, PersonProfile]; sections: AnalysisSection[]; note: string | null }

export const personName = (p: Person, fallback: string) => p.name?.trim() || fallback;

function profile(p: Person, fallback: string): PersonProfile {
  const birth = p.birth && !validateBirth(p.birth) ? birthContext(p.birth) : null;
  const mbti = p.mbti ? getMbti(p.mbti) : null;
  const card = birth && getCardById(birth.birthCardId);
  return {
    name: personName(p, fallback), mbti: mbti?.type ?? null, mbtiName: mbti?.name ?? null, tendencies: mbti?.tendencies ?? null,
    sign: birth && `ราศี${birth.sign.name} ธาตุ${elementNames[birth.sign.element]}`,
    birthCard: card && { id: card.id, name: cardName(card), themes: card.associated_themes.map((t) => themes[t].label).join('และ') },
  };
}

const context: Record<RelationshipKind, { overview: string; growth: string }> = {
  crush: { overview: 'ความรู้สึกช่วงนี้อาจมีภาพที่คุณเติมเองปนอยู่ การได้รู้จักกันจริงจะบอกได้มากกว่าไพ่', growth: 'หาโอกาสคุยเรื่องธรรมดากันให้บ่อยขึ้นก่อนสารภาพเรื่องใหญ่' },
  interest: { overview: 'ช่วงกำลังคุยกันเป็นเวลาที่ความสม่ำเสมอบอกได้มากกว่าคำพูด', growth: 'ถามกันตรง ๆ ว่าแต่ละคนกำลังมองหาอะไร' },
  partner: { overview: 'ความสัมพันธ์ที่มีอยู่แล้วต้องการการดูแลในวันธรรมดามากกว่าเหตุการณ์พิเศษ', growth: 'นัดคุยเรื่องของเราสองคนเดือนละครั้ง โดยเริ่มจากสิ่งที่ขอบคุณ' },
  ex: { overview: 'ความคิดถึงกับความเหมาะสมเป็นคนละเรื่องกัน ไพ่ช่วยให้แยกสองอย่างนี้ออก แต่ไม่ได้บอกว่าควรกลับไป', growth: 'เขียนว่าอะไรเปลี่ยนไปแล้วจริง ๆ นับจากวันที่แยกกัน' },
};

/** Structured view of two people. Describes tendencies, never a score or a verdict. */
export function analyseRelationship(a: Person, b: Person, kind: RelationshipKind, placed?: PlacedCard[]): RelationshipAnalysis {
  const people: [PersonProfile, PersonProfile] = [profile(a, 'คุณ'), profile(b, 'อีกฝ่าย')];
  const axes = a.mbti && b.mbti ? compareMbti(a.mbti, b.mbti, people[0].name, people[1].name) : null;
  const [ei, sn, tf, jp] = axes ?? [];
  const card = (i: number, text: (name: string, theme: string) => string) => (placed?.[i] ? [text(cardName(placed[i]!.card), i === 2 ? forwardLabel(placed[i]!.theme) : themes[placed[i]!.theme].label)] : []);

  const signs = [a, b].map((p) => (p.birth && !validateBirth(p.birth) ? birthContext(p.birth).sign : null));
  const elementNote = signs[0] && signs[1]
    ? [{ same: 'ธาตุเดียวกัน ตามโหราศาสตร์จะอ่านว่าเข้าใจจังหวะกันง่าย', support: 'ธาตุที่ส่งเสริมกัน ตามโหราศาสตร์จะอ่านว่าเติมพลังให้กัน', tension: 'ธาตุที่ต่างขั้ว ตามโหราศาสตร์จะอ่านว่าดึงดูดและขัดใจกันได้พอ ๆ กัน', neutral: 'คนละธาตุที่ไม่ได้ขัดกัน ตามโหราศาสตร์จะอ่านว่าต้องค่อย ๆ เรียนรู้กัน' }[relateElements(signs[0].element, signs[1].element)]]
      .map((t) => `ราศี${signs[0]!.name}กับราศี${signs[1]!.name}เป็น${t}`)
    : [];

  const sections: AnalysisSection[] = [
    { id: 'overview', title: 'ภาพรวมของสองคน', points: [...(a.mbti && b.mbti ? [comparisonHeadline(a.mbti, b.mbti)] : []), ...(axes ?? []).map((x) => x.summary), ...elementNote, context[kind].overview] },
    { id: 'emotional', title: 'ความเชื่อมโยงทางใจ', points: [...card(2, (n, t) => `${n} ในตำแหน่งสิ่งที่เชื่อมกันพูดถึง${t} ลองคุยกันว่าเรื่องนี้หมายถึงอะไรสำหรับแต่ละคน`), ...(tf ? [tf.emotional] : ['ลองเล่าให้กันฟังว่าการกระทำแบบไหนทำให้รู้สึกว่ามีคนรัก'])] },
    { id: 'communication', title: 'การสื่อสาร', points: axes ? [ei!.communication, sn!.communication, tf!.communication] : ['เริ่มบทสนทนายากด้วยสิ่งที่สังเกตเห็น ตามด้วยความรู้สึก แล้วจบด้วยคำขอหนึ่งข้อ'] },
    { id: 'strengths', title: 'จุดแข็งของความสัมพันธ์', points: axes ? axes.map((x) => x.strength) : ['ความอยากเข้าใจอีกฝ่ายจนมานั่งคิดเรื่องนี้ เป็นจุดเริ่มที่ดีอยู่แล้ว'] },
    { id: 'conflicts', title: 'จุดที่อาจขัดกัน', points: [...card(3, (n, t) => `${n} ชี้ไปที่${t} ซึ่งอาจเป็นหัวข้อที่เถียงซ้ำได้ง่าย`), ...(axes ? [tf!.conflict, jp!.conflict, ei!.conflict] : ['ความคาดหวังที่ไม่ได้พูดออกมามักเป็นต้นเหตุมากกว่าเรื่องที่เถียงกันอยู่'])] },
    { id: 'needs', title: 'ความต้องการทางใจที่ต่างกัน', points: axes ? [ei!.emotional, sn!.emotional, jp!.emotional] : ['บางคนต้องการคำพูด บางคนต้องการเวลา ถามกันตรง ๆ ได้ผลกว่าการเดา'] },
    { id: 'growth', title: 'ทางที่จะโตไปด้วยกัน', points: [...(axes ?? []).map((x) => x.growth), context[kind].growth] },
  ];
  const missing = [!a.mbti && people[0].name, !b.mbti && people[1].name].filter(Boolean);
  return { kind, people, sections, note: missing.length ? `ยังไม่มี MBTI ของ${missing.join('และ')} จึงไม่ได้เทียบบุคลิก` : null };
}
