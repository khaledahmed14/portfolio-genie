/**
 * Stage 3 integration tests: portfolio lifecycle, colors, publish/unpublish,
 * the public /p/<slug> page and its security headers, and the AI path.
 *
 * Run:  npm test   (uses TEST_MONGODB_URI, or an in-memory MongoDB)
 */
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const PUBLIC_BASE = "https://portfolios.example.test";
let server, base, memoryServer, mongoose, Portfolio, User, disconnectDB;

const call = async (method, url, { body, cookie } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined || method === "GET" ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON (public page) */
  }
  return { status: res.status, json, text, headers: res.headers, cookie: res.headers.get("set-cookie")?.split(";")[0] };
};

const signUp = async (email) =>
  (await call("POST", "/api/v1/auth/register", {
    body: { name: "Test User", email, password: "Passw0rd!", rePassword: "Passw0rd!" },
  })).cookie;

const INTAKE = {
  profileUrl: "https://github.com/ada",
  name: "Ada Lovelace",
  title: "Software Engineer",
  bio: "I build analytical engines.",
  skills: ["JavaScript", "Math"],
  email: "ada@example.com",
  linkedin: "https://linkedin.com/in/ada",
  twitter: "@ada",
  website: "ada.dev",
};
const REPOS = [
  { name: "engine", language: "JavaScript", stars: 42, url: "https://github.com/ada/engine", description: "Computes things" },
  { name: "notes", language: "Markdown", stars: 3, url: "https://github.com/ada/notes", description: "" },
];

const create = (cookie, overrides = {}) =>
  call("POST", "/api/v1/portfolio", {
    cookie,
    body: { intake: INTAKE, repositories: REPOS, config: { primaryColor: "#FF0000", secondaryColor: "#00AA55" }, ...overrides },
  });

let alice, bob;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: "p".repeat(64),
    MONGODB_URI: uri.replace(/\/?(\?|$)/, "/pg_portfolio_test$1"),
    BCRYPT_ROUNDS: "4",
    PUBLIC_BASE_URL: PUBLIC_BASE,
    ENV_FILE: path.join(__dirname, "..", "does-not-exist.env"),
  });
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  const app = require("../main");
  ({ disconnectDB } = require("../config/db"));
  await require("../config/db").connectDB();
  mongoose = require("mongoose");
  Portfolio = require("../model/portfolioModel");
  User = require("../model/userModel");

  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  server?.close();
  await mongoose?.connection.dropDatabase();
  await disconnectDB?.();
  await memoryServer?.stop();
});

beforeEach(async () => {
  await Portfolio.deleteMany({});
  await User.deleteMany({});
  alice = await signUp("alice@example.com");
  bob = await signUp("bob@example.com");
});

describe("access control", () => {
  it("requires login for every private route", async () => {
    const id = "64b000000000000000000000";
    for (const [m, u] of [
      ["POST", "/api/v1/portfolio"],
      ["GET", "/api/v1/portfolio"],
      ["GET", `/api/v1/portfolio/${id}`],
      ["PUT", `/api/v1/portfolio/${id}`],
      ["POST", `/api/v1/portfolio/${id}/generate`],
      ["POST", `/api/v1/portfolio/${id}/publish`],
      ["POST", `/api/v1/portfolio/${id}/unpublish`],
      ["DELETE", `/api/v1/portfolio/${id}`],
    ]) {
      assert.equal((await call(m, u, { body: {} })).status, 401, `${m} ${u}`);
    }
  });

  it("the old fake /generate and /deploy endpoints are gone", async () => {
    assert.equal((await call("POST", "/api/v1/portfolio/deploy", { cookie: alice, body: {} })).status, 404);
  });

  it("users can never see or touch each other's portfolios (404, not 403)", async () => {
    const id = (await create(alice)).json.data.portfolio.id;
    assert.equal((await call("GET", "/api/v1/portfolio", { cookie: bob })).json.data.portfolios.length, 0);
    for (const [m, suffix, body] of [
      ["GET", "", undefined],
      ["PUT", "", { title: "hijack" }],
      ["POST", "/generate", {}],
      ["POST", "/publish", {}],
      ["POST", "/unpublish", {}],
      ["DELETE", "", undefined],
    ]) {
      const r = await call(m, `/api/v1/portfolio/${id}${suffix}`, { cookie: bob, body });
      assert.equal(r.status, 404, `${m}${suffix}`);
    }
    assert.equal((await call("GET", `/api/v1/portfolio/${id}`, { cookie: alice })).status, 200);
  });

  it("a malformed id is a 400, not a crash", async () => {
    assert.equal((await call("GET", "/api/v1/portfolio/not-an-id", { cookie: alice })).status, 400);
  });
});

