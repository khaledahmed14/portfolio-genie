/**
 * Stage 2 integration tests: config, auth, validation, password reset, roles.
 *
 * Run:  npm test
 * Uses TEST_MONGODB_URI if set, otherwise starts an in-memory MongoDB
 * (mongodb-memory-server downloads a mongod binary on first run).
 */
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { spawnSync } = require("child_process");
const jwt = require("jsonwebtoken");

const SECRET = "t".repeat(64);
const BACKEND = path.join(__dirname, "..");

let app, server, base, memoryServer, User, PasswordReset, disconnectDB, mongoose;
const sent = []; // captured emails
let mailFails = false; // flip to simulate an SMTP outage

const call = async (method, url, { body, cookie, headers } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, json, setCookie, cookie: setCookie ? setCookie.split(";")[0] : undefined };
};

const codeFromLastEmail = () => /\b(\d{6})\b/.exec(sent.at(-1).text)[1];
const USER = { name: "Khaled Ahmed", email: "khaled@example.com", password: "Passw0rd!", rePassword: "Passw0rd!" };
const register = (overrides = {}) => call("POST", "/api/v1/auth/register", { body: { ...USER, ...overrides } });
const login = (email = USER.email, password = USER.password) =>
  call("POST", "/api/v1/auth/login", { body: { email, password } });

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: SECRET,
    MONGODB_URI: uri.replace(/\/?(\?|$)/, "/pg_test$1"),
    BCRYPT_ROUNDS: "4",
    RESET_RESEND_COOLDOWN_SECONDS: "0",
    RESET_MAX_ATTEMPTS: "5",
    ENV_FILE: path.join(BACKEND, "does-not-exist.env"),
  });

  // Capture outgoing email instead of sending it.
  const mailPath = require.resolve("../services/sendEmail");
  require.cache[mailPath] = {
    id: mailPath,
    filename: mailPath,
    loaded: true,
    exports: async (message) => {
      if (mailFails) throw new Error("smtp down");
      sent.push(message);
      return {};
    },
  };

  app = require("../main");
  ({ disconnectDB } = require("../config/db"));
  await require("../config/db").connectDB();
  mongoose = require("mongoose");
  User = require("../model/userModel");
  PasswordReset = require("../model/passwordResetModel");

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
  await User.deleteMany({});
  await PasswordReset.deleteMany({});
  sent.length = 0;
});

describe("configuration", () => {
  const run = (env) =>
    spawnSync(process.execPath, ["-e", "require('./config/env')"], {
      cwd: BACKEND,
      env: { PATH: process.env.PATH, ENV_FILE: path.join(BACKEND, "nope.env"), ...env },
      encoding: "utf8",
    });

  it("fails fast when JWT_SECRET and MONGODB_URI are missing", () => {
    const r = run({});
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /JWT_SECRET is required/);
    assert.match(r.stderr, /MONGODB_URI is required/);
  });

  it("rejects a short JWT_SECRET", () => {
    const r = run({ JWT_SECRET: "short", MONGODB_URI: "mongodb://x/y" });
    assert.match(r.stderr, /at least 32 characters/);
  });

  it("requires SMTP settings in production", () => {
    const r = run({ NODE_ENV: "production", JWT_SECRET: SECRET, MONGODB_URI: "mongodb://x/y" });
    assert.match(r.stderr, /SMTP_HOST is required in production/);
  });

  it("starts with a valid configuration", () => {
    const r = run({ JWT_SECRET: SECRET, MONGODB_URI: "mongodb://x/y" });
    assert.equal(r.status, 0, r.stderr);
  });
});

