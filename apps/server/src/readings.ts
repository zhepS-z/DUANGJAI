import { randomBytes } from 'node:crypto';
import { getMbti } from '@duangjai/core';
import type { Reading, ReadingInput } from '@duangjai/core';
import type { Database } from './db.ts';

export type Mode = 'pick' | 'auto' | 'love';
export interface StoredReading { id: string; mode: Mode; createdAt: string; shareToken: string | null; reading: Reading }
interface Row extends Record<string, unknown> { id: string; reading_mode: Mode; created_at: string; share_token: string | null; interpretation: Reading }

const PAGE = 20;
const columns = `id, reading_mode, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at, share_token, interpretation`;
const toStored = (r: Row): StoredReading => ({ id: r.id, mode: r.reading_mode, createdAt: r.created_at, shareToken: r.share_token, reading: r.interpretation });

/** What a stranger with the link may see: no names, birth details, MBTI or relationship profile. */
export function redact({ relationship: _r, birth: _b, mbti, ...reading }: Reading): Reading {
  const step = mbti && getMbti(mbti).facets.step;
  return {
    ...reading,
    cards: reading.cards.map(({ birthContext: _, mbtiPerspective: _m, ...card }) => card),
    strengths: reading.strengths.filter((s) => !mbti || !s.startsWith(`${mbti}: `)),
    guidance: reading.guidance.filter((s) => s !== step),
  };
}

export const readingStore = (db: Database) => ({
  save: (userId: string, mode: Mode, input: ReadingInput, reading: Reading): Promise<string> =>
    db.transaction(async (tx) => {
      const [row] = await tx.query<{ id: string }>('INSERT INTO tarot_readings (user_id, reading_mode, reading_topic, interpretation) VALUES ($1, $2, $3, $4) RETURNING id', [userId, mode, reading.topic, JSON.stringify(reading)]);
      const id = row!.id;
      for (const [i, c] of reading.cards.entries()) await tx.query('INSERT INTO reading_cards (reading_id, position, tarot_card_id, orientation, interpretation) VALUES ($1, $2, $3, $4, $5)', [id, i, c.cardId, c.orientation, c.interpretation]);
      if (input.relationship && reading.relationship) {
        const { kind, other } = input.relationship;
        const [rel] = await tx.query<{ id: string }>(
          `INSERT INTO relationships (user_id, relationship_type, other_name, other_mbti) VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, relationship_type, other_name) DO UPDATE SET other_mbti = excluded.other_mbti RETURNING id`, [userId, kind, other.name ?? '', other.mbti ?? null]);
        const part = (...ids: string[]) => JSON.stringify(reading.relationship!.sections.filter((s) => ids.includes(s.id)));
        await tx.query('INSERT INTO relationship_readings (reading_id, relationship_id, compatibility_analysis, communication_analysis, recommendations) VALUES ($1, $2, $3, $4, $5)',
          [id, rel!.id, part('overview', 'emotional', 'strengths', 'conflicts', 'needs'), part('communication'), part('growth')]);
      }
      return id;
    }),

  async list(userId: string, before?: string) {
    const rows = await db.query<Row>(
      `SELECT ${columns} FROM tarot_readings r WHERE user_id = $1 AND ($2::uuid IS NULL OR (r.created_at, r.id) < (SELECT b.created_at, b.id FROM tarot_readings b WHERE b.id = $2 AND b.user_id = $1))
       ORDER BY r.created_at DESC, r.id DESC LIMIT ${PAGE + 1}`, [userId, before ?? null]);
    const items = rows.slice(0, PAGE).map(toStored).map(({ reading, ...rest }) => ({
      ...rest, topic: reading.topic, summary: reading.summary, cards: reading.cards.map(({ cardId, orientation }) => ({ cardId, orientation })),
    }));
    return { items, next: rows.length > PAGE ? items.at(-1)!.id : null };
  },
  async get(userId: string, id: string) {
    const [row] = await db.query<Row>(`SELECT ${columns} FROM tarot_readings WHERE id = $1 AND user_id = $2`, [id, userId]);
    return row ? toStored(row) : null;
  },
  remove: async (userId: string, id: string) => (await db.query('DELETE FROM tarot_readings WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId])).length > 0,
  async share(userId: string, id: string) {
    const [row] = await db.query<{ share_token: string }>('UPDATE tarot_readings SET share_token = COALESCE(share_token, $3) WHERE id = $1 AND user_id = $2 RETURNING share_token', [id, userId, randomBytes(18).toString('base64url')]);
    return row?.share_token ?? null;
  },
  unshare: async (userId: string, id: string) => (await db.query('UPDATE tarot_readings SET share_token = NULL WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId])).length > 0,
  async shared(token: string) {
    const [row] = await db.query<Row>(`SELECT ${columns} FROM tarot_readings WHERE share_token = $1`, [token]);
    return row ? { createdAt: row.created_at, reading: redact(row.interpretation) } : null;
  },
});
