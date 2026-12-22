/**
 * Penelope — Independent Digital Literary Magazine
 * Cloudflare Worker + KV Backend
 *
 * Keeps drafts, unpublished works, submissions, and volunteer applications
 * strictly PRIVATE behind X-Admin-Pin authentication.
 *
 * NON-DESTRUCTIVE MIGRATION:
 * Automatically reads your existing live data from `penelope_state_v1` if
 * `penelope_editorial_v1` has not been created yet, without modifying or
 * deleting `penelope_state_v1` (kept permanently as a safe backup).
 */

const STATE_KEY = "penelope_editorial_v1";
const LEGACY_STATE_KEY = "penelope_state_v1";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB safe limit for KV uploads

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "Pragma": "no-cache",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Pin",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS"
    }
  });
}

function getExpectedPin(env) {
  return (env.ADMIN_PIN && String(env.ADMIN_PIN).trim()) || "penelope2026";
}

function isAdmin(request, env) {
  const provided = (request.headers.get("X-Admin-Pin") || "").trim();
  return provided.length > 0 && provided === getExpectedPin(env);
}

function mapLegacyCategory(cat) {
  const c = String(cat || "").toLowerCase();
  if (c.includes("poet") || c.includes("spoken")) return "poetry";
  if (c.includes("non-fiction") || c.includes("nonfiction")) return "non-fiction";
  if (c.includes("fiction")) return "fiction";
  if (c.includes("research") || c.includes("paper") || c.includes("academic") || c.includes("essay")) return "research";
  return "non-fiction";
}

