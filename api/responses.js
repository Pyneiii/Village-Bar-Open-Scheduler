const { Redis } = require("@upstash/redis");

// Every response lives in one Redis hash: field = person's name, value = their day map.
// Distinct key from the other poll so the two events never share data.
const HASH_KEY = "vbo-2026:responses";

function getRedis() {
  // Vercel's Upstash/KV integration injects one of these two naming schemes.
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

async function readAll(redis) {
  const raw = await redis.hgetall(HASH_KEY);
  const out = {};
  if (raw) {
    for (const [name, val] of Object.entries(raw)) {
      out[name] = typeof val === "string" ? JSON.parse(val) : val;
    }
  }
  return out;
}

// If ADMIN_KEY is set, remove/reset require a matching x-admin-key header.
// If it is not set, those actions are open (fine for a low-stakes friends' poll).
function adminOk(req) {
  const required = process.env.ADMIN_KEY;
  if (!required) return true;
  return req.headers["x-admin-key"] === required;
}

module.exports = async function handler(req, res) {
  const redis = getRedis();
  if (!redis) {
    return res.status(500).json({
      error: "Storage isn't configured yet. Add an Upstash (KV) database to this project in Vercel."
    });
  }

  try {
    if (req.method === "GET") {
      return res.status(200).json({ responses: await readAll(redis) });
    }

    if (req.method === "POST") {
      const { action, name, days } = req.body || {};

      if (action === "save") {
        const clean = (name || "").trim();
        if (!clean) return res.status(400).json({ error: "Name required" });
        if (!days || typeof days !== "object" || Object.keys(days).length === 0) {
          return res.status(400).json({ error: "No days selected" });
        }
        // Case-insensitive: if this name already exists, update that entry instead of duplicating.
        const existing = await readAll(redis);
        const match = Object.keys(existing).find(k => k.toLowerCase() === clean.toLowerCase());
        const key = match || clean;
        await redis.hset(HASH_KEY, { [key]: days });
        return res.status(200).json({ responses: await readAll(redis) });
      }

      if (action === "remove") {
        if (!adminOk(req)) return res.status(403).json({ error: "Not authorized" });
        if (!name) return res.status(400).json({ error: "Name required" });
        await redis.hdel(HASH_KEY, name);
        return res.status(200).json({ responses: await readAll(redis) });
      }

      if (action === "reset") {
        if (!adminOk(req)) return res.status(403).json({ error: "Not authorized" });
        await redis.del(HASH_KEY);
        return res.status(200).json({ responses: {} });
      }

      return res.status(400).json({ error: "Unknown action" });
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("responses error:", err && err.message);
    res.status(500).json({ error: (err && err.message) || "Server error" });
  }
};
