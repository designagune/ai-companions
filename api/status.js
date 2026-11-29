import { redis } from '../lib/redis.js';
import { timingSafeEqual } from 'node:crypto';

const AGENTS = ['lumi', 'rami'];

const STATES = [
  'idle',
  'working',
  'thinking',
  'talking',
  'completed',
  'sleeping',
  'offline',
  'error'
];

function isAuthorized(req) {
  const secret = process.env.AGENT_STATUS_SECRET;
  const auth = req.headers.authorization ?? '';

  if (!secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(auth);

  return expected.length === received.length &&
    timingSafeEqual(expected, received);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const agent = req.query.agent;

  if (!AGENTS.includes(agent)) {
    return res.status(400).json({ error: 'Invalid agent' });
  }

  const key = `agent:${agent}:status`;

  try {
    if (req.method === 'POST') {
      if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { status } = req.body ?? {};

      if (!STATES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      const data = {
        agent,
        status,
        updatedAt: new Date().toISOString()
      };

      await redis.set(key, data, { ex: 90 });

      return res.status(200).json(data);
    }

    if (req.method === 'GET') {
      const data = await redis.get(key);

      return res.status(200).json(data ?? {
        agent,
        status: 'offline',
        updatedAt: null
      });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end();

  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}
