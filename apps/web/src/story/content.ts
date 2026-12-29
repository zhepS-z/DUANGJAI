import { getCardById, getMbti, topics, type CardReading, type MbtiType, type Reading } from '@duangjai/core';

export interface StoryCard { front: string; name: string; nameTh: string; reversed: boolean; position: string }
export type StoryTemplate = 'spread' | 'focus';

/**
 * Everything a story image may show. It is built from cards, topic and type alone, so a name, a birth date,
 * notes about MBTI inside a reading or an id has no way into the picture.
 */
export type StoryContent =
  | { kind: 'tarot'; title: string; cards: StoryCard[]; focus: number; lines: Record<StoryTemplate, string>; invite: string }
  | { kind: 'relationship'; title: string; cards: StoryCard[]; focus: number; lines: Record<StoryTemplate, string>; invite: string }
  | { kind: 'mbti'; type: MbtiType; title: string; card: StoryCard; summary: string; phrases: Record<StoryTemplate, string>; invite: string };

export const templateNames: Record<StoryContent['kind'], Record<StoryTemplate, string>> = {
  tarot: { spread: 'ไพ่ทั้งห้า', focus: 'ไพ่เด่น' },
  relationship: { spread: 'สองฝั่ง', focus: 'สายใย' },
  mbti: { spread: 'ตัวตน', focus: 'ไพ่ประจำตัว' },
};

const toCard = (id: string, reversed = false, position = ''): StoryCard => {
  const { artwork, name, name_th } = getCardById(id);
  return { front: artwork.front, name, nameTh: name_th, reversed, position };
};
const fromReading = (c: CardReading) => toCard(c.cardId, c.orientation === 'reversed', c.position.label);

export function readingStory(reading: Reading): StoryContent {
  const cards = reading.cards.map(fromReading);
  const line = (i: number) => reading.cards[i]!.traditionalMeaning;
  if (reading.spread === 'relationship') {
    // The third card is what joins the two people, the fifth is the way forward
    return { kind: 'relationship', title: 'เรื่องของเราสองคน', cards, focus: 2, lines: { spread: line(4), focus: line(2) }, invite: 'ลองเปิดไพ่ของคุณ' };
  }
  const topic = topics.find((t) => t.id === reading.topic)!.label;
  return { kind: 'tarot', title: `ไพ่เรื่อง${topic}`, cards, focus: 4, lines: { spread: line(4), focus: line(4) }, invite: 'แล้วไพ่ของคุณจะบอกอะไร' };
}

export function mbtiStory(type: MbtiType): StoryContent {
  const p = getMbti(type);
  return { kind: 'mbti', type, title: p.name, card: toCard(p.card.id), summary: p.tendencies, phrases: { spread: `จุดเด่นคือ${p.facets.gifts[0]}`, focus: p.card.why }, invite: 'ค้นพบคำตอบของตัวเอง' };
}
