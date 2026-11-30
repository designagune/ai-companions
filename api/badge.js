import { redis } from "../lib/redis.js";

const AGENTS = ["lumi", "rami"];

const STATES = {
  idle: { label: "Idle", color: "#22c55e" },
  thinking: { label: "Thinking", color: "#a855f7" },
  working: { label: "Working", color: "#3b82f6" },
  talking: { label: "Talking", color: "#06b6d4" },
  completed: { label: "Completed", color: "#22c55e" },
  sleeping: { label: "Sleeping", color: "#818cf8" },
  error: { label: "Error", color: "#ef4444" },
  offline: { label: "Offline", color: "#9ca3af" },
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }

  const agent = req.query.agent;

  if (!AGENTS.includes(agent)) {
    return res.status(400).json({ error: "Invalid agent" });
  }

  try {
    const data = await redis.get(`agent:${agent}:status`);
    const status = data?.status ?? "offline";

    const { label, color } = Object.hasOwn(STATES, status)
      ? STATES[status]
      : STATES.offline;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg"
           width="112" height="26" viewBox="0 0 112 26">
        <rect x="1" y="1" width="110" height="24"
              rx="12" fill="${color}" fill-opacity="0.10"
              stroke="${color}" stroke-opacity="0.35"/>
        <circle cx="15" cy="13" r="4" fill="${color}"/>
        <text x="62" y="13"
              dominant-baseline="central"
              text-anchor="middle"
              font-family="Verdana, Arial, sans-serif"
              font-size="11" font-weight="600"
              fill="${color}">${label}</text>
      </svg>
    `;

    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    return res.status(200).send(svg);
  } catch {
    return res.status(500).json({
      error: "Internal server error",
    });
  }
}