describe("register", () => {
  it("rejects weak input with a 400 listing every problem", async () => {
    const r = await call("POST", "/api/v1/auth/register", { body: { name: "ab", email: "nope", password: "1" } });
    assert.equal(r.status, 400);
    assert.match(r.json.message, /Name must be at least 3/);
    assert.match(r.json.message, /valid email/);
    assert.match(r.json.message, /Password must be at least 8/);
    assert.match(r.json.message, /confirm your password/);
  });

  it("rejects mismatching passwords", async () => {
    const r = await register({ rePassword: "different1" });
    assert.equal(r.status, 400);
    assert.match(r.json.message, /Passwords do not match/);
  });

  it("works with no body at all (Express 5) without crashing", async () => {
    const r = await call("POST", "/api/v1/auth/register");
    assert.equal(r.status, 400);
  });

  it("creates the user, hashes the password and starts an HttpOnly session", async () => {
    const r = await register({ email: "  Khaled@Example.COM " });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.user.email, "khaled@example.com");
    assert.equal(r.json.data.user.role, "user");
    assert.equal(r.json.data.user.passwordHash, undefined);
    assert.equal(r.json.data.token, undefined, "token must not be in the body");
    assert.match(r.setCookie, /HttpOnly/);
    assert.match(r.setCookie, /SameSite=Lax/);

    const stored = await User.findOne({ email: "khaled@example.com" }).select("+passwordHash");
    assert.match(stored.passwordHash, /^\$2[aby]\$/);
    assert.notEqual(stored.passwordHash, USER.password);
  });

  it("ignores a client-supplied role", async () => {
    const r = await register({ role: "admin" });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.user.role, "user");
  });

  it("returns 409 for a duplicate email, case-insensitively", async () => {
    await register();
    const r = await register({ email: "KHALED@example.com" });
    assert.equal(r.status, 409);
  });

  it("only one of two simultaneous sign-ups wins", async () => {
    const results = await Promise.all([register(), register()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal(await User.countDocuments(), 1);
  });
});

