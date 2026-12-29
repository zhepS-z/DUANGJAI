import { birthContext, elementNames, relateElements, validateBirth, type BirthContext } from '../birth/birth.ts';
import { mbtiPerspective } from '../mbti/lens.ts';
import { getMbti } from '../mbti/profiles.ts';
import { analyseRelationship } from '../relationship/analysis.ts';
import { inDeck } from '../tarot/decks.ts';
import { hasDuplicates } from '../tarot/draw.ts';
import { cardName, getCardById } from '../tarot/repository.ts';
import { fiveCardSpread, relationshipSpread } from '../tarot/spreads.ts';
import { analyseSpread, interpretCard, nameOf, narrate, placeCards, summarise, type PlacedCard } from './tarot.ts';
import { themes } from './themes.ts';
import type { CardReading, Person, Reading, ReadingInput } from './types.ts';

export const ENGINE = 'duangjai-rules-1';

/** At most two cards get a birth note: the ones where the symbolism has something to say. */
function birthNotes(placed: PlacedCard[], birth: BirthContext): Map<number, string> {
  const notes = new Map<number, string>();
  const { name, element, quality } = birth.sign;
  for (const wanted of ['tension', 'same', 'support'] as const) {
    placed.forEach((p, i) => {
      if (notes.size >= 2 || notes.has(i) || p.position.role === 'personB' || relateElements(p.card.element, element) !== wanted) return;
      if ([...notes.values()].some((n) => n.startsWith(wanted))) return;
      const mine = elementNames[p.card.element];
      notes.set(i, wanted + '|' + {
        tension: `ในเชิงสัญลักษณ์ ธาตุ${mine}ของไพ่ขัดกับธาตุ${elementNames[element]}ของราศี${name} เรื่อง${themes[p.theme].label}จึงอาจต้องใช้แรงมากกว่าเรื่องอื่น`,
        same: `ไพ่กับราศี${name}เป็นธาตุ${mine}เหมือนกัน ตามโหราศาสตร์จะโยงกับ${quality} ซึ่งหยิบมาใช้กับเรื่อง${themes[p.theme].label}ได้`,
        support: `ธาตุ${mine}ของไพ่ส่งเสริมธาตุ${elementNames[element]}ของราศี${name} ในเชิงสัญลักษณ์${quality}ช่วยเรื่อง${themes[p.theme].label}ได้`,
      }[wanted]);
    });
  }
  for (const [i, n] of notes) notes.set(i, n.slice(n.indexOf('|') + 1));
  return notes;
}

const usableBirth = (person?: Person) => (person?.birth && !validateBirth(person.birth) ? birthContext(person.birth) : null);

function describeBirth(b: BirthContext): NonNullable<Reading['birth']> {
  const card = getCardById(b.birthCardId);
  return {
    headline: `ราศี${b.sign.name} ธาตุ${elementNames[b.sign.element]} เกิดวัน${b.weekday.name}`,
    detail: `ตามธรรมเนียม ราศี${b.sign.name}โยงกับ${b.sign.quality} และคนเกิดวัน${b.weekday.name}โยงกับ${b.weekday.quality} ไพ่ประจำวันเกิดคือ ${cardName(card)} ที่พูดถึง${card.associated_themes.map((t) => themes[t].label).join('และ')}`,
    timeNote: b.time ? `เวลาเกิด${b.time.part}เป็นสัญลักษณ์ของ${b.time.quality}${b.weekday.adjusted ? ' และเพราะเกิดก่อน 06.00 น. จึงนับวันตามธรรมเนียมไทยเป็นวันก่อนหน้า' : ''}` : null,
    birthCardId: b.birthCardId,
  };
}

const unique = (items: string[]) => [...new Set(items)];

/** Joins the independent modules into one reading. Missing MBTI or birth data simply leaves those parts out. */
export function composeReading({ topic, cards, deck = 'full', person, relationship }: ReadingInput): Reading {
  if (cards.length !== 5) throw new Error('A reading needs exactly five cards');
  if (hasDuplicates(cards)) throw new Error('A spread cannot contain the same card twice');
  const spread = relationship ? relationshipSpread : fiveCardSpread;
  const placed = placeCards(cards, spread, relationship ? 'love' : topic);
  if (!cards.every((x) => inDeck(deck, x.cardId))) throw new Error('A card is not in the chosen deck');
  // Counting Major Arcana says nothing when the deck holds nothing else
  const pattern = { ...analyseSpread(placed), ...(deck === 'majors' && { majors: null }) };
  const birth = usableBirth(person);
  const notes = birth ? birthNotes(placed, birth) : new Map<number, string>();
  const mbti = person?.mbti;

  const readings = placed.map((p, i): CardReading => {
    const speaksOfPerson = p.position.role !== 'personB' && p.position.role !== 'bond';
    return {
      cardId: p.card.id, orientation: p.drawn.orientation, theme: p.theme,
      position: { id: p.position.id, label: p.position.label, hint: p.position.hint },
      symbolism: p.card.symbolism.join(' และ'), traditionalMeaning: p.meaning, interpretation: interpretCard(p, topic),
      ...(mbti && speaksOfPerson && { mbtiPerspective: mbtiPerspective(mbti, p.theme, p.position.role, i) }),
      ...(notes.has(i) && { birthContext: notes.get(i)! }),
    };
  });

  const light = placed.filter((p) => p.tone > 0);
  const heavy = placed.filter((p) => p.tone < 0);
  const [, second, third, fourth, fifth] = placed as [PlacedCard, PlacedCard, PlacedCard, PlacedCard, PlacedCard];
  // A different facet from the one shown on the card, so the lists add something
  const facet = topic === 'growth' || topic === 'direction' ? 'general' : 'personal_growth';
  const insight = (p: PlacedCard) => `${nameOf(p)}: ${p.card[p.drawn.orientation][facet]}`;
  const tip = (p: PlacedCard) => themes[p.theme][p.drawn.orientation === 'upright' ? 'advice' : 'caution'];

  return {
    engine: ENGINE, spread: spread.id, topic, ...(deck !== 'full' && { deck }),
    summary: summarise(placed, !!relationship),
    cards: readings,
    narrative: narrate(placed, pattern, !!relationship),
    strengths: [...light.map(insight), ...(mbti ? [`${mbti}: ${getMbti(mbti).strengths.join(' ')}`] : [])],
    challenges: heavy.length ? heavy.map(insight) : ['ไม่มีไพ่ที่หนักเด่นชัด ข้อควรระวังคือความสบายที่ทำให้มองข้ามเรื่องเล็ก'],
    reflectionQuestions: unique([third, fourth, fifth].map((p) => themes[p.theme].question)),
    guidance: unique([...[second, fourth, fifth].map(tip), ...(mbti ? [getMbti(mbti).facets.step] : [])]),
    ...(mbti && { mbti }),
    ...(birth && { birth: describeBirth(birth) }),
    ...(relationship && { relationship: analyseRelationship(person ?? {}, relationship.other, relationship.kind, placed) }),
  };
}
