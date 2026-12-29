import { compareMbti, type AxisId } from '../mbti/compare.ts';
import { cardName, getCardById } from '../tarot/repository.ts';
import type { DrawnCard } from '../tarot/draw.ts';
import { themes } from '../reading/themes.ts';
import type { Person } from '../reading/types.ts';
import { personName } from './analysis.ts';

export const scenarioIds = ['open', 'distant', 'start', 'friends', 'apart', 'again'] as const;
export type ScenarioId = (typeof scenarioIds)[number];

interface Scenario {
  title: string;
  description: string;
  positives: string[];
  challenges: string[];
  advice: string[];
  /** The preference that shapes this scenario most, with outcomes for similar and different pairs. */
  axis: AxisId;
  similar: { positive: string; challenge: string };
  different: { positive: string; challenge: string };
}

const scenarios: Record<ScenarioId, Scenario> = {
  open: { title: 'ถ้าเราคุยกันตรงกว่านี้', description: 'ลองนึกภาพเย็นวันหนึ่งที่{a}กับ{b}วางโทรศัพท์ แล้วพูดเรื่องที่ค้างไว้โดยไม่มีใครรีบแก้ตัว',
    positives: ['เรื่องที่เคยเดากันไปเองถูกแทนด้วยคำตอบจริง', 'ความไว้ใจค่อย ๆ กลับมา เพราะรู้ว่าพูดแล้วไม่โดนทำให้เล็กลง'], challenges: ['ช่วงแรกอาจอึดอัดกว่าการเงียบ', 'ความจริงบางข้ออาจต้องใช้เวลารับ ไม่ใช่ทุกเรื่องจะจบในคืนเดียว'],
    advice: ['เริ่มด้วยสิ่งที่เห็นและรู้สึก แทนคำว่าเธอชอบทำแบบนี้ตลอด', 'ตกลงคำที่แปลว่าขอพัก แล้วกลับมาคุยต่อเสมอ'], axis: 'TF',
    similar: { positive: 'ทั้งคู่ใช้เกณฑ์คล้ายกันในการตัดสินใจ จึงเข้าใจเหตุผลของกันได้เร็ว', challenge: 'มุมที่ไม่มีใครถนัดอาจไม่ถูกพูดถึง ลองถามหาอีกด้านโดยตั้งใจ' }, different: { positive: 'คนหนึ่งช่วยให้ประเด็นชัด อีกคนช่วยให้บทสนทนาอ่อนโยน', challenge: 'คำตรงของฝ่ายหนึ่งอาจถึงใจอีกฝ่ายแรงกว่าที่ตั้งใจ' } },
  distant: { title: 'ถ้าฝ่ายหนึ่งเริ่มห่างออกไป', description: 'ข้อความเริ่มสั้นลง นัดเริ่มเลื่อน และไม่มีใครแน่ใจว่าควรถามหรือรอ เส้นทางนี้สำรวจว่าทั้งสองคนจะรับมืออย่างไร',
    positives: ['ระยะห่างทำให้เห็นว่าแต่ละคนต้องการพื้นที่แบบไหน', 'ถ้าคุยได้ทัน อาจได้ข้อตกลงใหม่ที่พอดีกว่าเดิม'], challenges: ['อีกฝ่ายอาจเติมเหตุผลเองจนเจ็บเกินจริง', 'การไล่ตามกับการถอยหนีอาจกลายเป็นวงจร'],
    advice: ['ถามด้วยความห่วงใยหนึ่งครั้งแล้วให้เวลาตอบ', 'ถ้าความห่างทำให้เสียความเป็นตัวเอง การดูแลตัวเองมาก่อนได้'], axis: 'EI',
    similar: { positive: 'จังหวะการเติมพลังคล้ายกัน จึงพอเดาได้ว่าการเงียบแบบไหนคือพัก', challenge: 'อาจรอให้อีกคนเริ่ม หรือเร่งพร้อมกันทั้งคู่' }, different: { positive: 'เป็นโอกาสให้เรียนรู้ว่าการเงียบของคนหนึ่งไม่ใช่การปฏิเสธอีกคน', challenge: 'คนที่คิดออกตอนได้คุยอาจกดดันคนที่ต้องคิดเงียบ ๆ โดยไม่รู้ตัว' } },
  start: { title: 'ถ้าเราเริ่มคบกัน', description: 'ความเป็นไปได้กลายเป็นความสัมพันธ์จริง มีทั้งวันที่ตื่นเต้นและวันที่ต้องตกลงกันว่าใครล้างจาน',
    positives: ['ได้รู้จักกันในวันธรรมดา ซึ่งบอกอะไรได้มากกว่าวันพิเศษ', 'มีพื้นที่ให้ลองเป็นทีมเดียวกัน'], challenges: ['ภาพที่ฝันไว้อาจไม่ตรงกับชีวิตจริงทุกข้อ', 'เวลาและความคาดหวังต้องตกลงใหม่'],
    advice: ['คุยเรื่องความคาดหวังตั้งแต่ต้น ทั้งเวลา พื้นที่ส่วนตัว และเรื่องที่รับไม่ได้', 'รักษาเพื่อนและชีวิตของตัวเองไว้ด้วย'], axis: 'JP',
    similar: { positive: 'จังหวะการใช้ชีวิตใกล้กัน จึงวางกิจวัตรร่วมได้ง่าย', challenge: 'อาจแข็งไปทางเดียวกัน หรือปล่อยไหลจนไม่มีใครตัดสินใจ' }, different: { positive: 'คนหนึ่งทำให้แผนเป็นจริง อีกคนทำให้มันยังสนุก', challenge: 'คำว่าเดี๋ยวค่อยดู มีความหมายไม่เท่ากันสำหรับสองคนนี้' } },
  friends: { title: 'ถ้าเรายังเป็นเพื่อนกัน', description: 'ความผูกพันยังอยู่ แต่ไม่ได้เดินไปทางคนรัก {a}กับ{b}ต้องหาว่าความใกล้แบบไหนที่ไม่ทำให้ใครเจ็บ',
    positives: ['รักษาคนที่สำคัญไว้โดยไม่ต้องแบกบทบาทที่ไม่พร้อม', 'มิตรภาพที่ชัดเจนอยู่ได้นาน'], challenges: ['ถ้ามีคนหนึ่งหวังมากกว่า ความใกล้อาจทำให้เจ็บช้า ๆ', 'วันที่อีกฝ่ายมีคนใหม่จะทดสอบข้อตกลงนี้'],
    advice: ['พูดให้ชัดว่าเพื่อนของเราหมายถึงอะไร', 'ขอระยะพักได้ถ้ายังทำใจไม่ได้'], axis: 'SN',
    similar: { positive: 'คุยกันรู้เรื่องโดยไม่ต้องอธิบายมาก มิตรภาพจึงมีฐาน', challenge: 'ความเข้ากันได้นี้เองที่อาจทำให้เส้นพร่า' }, different: { positive: 'ต่างฝ่ายต่างเปิดโลกที่อีกคนไม่ค่อยเห็น', challenge: 'คนหนึ่งดูที่การกระทำ อีกคนอ่านความหมาย สัญญาณเดียวกันจึงแปลได้สองแบบ' } },
  apart: { title: 'ถ้าเราเลือกคนละเส้นทาง', description: 'ต่างคนต่างเดินไปหาชีวิตที่เหมาะกับตัวเอง ไม่จำเป็นต้องมีใครผิด',
    positives: ['มีพื้นที่ให้รู้จักตัวเองนอกความสัมพันธ์นี้', 'พลังที่ใช้ประคองกลับมาเป็นของตัวเอง'], challenges: ['ความคิดถึงมาเป็นระลอก และไม่ได้แปลว่าตัดสินใจผิด', 'กิจวัตรและวงเพื่อนต้องจัดใหม่'],
    advice: ['ตกลงเรื่องการติดต่อหลังจากนี้ให้ชัด', 'บอกคนใกล้ตัวว่าช่วงนี้ต้องการเพื่อน'], axis: 'TF',
    similar: { positive: 'มีโอกาสเข้าใจเหตุผลของการแยกได้ใกล้เคียงกัน', challenge: 'อาจรับมือความเสียใจด้วยวิธีเดียวกันจนลืมอีกด้านหนึ่ง' }, different: { positive: 'คนหนึ่งเห็นเหตุผล อีกคนเห็นความรู้สึก รวมกันแล้วได้การจบที่ครบ', challenge: 'จังหวะการทำใจไม่เท่ากัน อย่าใช้ความเร็วของใครวัดว่าใครรักมากกว่า' } },
  again: { title: 'ถ้าเราให้โอกาสกันอีกครั้ง', description: 'ประตูเปิดอีกครั้ง คำถามสำคัญไม่ใช่ว่ายังรักไหม แต่คืออะไรที่ต่างจากครั้งก่อน',
    positives: ['รู้จุดเปราะของกันแล้ว จึงเริ่มจากความจริงได้', 'ถ้าต่างคนต่างโตขึ้น ความสัมพันธ์จะเป็นเรื่องใหม่ ไม่ใช่ภาคต่อ'], challenges: ['ปัญหาเดิมจะกลับมาถ้าวิธีรับมือยังเหมือนเดิม', 'ความเหงาอาจปลอมตัวเป็นความรัก'],
    advice: ['เขียนสิ่งที่ต้องต่างไปคนละสามข้อ แล้วเอามาเทียบกัน', 'ถ้าเคยมีการทำร้ายหรือควบคุมกัน ให้ความปลอดภัยมาก่อนการให้โอกาส'], axis: 'JP',
    similar: { positive: 'กลับเข้าจังหวะเดิมได้เร็ว', challenge: 'กลับเข้าวงจรเดิมได้เร็วเช่นกัน' }, different: { positive: 'ถ้าตกลงกติกาใหม่ได้ ความต่างจะช่วยถ่วงดุลกัน', challenge: 'ฝ่ายหนึ่งอยากได้คำสัญญา อีกฝ่ายอยากค่อย ๆ ดู ต้องหาจุดกลาง' } },
};