describe("create and update (field names and colors)", () => {
  it("stores intake, repositories and primaryColor/secondaryColor", async () => {
    const r = await create(alice);
    assert.equal(r.status, 201);
    const p = r.json.data.portfolio;
    assert.equal(p.config.primaryColor, "#FF0000");
    assert.equal(p.config.secondaryColor, "#00AA55");
    assert.equal(p.intake.name, "Ada Lovelace");
    assert.equal(p.repositories.length, 2);
    assert.equal(p.status, "draft");
    assert.equal(p.isPublished, false);
    assert.equal(p.liveUrl, null);
  });

  it("fills safe defaults when no config is sent", async () => {
    const p = (await call("POST", "/api/v1/portfolio", { cookie: alice, body: { intake: INTAKE } })).json.data.portfolio;
    assert.equal(p.config.primaryColor, "#F59E0B");
    assert.equal(p.config.secondaryColor, "#0EA5E9");
    assert.equal(p.config.sections.length, 6);
    assert.equal(p.config.toggles.darkByDefault, true);
  });

  it("rejects invalid colors, repo links and a missing intake", async () => {
    const bad = (config, extra = {}) => create(alice, { config, ...extra });
    for (const config of [{ primaryColor: "red" }, { primaryColor: "#FFF" }, { secondaryColor: "#GGGGGG" }, { primaryColor: "javascript:alert(1)" }]) {
      const r = await bad(config);
      assert.equal(r.status, 400, JSON.stringify(config));
      assert.match(r.json.message, /hex color/);
    }
    assert.equal((await bad({}, { repositories: [{ name: "x", url: "javascript:alert(1)" }] })).status, 400);
    assert.equal((await call("POST", "/api/v1/portfolio", { cookie: alice, body: {} })).status, 400);
  });

  it("ignores a client-supplied userId/status/slug", async () => {
    const p = (await create(alice, { userId: "64b000000000000000000000", status: "published", slug: "evil" })).json.data.portfolio;
    assert.equal(p.status, "draft");
    assert.equal(p.slug, null);
    assert.equal((await call("GET", "/api/v1/portfolio", { cookie: alice })).json.data.portfolios.length, 1);
  });

  it("updates parts of a portfolio and rejects empty or invalid updates", async () => {
    const id = (await create(alice)).json.data.portfolio.id;
    const ok = await call("PUT", `/api/v1/portfolio/${id}`, {
      cookie: alice,
      body: { config: { primaryColor: "#112233", secondaryColor: "#445566", projectCount: 2 } },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.data.portfolio.config.primaryColor, "#112233");
    assert.equal(ok.json.data.portfolio.intake.name, "Ada Lovelace", "untouched parts stay");
    assert.equal((await call("PUT", `/api/v1/portfolio/${id}`, { cookie: alice, body: {} })).status, 400);
    assert.equal((await call("PUT", `/api/v1/portfolio/${id}`, { cookie: alice, body: { config: { projectCount: 99 } } })).status, 400);
  });

  it("limits portfolios per user", async () => {
    for (let i = 0; i < 10; i++) assert.equal((await create(alice)).status, 201);
    assert.equal((await create(alice)).status, 409);
    assert.equal((await create(bob)).status, 201, "limit is per user");
  });
});

describe("generate", () => {
  it("needs a name and job title", async () => {
    const id = (await create(alice, { intake: { ...INTAKE, name: "", title: "" } })).json.data.portfolio.id;
    const r = await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice });
    assert.equal(r.status, 400);
    assert.match(r.json.message, /name and job title/);
  });

  it("without an AI key uses the built-in template, applies the colors and returns a full document", async () => {
    const id = (await create(alice)).json.data.portfolio.id;
    const r = await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice });
    assert.equal(r.status, 200);
    const p = r.json.data.portfolio;
    assert.equal(p.status, "generated");
    assert.equal(p.generated.isFallback, true);
    assert.equal(p.generated.usesThemeColors, true);
    assert.match(p.document, /^<!DOCTYPE html>/);
    // red: black text has the higher contrast ratio (5.25 vs 4.0), so black is chosen
    assert.match(p.document, /--primary:#ff0000;--secondary:#00aa55;--on-primary:#0b0b0b;--on-secondary:#0b0b0b/);
    assert.match(p.document, /Ada Lovelace/);
    assert.match(p.document, /https:\/\/github\.com\/ada\/engine/);
    assert.doesNotMatch(p.document, /Work Experience|Tech Company/, "no invented experience");
  });

  it("picks readable text for light and dark colors", async () => {
    const id = (await create(alice, { config: { primaryColor: "#FFFF00", secondaryColor: "#000000" } })).json.data.portfolio.id;
    const p = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.match(p.document, /--on-primary:#0b0b0b;--on-secondary:#ffffff/);
  });

  it("follows the section order and toggles, and escapes user text", async () => {
    const config = {
      sections: [
        { id: 6, title: "Contact & Social Links", enabled: true },
        { id: 5, title: "Technical Skills Grid", enabled: true },
        { id: 3, title: "Featured GitHub Projects", enabled: false },
        { id: 1, title: "Hero / Intro", enabled: true },
      ],
      toggles: { showStars: false, showBadges: false, showContactForm: false, darkByDefault: false },
    };
    const id = (
      await create(alice, { config, intake: { ...INTAKE, name: `<img src=x onerror=alert(1)>Ada`, bio: "<script>steal()</script>" } })
    ).json.data.portfolio.id;
    const { document: doc } = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.ok(doc.indexOf('id="contact"') < doc.indexOf('id="skills"'), "contact before skills");
    assert.doesNotMatch(doc, /id="projects"/);
    assert.doesNotMatch(doc, /contact-form/);
    assert.doesNotMatch(doc, /<img src=x/);
    assert.doesNotMatch(doc, /<script>steal/);
    assert.match(doc, /&lt;img src=x onerror=alert\(1\)&gt;Ada/);
  });

  it("only links to http(s) and mailto", async () => {
    const id = (await create(alice, { intake: { ...INTAKE, website: "javascript:alert(1)", linkedin: "data:text/html,x" } })).json.data.portfolio.id;
    const { document: doc } = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.doesNotMatch(doc, /href="javascript:/i);
    assert.doesNotMatch(doc, /href="data:/i);
    assert.match(doc, /href="mailto:ada@example\.com"/);
  });
});

describe("generate with an AI provider (fetch stubbed)", () => {
  let realFetch, calls;
  const stubGemini = (modelJson) => {
    calls = [];
    global.fetch = async (url, options) => {
      if (String(url).startsWith("https://generativelanguage.googleapis.com")) {
        calls.push({ url: String(url), options });
        if (modelJson === "fail") return { ok: false, status: 500, json: async () => ({}) };
        return {
          ok: true,
          json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(modelJson) }] } }] }),
        };
      }
      return realFetch(url, options);
    };
  };
  before(() => {
    realFetch = global.fetch;
  });
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
  });
  after(() => {
    global.fetch = realFetch;
    delete process.env.GEMINI_API_KEY;
  });

  it("sends the colors in the prompt, the key in a header, and never asks for Work Experience", async () => {
    stubGemini({ html: "<h1>Hi</h1>", css: "h1{color:var(--primary)}", js: "", summary: "ok" });
    const id = (await create(alice)).json.data.portfolio.id;
    const r = await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.portfolio.generated.isFallback, false);
    assert.equal(r.json.data.portfolio.generated.usesThemeColors, true);

    const { url, options } = calls[0];
    assert.doesNotMatch(url, /key=/, "key must not be in the URL");
    assert.equal(options.headers["x-goog-api-key"], "test-key");
    const body = JSON.parse(options.body);
    const prompt = body.contents[0].parts[0].text;
    assert.match(prompt, /Primary color: #FF0000/);
    assert.match(prompt, /Secondary color: #00AA55/);
    assert.match(prompt, /Show tech stack badges: true/);
    assert.doesNotMatch(prompt, /Work Experience/);
    assert.match(prompt, /engine \(JavaScript, 42 stars\) - Computes things - https:\/\/github\.com\/ada\/engine/);
    assert.match(body.systemInstruction.parts[0].text, /Never invent facts/);
  });

  it("the user's colors win over anything the model writes, and dangerous markup is neutralised", async () => {
    stubGemini({
      html: '<!doctype html><html><head><meta http-equiv="refresh" content="0;url=https://evil.example"></head><body><base href="https://evil.example/"><h1>Hi</h1></body></html>',
      css: ":root{--primary:#123456}</style><script>x()</script>",
      js: 'var s="</script><script>alert(1)</script>";',
      summary: "ok",
    });
    const id = (await create(alice)).json.data.portfolio.id;
    const { document: doc } = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.ok(doc.lastIndexOf("--primary:#ff0000") > doc.lastIndexOf("--primary:#123456"), "theme block comes last");
    assert.doesNotMatch(doc, /http-equiv="refresh"/i);
    assert.doesNotMatch(doc, /<base /i);
    // injected closing tags are escaped, so nothing can break out of our <style> and <script> elements
    assert.equal((doc.match(/<\/style>/g) || []).length, 2);
    const scriptStart = doc.indexOf("<script>", doc.indexOf("</head>"));
    const scriptBody = doc.slice(scriptStart + "<script>".length, doc.lastIndexOf("</script>"));
    assert.doesNotMatch(scriptBody, /<\/script/i);
    assert.match(scriptBody, /<\\\/script>/);
    assert.ok(doc.endsWith("</script>\n</body>\n</html>"));
  });

  it("flags output that ignores the theme colors", async () => {
    stubGemini({ html: "<h1>Hi</h1>", css: "h1{color:#abc}", js: "", summary: "ok" });
    const id = (await create(alice)).json.data.portfolio.id;
    const p = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.equal(p.generated.usesThemeColors, false);
  });

  it("returns 502 and keeps the previous generation when the AI fails", async () => {
    const id = (await create(alice)).json.data.portfolio.id;
    stubGemini({ html: "<h1>First</h1>", css: "", js: "", summary: "first" });
    await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice });
    stubGemini("fail");
    const r = await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice });
    assert.equal(r.status, 502);
    const p = (await call("GET", `/api/v1/portfolio/${id}`, { cookie: alice })).json.data.portfolio;
    assert.match(p.document, /First/);
  });
});

