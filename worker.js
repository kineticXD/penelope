/**
 * Penelope: Voices and Verses — Cloudflare Worker + KV Backend
 * Zero dependencies. Free tier friendly (100k reads/day, 1k writes/day).
 */

const STATE_KEY = "penelope_state_v1";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Pin",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
    }
  });
}

async function readState(env) {
  if (!env.PENELOPE_KV) return null;
  const raw = await env.PENELOPE_KV.get(STATE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeState(env, state) {
  await env.PENELOPE_KV.put(STATE_KEY, JSON.stringify(state));
}

function getExpectedPin(env) {
  return (env.ADMIN_PIN && String(env.ADMIN_PIN).trim()) || "penelope2026";
}

function isAuthorized(request, env) {
  const provided = (request.headers.get("X-Admin-Pin") || "").trim();
  return provided.length > 0 && provided === getExpectedPin(env);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS" && path.startsWith("/api/")) {
      return json({ ok: true });
    }

    // 1. Public read: fetch live magazine state
    if (path === "/api/data" && request.method === "GET") {
      if (!env.PENELOPE_KV) {
        return json({ ok: false, error: "KV binding PENELOPE_KV not configured yet." }, 503);
      }
      const data = await readState(env);
      return json({ ok: true, data: data || null });
    }

    // 2. Verify Admin PIN
    if (path === "/api/auth" && request.method === "POST") {
      if (!isAuthorized(request, env)) {
        return json({ ok: false, error: "Incorrect Admin PIN." }, 401);
      }
      return json({ ok: true });
    }

    // 3. Admin write: overwrite live magazine state for everyone worldwide
    if (path === "/api/data" && request.method === "POST") {
      if (!env.PENELOPE_KV) {
        return json({ ok: false, error: "KV binding PENELOPE_KV not configured yet." }, 503);
      }
      if (!isAuthorized(request, env)) {
        return json({ ok: false, error: "Unauthorized. Invalid Admin PIN." }, 401);
      }
      try {
        const body = await request.json();
        if (!body || typeof body !== "object") {
          return json({ ok: false, error: "Invalid payload." }, 400);
        }
        // Preserve existing public inbox arrays if omitted
        const existing = (await readState(env)) || {};
        const merged = {
          ...existing,
          ...body,
          updatedAt: new Date().toISOString()
        };
        await writeState(env, merged);
        return json({ ok: true, updatedAt: merged.updatedAt });
      } catch (err) {
        return json({ ok: false, error: "Could not save data." }, 400);
      }
    }

    // 4. Public community endpoints (no PIN needed)
    if (path.startsWith("/api/public/") && request.method === "POST") {
      if (!env.PENELOPE_KV) {
        return json({ ok: false, error: "KV binding PENELOPE_KV not configured yet." }, 503);
      }
      try {
        const payload = await request.json();
        const current = (await readState(env)) || {};

        if (path === "/api/public/submit") {
          current.submissions = Array.isArray(current.submissions) ? current.submissions : [];
          current.submissions.unshift({
            ...payload,
            id: payload.id || "sub-" + Date.now(),
            date: new Date().toISOString().slice(0, 10)
          });
        } else if (path === "/api/public/volunteer") {
          current.volunteers = Array.isArray(current.volunteers) ? current.volunteers : [];
          current.volunteers.unshift({
            ...payload,
            id: payload.id || "vol-" + Date.now(),
            date: new Date().toISOString().slice(0, 10)
          });
        } else if (path === "/api/public/bookclub-join") {
          current.bookClubMembers = Array.isArray(current.bookClubMembers) ? current.bookClubMembers : [];
          current.bookClubMembers.unshift({
            name: String(payload.name || "").trim(),
            email: String(payload.email || "").trim(),
            date: new Date().toISOString().slice(0, 10)
          });
        } else if (path === "/api/public/bookclub-comment") {
          current.bookClub = current.bookClub || { comments: [], poll: [] };
          current.bookClub.comments = Array.isArray(current.bookClub.comments) ? current.bookClub.comments : [];
          current.bookClub.comments.unshift({
            id: "c-" + Date.now(),
            name: String(payload.name || "Reader").trim(),
            tag: String(payload.tag || "").trim(),
            text: String(payload.text || "").trim(),
            date: new Date().toISOString().slice(0, 10)
          });
        } else if (path === "/api/public/bookclub-vote") {
          current.bookClub = current.bookClub || { comments: [], poll: [] };
          if (Array.isArray(current.bookClub.poll)) {
            if (payload.prevId) {
              const prev = current.bookClub.poll.find(p => p.id === payload.prevId);
              if (prev && prev.votes > 0) prev.votes--;
            }
            const next = current.bookClub.poll.find(p => p.id === payload.voteId);
            if (next) next.votes++;
          }
        } else {
          return json({ ok: false, error: "Unknown endpoint." }, 404);
        }

        await writeState(env, current);
        return json({ ok: true });
      } catch (err) {
        return json({ ok: false, error: "Could not process request." }, 400);
      }
    }

    // 5. Serve static website assets (index.html, etc.)
    return env.ASSETS.fetch(request);
  }
};
