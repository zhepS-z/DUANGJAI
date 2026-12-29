import { artworkFor } from './artwork.ts';
import { cups } from './data/cups.ts';
import { majors } from './data/majors.ts';
import { pentacles } from './data/pentacles.ts';
import { swords } from './data/swords.ts';
import { wands } from './data/wands.ts';
import type { CardArtwork, MeaningKey, Orientation, Suit, TarotCard, Topic } from './types.ts';

const cards: readonly TarotCard[] = [...majors, ...wands, ...cups, ...swords, ...pentacles].map((c) => ({ ...c, artwork: artworkFor(c.id) }));
const byId = new Map(cards.map((c) => [c.id, c]));
const bySlug = new Map(cards.map((c) => [c.slug, c]));

export const topicMeaning: Record<Topic, MeaningKey> = {
  general: 'general', love: 'love', career: 'career', finance: 'finance', growth: 'personal_growth', direction: 'general',
};

export const getAllCards = () => cards;
export const findCard = (id: string) => byId.get(id);
export function getCardById(id: string): TarotCard {
  const card = byId.get(id);
  if (!card) throw new Error(`Unknown tarot card: ${id}`);
  return card;
}
/** English first, because that is what is printed on the card, then the Thai meaning, which never breaks across lines at "5 ถ้วย". */
export const cardName = (card: Pick<TarotCard, 'name' | 'name_th'>) => `${card.name} (${card.name_th.replace(' ', '\u00a0')})`;
export const getCardBySlug = (slug: string) => bySlug.get(slug);
export const getCardsBySuit = (suit: Suit) => cards.filter((c) => c.suit === suit);
export const getMajorArcana = () => cards.filter((c) => c.arcana === 'major');
export const getMinorArcana = () => cards.filter((c) => c.arcana === 'minor');
export const getCardMeaning = (id: string, orientation: Orientation, topic: Topic) => getCardById(id)[orientation][topicMeaning[topic]];
export const getCardArtwork = (id: string): CardArtwork => getCardById(id).artwork;