function migrateLegacyState(legacy) {
  if (!legacy || typeof legacy !== "object") return null;

  const articles = Array.isArray(legacy.works)
    ? legacy.works.map((w, idx) => {
        const rawCat = String(w.category || "").trim();
        const mapped = mapLegacyCategory(rawCat);
        const bodyText = Array.isArray(w.body)
          ? w.body.join("\n\n")
          : String(w.body || w.content || "");
        const keywords = [];
        if (rawCat && rawCat.toLowerCase() !== mapped) keywords.push(rawCat);
        if (w.tag) keywords.push(String(w.tag));
        return {
          id: w.id || "a-mig-" + (idx + 1),
          category: mapped,
          issueId: "iss-1",
          title: String(w.title || "Untitled").trim(),
          author: String(w.author || "Editorial Board").trim(),
          date: String(w.date || new Date().toISOString().slice(0, 10)),
          intro: String(w.excerpt || w.intro || w.description || "").trim(),
          abstract: mapped === "research" ? String(w.excerpt || w.abstract || "").trim() : "",
          keywords: keywords.join(", "),
          image: String(w.image || "").trim(),
          pdfUrl: String(w.pdfUrl || "").trim(),
          status: w.status === "draft" ? "draft" : "published",
          body: bodyText
        };
      })
    : [];

  const submissions = Array.isArray(legacy.submissions)
    ? legacy.submissions.map((s, idx) => ({
        id: s.id || "sub-mig-" + (idx + 1),
        author: String(s.author || s.name || "Unknown").trim(),
        email: String(s.email || "").trim(),
        category: String(s.category || "Fiction").trim(),
        title: String(s.title || "Untitled Submission").trim(),
        description: String(s.description || s.note || s.body || "").trim(),
        attachment: s.attachment || null,
        status: s.status || "pending",
        date: String(s.date || new Date().toISOString().slice(0, 10))
      }))
    : [];

  const volunteers = Array.isArray(legacy.volunteers)
    ? legacy.volunteers.map((v, idx) => ({
        id: v.id || "vol-mig-" + (idx + 1),
        name: String(v.name || "Applicant").trim(),
        email: String(v.email || "").trim(),
        role: String(v.role || v.interest || "Editorial Volunteer").trim(),
        portfolio: String(v.portfolio || v.link || "").trim(),
        note: String(v.note || v.message || v.why || "").trim(),
        date: String(v.date || new Date().toISOString().slice(0, 10))
      }))
    : [];

  const legacyComments = legacy.bookClub && Array.isArray(legacy.bookClub.comments)
    ? legacy.bookClub.comments.map((c, idx) => ({
        id: c.id || "bc-mig-" + (idx + 1),
        name: String(c.name || "Reader").trim(),
        prompt: String(c.tag || c.prompt || "Reader Reflection").trim(),
        text: String(c.text || "").trim(),
        date: String(c.date || new Date().toISOString().slice(0, 10))
      }))
    : [];

  const legacyCurrent = legacy.bookClub && legacy.bookClub.currentBook
    ? legacy.bookClub.currentBook
    : null;

  return {
    migratedFromLegacy: true,
    about: {
      philosophy: (legacy.site && legacy.site.manifesto) ||
        "Penelope takes its name from the quiet discipline of the loom: to write, unpick, revise, and honor sentences that refuse to be hurried.",
      vision: "To build an independent digital journal with the poise of a print anthology—bringing emerging poets, fiction writers, essayists, and scholars onto shared archival pages.",
      mission: "We publish recurring thematic issues, archive every past edition, champion original research, and nurture a generous reading community outside social-media algorithms.",
      email: (legacy.site && legacy.site.email) || "editorial@penelopejournal.org",
      team: [
        { name: "Shreya", role: "Editorial & Research", bio: "Leads editorial direction, research curation, and thematic issue planning." },
        { name: "Taru", role: "Publishing & Editing", bio: "Oversees manuscript review, copy standards, and issue production." },
        { name: "Mukku", role: "Digital & Writing", bio: "Builds the digital journal, manages live publishing, and contributes prose." },
        { name: "Gauri", role: "Curations & Outreach", bio: "Curates featured voices, book club circles, and community outreach." }
      ]
    },
    issues: [
      {
        id: "iss-1",
        number: "Issue 01",
        title: "Inaugural Edition",
        theme: "Contemporary Voices, Essays & Verse",
        date: "2026-12-20",
        cover: "https://images.pexels.com/photos/32290329/pexels-photo-32290329.jpeg?cs=srgb&dl=pexels-valentin_21-808934417-32290329.jpg&fm=jpg",
        pdfUrl: "",
        status: "published",
        editorNote: "Welcome to the first edition of Penelope. Every work previously published on our live site has been carried forward here, and you can edit this issue title, theme, cover, and note anytime in Editorial Admin.",
        contributors: [...new Set(articles.filter(a => a.status === "published").map(a => a.author))].slice(0, 10).join(", ")
      }
    ],
    articles,
    bookClub: {
      currentRead: {
        title: (legacyCurrent && legacyCurrent.title) || "The Shadow of the Wind",
        author: (legacyCurrent && legacyCurrent.author) || "Carlos Ruiz Zafón",
        month: (legacyCurrent && legacyCurrent.month) || "December 2026",
        cover: (legacyCurrent && legacyCurrent.cover) || "https://images.pexels.com/photos/32290329/pexels-photo-32290329.jpeg?cs=srgb&dl=pexels-valentin_21-808934417-32290329.jpg&fm=jpg",
        note: (legacyCurrent && legacyCurrent.note) || "Our winter reading circle journeys through post-war Barcelona's Cemetery of Forgotten Books."
      },
      previousReads: [
        { month: "November 2026", title: "Invisible Cities", author: "Italo Calvino" },
        { month: "October 2026", title: "The God of Small Things", author: "Arundhati Roy" }
      ],
      recommendations: [
        { title: "Dept. of Speculation", author: "Jenny Offill", note: "Sharp, fragmentary brilliance." },
        { title: "The Rings of Saturn", author: "W. G. Sebald", note: "Walking, memory, and archival magic." },
        { title: "Collected Poems", author: "Agha Shahid Ali", note: "Exquisite ghazals and longing." }
      ],
      prompts: [
        "Which line or image stayed with you long after closing the chapter?",
        "How does the setting shape the emotional rhythm of the book?",
        "Would you recommend this to a friend who rarely reads literary fiction?"
      ],
      contributions: legacyComments
    },
    submissions,
    volunteers,
    updatedAt: legacy.updatedAt || new Date().toISOString()
  };
}

async function readState(env) {
  if (!env.PENELOPE_KV) return null;
  const raw = await env.PENELOPE_KV.get(STATE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // fall through to legacy check if corrupt
    }
  }
  // Auto-migrate from existing live site KV key without modifying it
  const legacyRaw = await env.PENELOPE_KV.get(LEGACY_STATE_KEY);
  if (!legacyRaw) return null;
  try {
    const legacy = JSON.parse(legacyRaw);
    return migrateLegacyState(legacy);
  } catch {
    return null;
  }
}

async function writeState(env, state) {
  await env.PENELOPE_KV.put(STATE_KEY, JSON.stringify(state));
}

