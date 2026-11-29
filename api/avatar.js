import { redis } from '../lib/redis.js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const LUMI_ASSETS = {
  idle: 'lumi_idle_animated_v4.svg',
  talking: 'lumi_talking_animated.svg',
  thinking: 'lumi_thinking_animated_v2.svg',
  working: 'lumi_working_animated_v2.svg',
  completed: 'lumi_completed_animated.svg',
  sleeping: 'lumi_offline_optimized.svg',
  offline: 'lumi_offline_optimized.svg',
  error: 'lumi_error_animated_v3.svg'
};

export default async function handler(req, res) {
  const agent = req.query.agent;

  if (agent !== 'lumi') {
    return res.status(400).json({ error: 'Invalid agent' });
  }

  try {
    const data = await redis.get(`agent:${agent}:status`);
    const status = data?.status ?? 'offline';

    const filename =
      LUMI_ASSETS[status] ?? LUMI_ASSETS.offline;

    const svg = await readFile(
      path.join(process.cwd(), 'public', 'lumi', filename),
      'utf8'
    );

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('X-Agent-Status', status);

    return res.status(200).send(svg);

  } catch (err) {
    console.error('[AVATAR ERROR]', err.message);
    return res.status(500).end();
  }
}