describe("login, session and roles", () => {
  it("logs in, and /users/me works with the cookie", async () => {
    await register();
    const l = await login();
    assert.equal(l.status, 200);
    assert.match(l.setCookie, /HttpOnly/);
    assert.equal(l.json.data.token, undefined);

    const me = await call("GET", "/api/v1/users/me", { cookie: l.cookie });
    assert.equal(me.status, 200);
    assert.equal(me.json.data.name, USER.name);
  });

  it("rejects a wrong password and an unknown email identically", async () => {
    await register();
    const a = await login(USER.email, "WrongPass1");
    const b = await login("ghost@example.com", "WrongPass1");
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.json.message, b.json.message);
  });

  it("returns 400, not 500, when the password is missing", async () => {
    const r = await call("POST", "/api/v1/auth/login", { body: { email: USER.email } });
    assert.equal(r.status, 400);
  });

  it("rejects missing, tampered, wrong-secret and alg=none tokens", async () => {
    const reg = await register();
    const id = reg.json.data.user.id;
    const bad = [
      "garbage",
      jwt.sign({ id }, "x".repeat(64)),
      Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url") +
        "." + Buffer.from(JSON.stringify({ id })).toString("base64url") + ".",
    ];
    assert.equal((await call("GET", "/api/v1/users/me")).status, 401);
    for (const token of bad) {
      const r = await call("GET", "/api/v1/users/me", { cookie: `token=${token}` });
      assert.equal(r.status, 401, token.slice(0, 20));
    }
  });

  it("accepts a Bearer header too, and rejects tokens for deleted users", async () => {
    const reg = await register();
    const token = jwt.sign({ id: reg.json.data.user.id }, SECRET, { algorithm: "HS256" });
    const ok = await call("GET", "/api/v1/users/me", { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(ok.status, 200);

    await User.deleteMany({});
    const gone = await call("GET", "/api/v1/users/me", { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(gone.status, 401);
  });

  it("enforces roles from the database: user 403, admin 200, demotion is immediate", async () => {
    const reg = await register();
    const { cookie } = reg;
    assert.equal((await call("GET", "/api/v1/users", { cookie })).status, 403);

    await User.updateOne({ email: USER.email }, { role: "admin" });
    const list = await call("GET", "/api/v1/users", { cookie });
    assert.equal(list.status, 200);
    assert.equal(list.json.data.length, 1);
    assert.equal(list.json.data[0].passwordHash, undefined);

    await User.updateOne({ email: USER.email }, { role: "user" });
    assert.equal((await call("GET", "/api/v1/users", { cookie })).status, 403);
  });

  it("logout clears the cookie", async () => {
    const r = await call("POST", "/api/v1/auth/logout");
    assert.equal(r.status, 200);
    assert.match(r.setCookie, /token=;/);
  });
});

describe("update profile", () => {
  it("updates name and a valid GitHub URL (profileUrl alias works)", async () => {
    const { cookie } = await register();
    const r = await call("PUT", "/api/v1/users/update-profile", {
      cookie,
      body: { name: "Khaled A.", profileUrl: "https://github.com/khaled-dev" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.name, "Khaled A.");
    assert.equal(r.json.data.githubUrl, "https://github.com/khaled-dev");
  });

  it("rejects javascript: URLs, non-strings and empty updates", async () => {
    const { cookie } = await register();
    const put = (body) => call("PUT", "/api/v1/users/update-profile", { cookie, body });
    assert.equal((await put({ githubUrl: "javascript:alert(1)" })).status, 400);
    assert.equal((await put({ name: { $gt: "" } })).status, 400);
    assert.equal((await put({})).status, 400);
    assert.equal((await put({ role: "admin" })).status, 400, "role is stripped, leaving an empty update");
  });
});

describe("password reset", () => {
  const forgot = (email = USER.email) => call("POST", "/api/v1/auth/forgot-password", { body: { email } });
  const verify = (body) => call("POST", "/api/v1/auth/verify-passcode", { body: { email: USER.email, ...body } });
  const reset = (body) =>
    call("POST", "/api/v1/auth/reset-password", { body: { email: USER.email, newPassword: "NewPassw0rd!", ...body } });

  beforeEach(async () => {
    await register();
  });

  it("answers identically for known and unknown emails, but only mails real accounts", async () => {
    const known = await forgot();
    assert.equal(sent.length, 1);
    const unknown = await forgot("nobody@example.com");
    assert.equal(sent.length, 1, "no email may be sent to an unregistered address");
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.equal(known.json.message, unknown.json.message);
    assert.equal(await PasswordReset.countDocuments(), 1);
  });

  it("emails a 6-digit code, stores only a hash, and escapes the user name in HTML", async () => {
    await User.updateOne({ email: USER.email }, { name: "<b>Eve</b>" });
    await forgot();
    const code = codeFromLastEmail();
    assert.match(code, /^\d{6}$/);
    assert.match(sent[0].html, /&lt;b&gt;Eve&lt;\/b&gt;/);
    assert.doesNotMatch(sent[0].html, /<b>Eve<\/b>/);

    const record = await PasswordReset.findOne();
    assert.notEqual(record.codeHash, code);
    assert.equal(record.codeHash.length, 64);
    assert.ok(record.expiresAt > new Date());
  });

  it("verify-passcode: wrong code 400, right code 200 (also via the `code` alias), not consumed", async () => {
    await forgot();
    const code = codeFromLastEmail();
    const wrong = code === "123456" ? "654321" : "123456";
    assert.equal((await verify({ passcode: wrong })).status, 400);
    assert.equal((await verify({ code })).status, 200);
    assert.equal((await verify({ passcode: code })).status, 200);
    assert.equal((await verify({ passcode: "12ab56" })).status, 400);
  });

  it("rejects sending both `code` and `passcode`", async () => {
    const r = await verify({ code: "123456", passcode: "123456" });
    assert.equal(r.status, 400);
  });

  it("locks the code after the maximum number of wrong guesses, even for the right code", async () => {
    await forgot();
    const code = codeFromLastEmail();
    const wrong = code === "111111" ? "222222" : "111111";
    for (let i = 0; i < 5; i++) assert.equal((await verify({ passcode: wrong })).status, 400);
    assert.equal((await verify({ passcode: code })).status, 400, "right code must be refused once locked");
    assert.equal((await reset({ passcode: code })).status, 400);
  });

  it("parallel guesses cannot exceed the attempt limit", async () => {
    await forgot();
    const code = codeFromLastEmail();
    const wrong = code === "111111" ? "222222" : "111111";
    await Promise.all(Array.from({ length: 20 }, () => verify({ passcode: wrong })));
    const record = await PasswordReset.findOne();
    assert.equal(record.attempts, 5);
  });

  it("an expired code is refused", async () => {
    await forgot();
    const code = codeFromLastEmail();
    await PasswordReset.updateOne({}, { expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await verify({ passcode: code })).status, 400);
    assert.equal((await reset({ passcode: code })).status, 400);
  });

  it("reset-password requires the passcode again", async () => {
    await forgot();
    const r = await call("POST", "/api/v1/auth/reset-password", {
      body: { email: USER.email, newPassword: "NewPassw0rd!" },
    });
    assert.equal(r.status, 400);
    assert.match(r.json.message, /Passcode is required/);
  });

  it("verifying alone does not let anyone reset without the code", async () => {
    await forgot();
    const code = codeFromLastEmail();
    assert.equal((await verify({ passcode: code })).status, 200);
    const wrong = code === "123456" ? "654321" : "123456";
    assert.equal((await reset({ passcode: wrong })).status, 400);
  });

  it("validates the new password and rePassword", async () => {
    await forgot();
    const code = codeFromLastEmail();
    assert.equal((await reset({ passcode: code, newPassword: "short" })).status, 400);
    assert.equal((await reset({ passcode: code, rePassword: "Different1!" })).status, 400);
    assert.equal((await reset({ passcode: code, password: "x", newPassword: "NewPassw0rd!" })).status, 400, "both aliases");
  });

  it("full flow: reset with `code` + `password` aliases, single use, old password and old sessions die", async () => {
    const oldSession = (await login()).cookie;
    assert.equal((await call("GET", "/api/v1/users/me", { cookie: oldSession })).status, 200);

    await forgot();
    const code = codeFromLastEmail();
    // wait so passwordChangedAt lands in a later second than the old token's iat
    await new Promise((r) => setTimeout(r, 1100));

    const ok = await call("POST", "/api/v1/auth/reset-password", {
      body: { email: USER.email, code, password: "NewPassw0rd!", rePassword: "NewPassw0rd!" },
    });
    assert.equal(ok.status, 200);

    assert.equal((await reset({ passcode: code })).status, 400, "code is single-use");
    assert.equal((await login(USER.email, USER.password)).status, 401, "old password");
    assert.equal((await login(USER.email, "NewPassw0rd!")).status, 200, "new password");
    assert.equal((await call("GET", "/api/v1/users/me", { cookie: oldSession })).status, 401, "old session");
    assert.equal(await PasswordReset.countDocuments(), 0);
  });

  it("two simultaneous resets with the same code: only one wins", async () => {
    await forgot();
    const code = codeFromLastEmail();
    const results = await Promise.all([reset({ passcode: code }), reset({ passcode: code })]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  });

  it("a code is not reusable across accounts", async () => {
    await register({ name: "Other Person", email: "other@example.com" });
    await forgot();
    const code = codeFromLastEmail();
    const r = await call("POST", "/api/v1/auth/reset-password", {
      body: { email: "other@example.com", passcode: code, newPassword: "NewPassw0rd!" },
    });
    assert.equal(r.status, 400);
  });

  it("a failed email send still answers 200, stores no code, and leaks nothing", async () => {
    mailFails = true;
    try {
      const r = await forgot();
      assert.equal(r.status, 200);
      assert.equal(await PasswordReset.countDocuments(), 0);
    } finally {
      mailFails = false;
    }
    await forgot();
    assert.equal(sent.length, 1, "retry works immediately");
  });
});
