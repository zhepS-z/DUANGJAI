import { createHash, randomBytes } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Database } from './db.ts';

const COOKIE = 'dj_session';
const DAYS = 180;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Anonymous identity. A user row appears only once there is something to store. */
export function sessions(db: Database, secure: boolean) {
  const find = async (request: FastifyRequest): Promise<string | null> => {
    const token = request.cookies[COOKIE];
    if (!token) return null;
    const [row] = await db.query<{ user_id: string }>('SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()', [hash(token)]);
    return row?.user_id ?? null;
  };
  return {
    find,
    async ensure(request: FastifyRequest, reply: FastifyReply): Promise<string> {
      const existing = await find(request);
      if (existing) return existing;
      const token = randomBytes(32).toString('base64url');
      const userId = await db.transaction(async (tx) => {
        const [user] = await tx.query<{ id: string }>('INSERT INTO users DEFAULT VALUES RETURNING id');
        await tx.query(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`, [hash(token), user!.id, DAYS]);
        return user!.id;
      });
      reply.setCookie(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: DAYS * 86400 });
      return userId;
    },
    clear: (reply: FastifyReply) => reply.clearCookie(COOKIE, { path: '/' }),
  };
}