export const listScenarios = () => scenarioIds.map((id) => ({ id, title: scenarios[id].title }));

export interface WhatIfResult {
  id: ScenarioId; title: string; description: string; positives: string[]; challenges: string[]; communication: string[];
  reflection: { cardId: string; orientation: DrawnCard['orientation']; text: string; question: string };
}

/** A hypothetical path. The card adds a point of reflection and does not decide the outcome. */
export function exploreScenario(id: ScenarioId, a: Person, b: Person, drawn: DrawnCard): WhatIfResult {
  const s = scenarios[id];
  const [nameA, nameB] = [personName(a, 'คุณ'), personName(b, 'อีกฝ่าย')];
  const axis = a.mbti && b.mbti ? compareMbti(a.mbti, b.mbti, nameA, nameB).find((x) => x.axis === s.axis)! : null;
  const variant = axis && (axis.same ? s.similar : s.different);
  const card = getCardById(drawn.cardId);
  const theme = themes[card.associated_themes[0]!];
  return {
    id, title: s.title, description: s.description.replace('{a}', nameA).replace('{b}', nameB),
    positives: [...s.positives, ...(variant ? [variant.positive] : [])],
    challenges: [...s.challenges, ...(variant ? [variant.challenge] : [])],
    communication: [...s.advice, ...(axis ? [axis.communication] : [])],
    reflection: { cardId: card.id, orientation: drawn.orientation, text: `${cardName(card)}${drawn.orientation === 'reversed' ? ' กลับหัว' : ''} ชวนมองเส้นทางนี้ผ่าน${theme.label} ${card[drawn.orientation].love}`, question: theme.question },
  };
}