describe("publish, public page and re-deploy", () => {
  const generated = async (cookie = alice, overrides = {}) => {
    const id = (await create(cookie, overrides)).json.data.portfolio.id;
    await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie });
    return id;
  };
  const pub = (id, cookie = alice) => call("POST", `/api/v1/portfolio/${id}/publish`, { cookie });

  it("cannot publish before generating", async () => {
    const id = (await create(alice)).json.data.portfolio.id;
    assert.equal((await pub(id)).status, 409);
  });

  it("publishes, returns the shareable link, and serves it WITHOUT login", async () => {
    const id = await generated();
    const r = await pub(id);
    assert.equal(r.status, 200);
    const p = r.json.data.portfolio;
    assert.equal(p.isPublished, true);
    assert.equal(p.status, "published");
    assert.match(p.slug, /^ada-lovelace-[0-9a-f]{6}$/);
    assert.equal(p.liveUrl, `${PUBLIC_BASE}/p/${p.slug}`);
    assert.equal(p.hasUnpublishedChanges, false);

    const page = await call("GET", `/p/${p.slug}`); // no cookie
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /text\/html/);
    assert.match(page.text, /Ada Lovelace/);
    assert.match(page.text, /--primary:#ff0000/);
  });

  it("serves the public page sandboxed: no cookies, no network, no framing tricks", async () => {
    const id = await generated();
    const { slug } = (await pub(id)).json.data.portfolio;
    const page = await call("GET", `/p/${slug}`);
    const csp = page.headers.get("content-security-policy");
    assert.match(csp, /sandbox allow-scripts/);
    assert.doesNotMatch(csp, /allow-same-origin/);
    assert.match(csp, /connect-src 'none'/);
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /form-action 'none'/);
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal(page.headers.get("set-cookie"), null);
  });

  it("drafts, unknown slugs and malformed slugs are 404", async () => {
    const id = await generated();
    const p = (await call("GET", `/api/v1/portfolio/${id}`, { cookie: alice })).json.data.portfolio;
    assert.equal(p.slug, null);
    assert.equal((await call("GET", "/p/does-not-exist")).status, 404);
    assert.equal((await call("GET", "/p/..%2Fapi%2Fv1%2Fusers")).status, 404);
    assert.equal((await call("GET", "/p/UPPER_case!")).status, 404);
  });

  it("editing or regenerating does not change the live site until you re-deploy (same link)", async () => {
    const id = await generated();
    const first = (await pub(id)).json.data.portfolio;

    await call("PUT", `/api/v1/portfolio/${id}`, { cookie: alice, body: { intake: { ...INTAKE, name: "Grace Hopper" }, config: { primaryColor: "#0000FF" } } });
    await new Promise((r) => setTimeout(r, 15));
    const regenerated = (await call("POST", `/api/v1/portfolio/${id}/generate`, { cookie: alice })).json.data.portfolio;
    assert.equal(regenerated.status, "published", "stays published while you edit");
    assert.equal(regenerated.hasUnpublishedChanges, true);
    assert.match(regenerated.document, /Grace Hopper/);

    let live = await call("GET", `/p/${first.slug}`);
    assert.match(live.text, /Ada Lovelace/);
    assert.match(live.text, /--primary:#ff0000/);
    assert.doesNotMatch(live.text, /Grace Hopper/);

    const second = (await pub(id)).json.data.portfolio;
    assert.equal(second.slug, first.slug, "re-deploy keeps the link");
    assert.equal(second.liveUrl, first.liveUrl);
    assert.equal(second.hasUnpublishedChanges, false);
    live = await call("GET", `/p/${first.slug}`);
    assert.match(live.text, /Grace Hopper/);
    assert.match(live.text, /--primary:#0000ff/);
  });

  it("unpublish takes the page down; publishing again brings back the same link", async () => {
    const id = await generated();
    const first = (await pub(id)).json.data.portfolio;
    const off = await call("POST", `/api/v1/portfolio/${id}/unpublish`, { cookie: alice });
    assert.equal(off.status, 200);
    assert.equal(off.json.data.portfolio.isPublished, false);
    assert.equal(off.json.data.portfolio.liveUrl, null);
    assert.equal(off.json.data.portfolio.status, "generated");
    assert.equal((await call("GET", `/p/${first.slug}`)).status, 404);
    assert.equal((await call("POST", `/api/v1/portfolio/${id}/unpublish`, { cookie: alice })).status, 200, "idempotent");

    const again = (await pub(id)).json.data.portfolio;
    assert.equal(again.slug, first.slug);
    assert.equal((await call("GET", `/p/${first.slug}`)).status, 200);
  });

  it("deleting removes the page and the record", async () => {
    const id = await generated();
    const { slug } = (await pub(id)).json.data.portfolio;
    assert.equal((await call("DELETE", `/api/v1/portfolio/${id}`, { cookie: alice })).status, 200);
    assert.equal((await call("GET", `/p/${slug}`)).status, 404);
    assert.equal((await call("GET", `/api/v1/portfolio/${id}`, { cookie: alice })).status, 404);
  });

  it("two users with the same name get different links", async () => {
    const a = (await pub(await generated(alice), alice)).json.data.portfolio.slug;
    const b = (await pub(await generated(bob), bob)).json.data.portfolio.slug;
    assert.notEqual(a, b);
  });

  it("a stored portfolio loads back identically (state survives, e.g. after re-login)", async () => {
    const id = await generated();
    await pub(id);
    const list = (await call("GET", "/api/v1/portfolio", { cookie: alice })).json.data.portfolios;
    assert.equal(list.length, 1);
    assert.equal(list[0].id, id);
    assert.equal(list[0].isPublished, true);
    assert.equal(list[0].document, undefined, "list responses stay small");
    const one = (await call("GET", `/api/v1/portfolio/${id}`, { cookie: alice })).json.data.portfolio;
    assert.match(one.document, /^<!DOCTYPE html>/);
    assert.equal(one.config.primaryColor, "#FF0000");
  });
});
