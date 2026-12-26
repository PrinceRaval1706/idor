const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const app = require("./server");

let server;
let baseUrl;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe("IDOR Lab API", () => {
  it("GET / serves the interactive web UI", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /IDOR Lab — Direct User Switcher/);
  });

  it("GET /api/health returns service status", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
  });

  it("rejects unauthenticated requests with 401 even for missing IDs", async () => {
    const res = await fetch(`${baseUrl}/api/users/999`);
    assert.equal(res.status, 401);
  });

  it("rejects non-numeric user IDs with 400", async () => {
    const res = await fetch(`${baseUrl}/api/users/toString`, {
      headers: { Authorization: "Bearer 1" }
    });
    assert.equal(res.status, 400);
  });

  it("allows a user to access their own record", async () => {
    const res = await fetch(`${baseUrl}/api/users/2`, {
      headers: { Authorization: "Bearer 2" }
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.id, 2);
    assert.equal(body.name, "omraj");
  });

  it("blocks non-admin user from accessing another user or enumerating missing IDs", async () => {
    const res1 = await fetch(`${baseUrl}/api/users/1`, {
      headers: { Authorization: "Bearer 2" }
    });
    assert.equal(res1.status, 403);

    const res2 = await fetch(`${baseUrl}/api/users/999`, {
      headers: { Authorization: "Bearer 2" }
    });
    assert.equal(res2.status, 403);
  });

  it("allows admin to access any existing user and returns 404 for missing user", async () => {
    const res1 = await fetch(`${baseUrl}/api/users/2`, {
      headers: { Authorization: "Bearer 1" }
    });
    assert.equal(res1.status, 200);
    const body = await res1.json();
    assert.equal(body.id, 2);

    const res2 = await fetch(`${baseUrl}/api/users/999`, {
      headers: { Authorization: "Bearer 1" }
    });
    assert.equal(res2.status, 404);
  });
});