function publicView(state) {
  if (!state) return null;
  return {
    siteCopy: state.siteCopy || null,
    about: state.about || null,
    issues: Array.isArray(state.issues) ? state.issues.filter(i => i.status === "published") : [],
    articles: Array.isArray(state.articles) ? state.articles.filter(a => a.status === "published") : [],
    bookClub: state.bookClub || null,
    updatedAt: state.updatedAt || null
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS" && path.startsWith("/api/")) {
      return json({ ok: true });
    }

    // Public read: ONLY published issues & articles (no drafts, no private submissions)
    if (path === "/api/data" && request.method === "GET") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      const state = await readState(env);
      return json({ ok: true, data: publicView(state) });
    }

    // Admin auth verification
    if (path === "/api/auth" && request.method === "POST") {
      if (!isAdmin(request, env)) return json({ ok: false, error: "Incorrect Admin PIN." }, 401);
      return json({ ok: true });
    }

    // Admin read: EVERYTHING (published + drafts + private submissions + volunteers)
    if (path === "/api/admin/data" && request.method === "GET") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      if (!isAdmin(request, env)) return json({ ok: false, error: "Unauthorized." }, 401);
      const state = await readState(env);
      return json({ ok: true, data: state || null });
    }

    // Admin read-only raw backup of legacy penelope_state_v1 key
    if (path === "/api/admin/legacy-backup" && request.method === "GET") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      if (!isAdmin(request, env)) return json({ ok: false, error: "Unauthorized." }, 401);
      const legacyRaw = await env.PENELOPE_KV.get(LEGACY_STATE_KEY);
      if (!legacyRaw) return json({ ok: false, error: "No legacy backup found." }, 404);
      return new Response(legacyRaw, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="penelope-legacy-backup.json"',
          "Cache-Control": "no-store"
        }
      });
    }

    // Admin write: save full magazine state (never touches LEGACY_STATE_KEY)
    if (path === "/api/admin/save" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      if (!isAdmin(request, env)) return json({ ok: false, error: "Unauthorized." }, 401);
      try {
        const body = await request.json();
        if (!body || typeof body !== "object") return json({ ok: false, error: "Invalid payload." }, 400);
        const existing = (await readState(env)) || {};
        const next = {
          ...existing,
          ...body,
          updatedAt: new Date().toISOString()
        };
        await writeState(env, next);
        return json({ ok: true, updatedAt: next.updatedAt });
      } catch {
        return json({ ok: false, error: "Failed to save state." }, 400);
      }
    }

    // Serve uploaded files securely from KV
    if (path.startsWith("/api/file/") && request.method === "GET") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      const fileId = path.replace("/api/file/", "").replace(/[^a-zA-Z0-9_-]/g, "");
      if (!fileId) return new Response("Not found", { status: 404 });
      const raw = await env.PENELOPE_KV.get("file:" + fileId);
      if (!raw) return new Response("File not found", { status: 404 });
      try {
        const f = JSON.parse(raw);
        if (f.private && !isAdmin(request, env)) {
          return new Response("Forbidden", { status: 403 });
        }
        const bytes = Uint8Array.from(atob(f.base64), c => c.charCodeAt(0));
        return new Response(bytes, {
          headers: {
            "Content-Type": f.type || "application/octet-stream",
            "Content-Disposition": `inline; filename="${(f.name || "file").replace(/"/g, "")}"`,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": f.private ? "no-store" : "public, max-age=86400"
          }
        });
      } catch {
        return new Response("Corrupt file", { status: 500 });
      }
    }

    // Admin file upload (issue covers, PDFs)
    if (path === "/api/admin/upload" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      if (!isAdmin(request, env)) return json({ ok: false, error: "Unauthorized." }, 401);
      try {
        const { name, type, base64 } = await request.json();
        if (!base64 || typeof base64 !== "string") return json({ ok: false, error: "Missing file content." }, 400);
        if (base64.length * 0.75 > MAX_FILE_BYTES) {
          return json({ ok: false, error: "File exceeds 5 MB limit." }, 413);
        }
        const id = "f_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
        await env.PENELOPE_KV.put("file:" + id, JSON.stringify({
          id,
          name: String(name || "upload").slice(0, 120),
          type: String(type || "application/octet-stream"),
          base64,
          private: false,
          uploadedAt: new Date().toISOString()
        }));
        return json({ ok: true, id, url: "/api/file/" + id });
      } catch {
        return json({ ok: false, error: "Upload failed." }, 400);
      }
    }

    // Public submission (PRIVATE to editorial team — never appears publicly)
    if (path === "/api/public/submission" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      try {
        const p = await request.json();
        if (!p.author || !p.email || !p.title || !p.category) {
          return json({ ok: false, error: "Missing required fields." }, 400);
        }
        let attachmentMeta = null;
        if (p.attachmentBase64 && p.attachmentBase64.length * 0.75 <= MAX_FILE_BYTES) {
          const fid = "subf_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
          await env.PENELOPE_KV.put("file:" + fid, JSON.stringify({
            id: fid,
            name: String(p.attachmentName || "manuscript").slice(0, 120),
            type: String(p.attachmentType || "application/octet-stream"),
            base64: p.attachmentBase64,
            private: true,
            uploadedAt: new Date().toISOString()
          }));
          attachmentMeta = { id: fid, name: p.attachmentName || "manuscript", url: "/api/file/" + fid };
        }
        const current = (await readState(env)) || {};
        current.submissions = Array.isArray(current.submissions) ? current.submissions : [];
        current.submissions.unshift({
          id: "sub-" + Date.now(),
          author: String(p.author).trim(),
          email: String(p.email).trim(),
          category: String(p.category).trim(),
          title: String(p.title).trim(),
          description: String(p.description || "").trim(),
          attachment: attachmentMeta,
          status: "pending",
          date: new Date().toISOString().slice(0, 10)
        });
        await writeState(env, current);
        return json({ ok: true });
      } catch {
        return json({ ok: false, error: "Submission failed." }, 400);
      }
    }

    // Public volunteer application (PRIVATE to editorial team)
    if (path === "/api/public/volunteer" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      try {
        const p = await request.json();
        if (!p.name || !p.email || !p.role) {
          return json({ ok: false, error: "Missing required fields." }, 400);
        }
        const current = (await readState(env)) || {};
        current.volunteers = Array.isArray(current.volunteers) ? current.volunteers : [];
        current.volunteers.unshift({
          id: "vol-" + Date.now(),
          name: String(p.name).trim(),
          email: String(p.email).trim(),
          role: String(p.role).trim(),
          portfolio: String(p.portfolio || "").trim(),
          note: String(p.note || "").trim(),
          date: new Date().toISOString().slice(0, 10)
        });
        await writeState(env, current);
        return json({ ok: true });
      } catch {
        return json({ ok: false, error: "Application failed." }, 400);
      }
    }

    // Public Book Club reader contribution
    if (path === "/api/public/bookclub-contribution" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      try {
        const p = await request.json();
        if (!p.name || !p.text) return json({ ok: false, error: "Name and reflection required." }, 400);
        const current = (await readState(env)) || {};
        current.bookClub = current.bookClub || { contributions: [] };
        current.bookClub.contributions = Array.isArray(current.bookClub.contributions) ? current.bookClub.contributions : [];
        current.bookClub.contributions.unshift({
          id: "bc-" + Date.now(),
          name: String(p.name).trim(),
          prompt: String(p.prompt || "").trim(),
          text: String(p.text).trim(),
          date: new Date().toISOString().slice(0, 10)
        });
        await writeState(env, current);
        return json({ ok: true });
      } catch {
        return json({ ok: false, error: "Could not save contribution." }, 400);
      }
    }

    // Public Article Like (synced live to KV)
    if (path === "/api/public/article-like" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      try {
        const p = await request.json();
        const articleId = String(p.articleId || "").trim();
        const action = p.action === "unlike" ? "unlike" : "like";
        if (!articleId) return json({ ok: false, error: "Missing articleId." }, 400);
        const current = (await readState(env)) || {};
        current.articles = Array.isArray(current.articles) ? current.articles : [];
        const art = current.articles.find(a => a.id === articleId);
        if (!art) return json({ ok: false, error: "Article not found." }, 404);
        const prev = Number.isFinite(Number(art.likes)) ? Number(art.likes) : 0;
        art.likes = Math.max(0, prev + (action === "unlike" ? -1 : 1));
        await writeState(env, current);
        return json({ ok: true, likes: art.likes });
      } catch {
        return json({ ok: false, error: "Could not update like." }, 400);
      }
    }

    // Public Article Comment (synced live to KV)
    if (path === "/api/public/article-comment" && request.method === "POST") {
      if (!env.PENELOPE_KV) return json({ ok: false, error: "KV binding missing." }, 503);
      try {
        const p = await request.json();
        const articleId = String(p.articleId || "").trim();
        const name = String(p.name || "").trim().slice(0, 80);
        const text = String(p.text || "").trim().slice(0, 1500);
        if (!articleId || !name || !text) {
          return json({ ok: false, error: "Name and comment are required." }, 400);
        }
        const current = (await readState(env)) || {};
        current.articles = Array.isArray(current.articles) ? current.articles : [];
        const art = current.articles.find(a => a.id === articleId);
        if (!art) return json({ ok: false, error: "Article not found." }, 404);
        art.comments = Array.isArray(art.comments) ? art.comments : [];
        const comment = {
          id: "ac-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          name,
          text,
          date: new Date().toISOString().slice(0, 10)
        };
        art.comments.unshift(comment);
        await writeState(env, current);
        return json({ ok: true, comment, comments: art.comments });
      } catch {
        return json({ ok: false, error: "Could not post comment." }, 400);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
