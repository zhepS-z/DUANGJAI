import { deckIds, getAllCards, inDeck, mbtiTypes, scenarioIds, topics, validateBirth, type Topic } from '@duangjai/core';
import { z } from 'zod';

const cardIds = new Set(getAllCards().map((c) => c.id));
const birth = z.object({ date: z.string(), time: z.string().nullish() }).superRefine((value, ctx) => {
  const error = validateBirth(value);
  if (error) ctx.addIssue({ code: 'custom', message: error });
});
const name = z.string().trim().max(40);
const mbti = z.enum(mbtiTypes);
const card = z.object({ cardId: z.string().refine((id) => cardIds.has(id), 'unknown-card'), orientation: z.enum(['upright', 'reversed']) });
const person = z.object({ name: name.optional(), birth: birth.optional(), mbti: mbti.optional() });

export const profileBody = z.object({ displayName: name.nullable(), birthDate: z.string(), birthTime: z.string().nullable(), mbti: mbti.nullable() }).superRefine((p, ctx) => {
  const error = validateBirth({ date: p.birthDate, time: p.birthTime });
  if (error) ctx.addIssue({ code: 'custom', message: error });
});

const readingFields = z.object({
  topic: z.enum(topics.map((t) => t.id) as [Topic, ...Topic[]]),
  cards: z.array(card).length(5).refine((c) => new Set(c.map((x) => x.cardId)).size === c.length, 'duplicate-card'),
  deck: z.enum(deckIds).optional(),
  person: person.optional(),
  relationship: z.object({ kind: z.enum(['crush', 'interest', 'partner', 'ex']), other: person }).optional(),
});
type Fields = z.infer<typeof readingFields>;
const fromDeck = (r: Fields) => r.cards.every((c) => inDeck(r.deck ?? 'full', c.cardId));
export const readingBody = readingFields.refine(fromDeck, 'card-not-in-deck');
export const saveBody = readingFields.extend({ mode: z.enum(['pick', 'auto', 'love']) }).refine(fromDeck, 'card-not-in-deck').refine((r) => (r.mode === 'love') === !!r.relationship, 'mode-mismatch');
export const whatIfBody = z.object({ scenario: z.enum(scenarioIds), a: person, b: person, card });
export const relationshipBody = z.object({ kind: z.enum(['crush', 'interest', 'partner', 'ex']), a: person, b: person });
export const idParam = z.object({ id: z.uuid() });
export const tokenParam = z.object({ token: z.string().regex(/^[\w-]{20,40}$/) });
export const pageQuery = z.object({ before: z.uuid().optional() });
