import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { execFileSync } from "node:child_process";
import pg from "pg";
import { readdirSync } from "node:fs";

test("database migrations, authentication, listing CRUD and reviews", {
  skip: process.env.MARKETPLACE_TEST_DATABASE !== "1" && "Set MARKETPLACE_TEST_DATABASE=1 with PG connection settings to test a disposable database",
}, async t => {
  const admin = new pg.Client({ database: "postgres" });
  await admin.connect();
  const name = "marketplace_test_" + Date.now() + "_" + process.pid;
  let created = false;
  let pool;
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    if (created) await admin.query("DROP DATABASE " + pg.escapeIdentifier(name));
    await admin.end();
  });
  await admin.query("CREATE DATABASE " + pg.escapeIdentifier(name));
  created = true;
  process.env.PGDATABASE = name;
  for (let run = 0; run < 2; run++) {
    execFileSync(process.execPath, ["src/db/setup.js"], {
      cwd: new URL("../", import.meta.url), env: process.env, windowsHide: true, stdio: "pipe",
    });
  }
  ({ pool } = await import("../src/db/pool.js"));
  const { app } = await import("../src/app.js");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  async function request(path, { method = "GET", body, cookie } = {}) {
    const response = await fetch(base + "/api" + path, {
      method, headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...(cookie && { cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0] };
  }
  const seller = { userId: "Seller_1", name: "Seller Name", email: "seller@example.com", password: "correct-password" };
  let cookie;
  let listingId;
  await t.test("health and migrations are healthy and repeatable", async () => {
    assert.equal((await request("/health")).status, 200);
    const migrationCount = readdirSync(new URL("../src/db/migrations/", import.meta.url)).filter(file => file.endsWith(".sql")).length;
    assert.equal((await pool.query("SELECT * FROM schema_migrations")).rowCount, migrationCount);
  });
  await t.test("signup, duplicate accounts, invalid input and password verification", async () => {
    const signup = await request("/auth/signup", { method: "POST", body: seller });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.user.userId, seller.userId);
    assert.equal(signup.body.user.passwordHash, undefined);
    cookie = signup.cookie;
    assert.equal((await request("/auth/me", { cookie })).body.user.name, seller.name);
    assert.equal((await request("/auth/signup", { method: "POST", body: { ...seller, userId: "seller_1", email: "different@example.com" } })).status, 409);
    assert.equal((await request("/auth/signup", { method: "POST", body: { ...seller, userId: "other_seller", email: "SELLER@example.com" } })).status, 409);
    assert.equal((await request("/auth/signup", { method: "POST", body: { ...seller, password: "short" } })).status, 400);
    for (const userId of [seller.userId, "unknown"]) {
      assert.equal((await request("/auth/signin", { method: "POST", body: { userId, password: "wrong" } })).status, 401);
    }
    const signin = await request("/auth/signin", { method: "POST", body: { userId: "seller_1", password: seller.password } });
    assert.equal(signin.status, 200);
    assert.equal(signin.body.user.userId, seller.userId);
  });
  await t.test("create, browse and read listing preserve seller identity and decimal prices", async () => {
    const result = await request("/listings", { method: "POST", cookie,
      body: { title: " Desk ", description: "Wooden desk", price: "12.50", category: "Furniture" } });
    assert.equal(result.status, 201);
    listingId = result.body.data.id;
    assert.equal(result.body.data.user_id, seller.userId);
    const all = await request("/listings");
    assert.equal(all.status, 200);
    assert.equal(all.body.data[0].seller_name, seller.name);
    const one = await request("/listings/" + listingId);
    assert.equal(one.status, 200);
    assert.equal(one.body.data.title, "Desk");
    assert.equal(one.body.data.price, "12.50");
  });
  await t.test("owner can update and zero is a valid price", async () => {
  const result = await request("/listings/" + listingId, {
    method: "PUT",
    cookie,
    body: { price: 0 }
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.data.price, "0.00");
  assert.equal(result.body.data.title, "Desk");
  assert.equal(result.body.data.status, "active");
  const invalidUpdate = await request("/listings/" + listingId, {
    method: "PUT",
    cookie,
    body: { status: "sold" }
  });

  assert.equal(invalidUpdate.status, 400);
});
  await t.test("invalid edits, missing listings and nonowners return expected errors", async () => {
    const other = await request("/auth/signup", { method: "POST", body: { ...seller, userId: "Buyer_1", email: "buyer@example.com" } });
    for (const method of ["PUT", "DELETE"]) {
      assert.equal((await request("/listings/" + listingId, { method, cookie: other.cookie, body: method === "PUT" ? { title: "Stolen" } : undefined })).status, 403);
    }
    for (const body of [{}, { title: null }, { price: -1 }, { price: "" }, { status: null }, { status: "x".repeat(51) }, []]) {
      assert.equal((await request("/listings/" + listingId, { method: "PUT", cookie, body })).status, 400);
    }
    assert.equal((await request("/listings/2147483647")).status, 404);
    assert.equal((await request("/listings/not-an-id")).status, 400);
  });
  await t.test("owner deletion and signout invalidate the record and session", async () => {
    assert.equal((await request("/listings/" + listingId, { method: "DELETE", cookie })).status, 200);
    assert.equal((await request("/listings/" + listingId)).status, 404);
    assert.equal((await request("/auth/signout", { method: "POST", cookie })).status, 204);
    assert.equal((await request("/auth/me", { cookie })).status, 401);
    assert.equal((await request("/auth/signout", { method: "POST" })).status, 204);
  });
  await t.test("expired sessions are rejected", async () => {
    const signin = await request("/auth/signin", { method: "POST", body: seller });
    await pool.query("UPDATE sessions SET expires_at = NOW() - INTERVAL '1 day'");
    assert.equal((await request("/auth/me", { cookie: signin.cookie })).status, 401);
  });
  await t.test("transaction participants review each other once and ratings are summarized", async () => {
    const sellerCookie = (await request("/auth/signin", { method: "POST", body: seller })).cookie;
    const buyerCookie = (await request("/auth/signin", { method: "POST", body: { userId: "Buyer_1", password: seller.password } })).cookie;
    const strangerCookie = (await request("/auth/signup", { method: "POST",
      body: { ...seller, userId: "Stranger_1", email: "stranger@example.com" } })).cookie;
    const listing = await request("/listings", { method: "POST", cookie: sellerCookie,
      body: { title: "Lamp", description: "Desk lamp", price: "8.00", category: "Furniture" } });
    const sale = await request("/transactions", { method: "POST", cookie: sellerCookie,
      body: { listingId: listing.body.data.id, buyerId: "buyer_1" } });
    assert.equal(sale.status, 201);
    const reviewsPath = "/transactions/" + sale.body.transaction.id + "/reviews";
    const soldCommentsPath = "/listings/" + listing.body.data.id + "/comments";
    assert.equal((await request(soldCommentsPath, { method: "POST", cookie: buyerCookie, body: { content: "Still available?" } })).status, 409);
    assert.equal((await request(soldCommentsPath, { cookie: buyerCookie })).status, 200);
    const openListing = await request("/listings", { method: "POST", cookie: sellerCookie,
      body: { title: "Chair", description: "Desk chair", price: "20.00", category: "Furniture" } });
    const openComment = await request("/listings/" + openListing.body.data.id + "/comments", { method: "POST", cookie: buyerCookie, body: { content: " Is pickup on Friday ok? " } });
    assert.equal(openComment.status, 201);
    assert.equal(openComment.body.comment.content, "Is pickup on Friday ok?");

    const buyerReview = await request(reviewsPath, { method: "POST", cookie: buyerCookie, body: { rating: 5, comment: "  Great seller  " } });
    assert.equal(buyerReview.status, 201);
    assert.equal(buyerReview.body.review.revieweeId, seller.userId);
    assert.equal(buyerReview.body.review.revieweeRole, "seller");
    assert.equal(buyerReview.body.review.comment, "Great seller");
    assert.equal((await request(reviewsPath, { method: "POST", cookie: buyerCookie, body: { rating: 4 } })).status, 409);
    assert.equal((await request(reviewsPath, { method: "POST", cookie: strangerCookie, body: { rating: 1 } })).status, 403);
    assert.equal((await request("/transactions/2147483647/reviews", { method: "POST", cookie: buyerCookie, body: { rating: 5 } })).status, 404);
    for (const rating of [0, 6, 2.5, "5"]) {
      assert.equal((await request(reviewsPath, { method: "POST", cookie: sellerCookie, body: { rating } })).status, 400);
    }
    const sellerReview = await request(reviewsPath, { method: "POST", cookie: sellerCookie, body: { rating: 3 } });
    assert.equal(sellerReview.status, 201);
    assert.equal(sellerReview.body.review.revieweeRole, "buyer");
    assert.equal((await request(reviewsPath, { cookie: strangerCookie })).body.reviews.length, 2);

    const sellerReviews = await request("/profiles/seller_1/reviews", { cookie: strangerCookie });
    assert.equal(sellerReviews.status, 200);
    assert.equal(sellerReviews.body.reviews.length, 1);
    assert.deepEqual(sellerReviews.body.summary, { reviewCount: 1, averageRating: 5, sellerReviewCount: 1,
      sellerAverageRating: 5, buyerReviewCount: 0, buyerAverageRating: null });
    assert.equal((await request("/profiles/Buyer_1", { cookie: strangerCookie })).body.profile.ratings.buyerAverageRating, 3);
    assert.equal((await request("/profiles/nobody_here/reviews", { cookie: strangerCookie })).status, 404);
    const buyerHistory = await request("/transactions/me", { cookie: buyerCookie });
    assert.equal(buyerHistory.body.transactions[0].myReviewId, buyerReview.body.review.id);

    const reviewPath = "/reviews/" + buyerReview.body.review.id;
    assert.equal((await request(reviewPath, { method: "PATCH", cookie: sellerCookie, body: { rating: 1 } })).status, 403);
    assert.equal((await request(reviewPath, { method: "PATCH", cookie: buyerCookie, body: { rating: 7 } })).status, 400);
    const edited = await request(reviewPath, { method: "PATCH", cookie: buyerCookie, body: { rating: 4 } });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.review.rating, 4);
    assert.equal(edited.body.review.comment, "Great seller");
    assert.equal((await request(reviewPath, { method: "DELETE", cookie: strangerCookie })).status, 403);
    assert.equal((await request(reviewPath, { method: "DELETE", cookie: buyerCookie })).status, 204);
    assert.equal((await request(reviewPath, { method: "DELETE", cookie: buyerCookie })).status, 404);
    assert.equal((await request("/profiles/Seller_1/reviews", { cookie: buyerCookie })).body.summary.averageRating, null);
  });
    await t.test("buyers can purchase listings exactly once", async () => {
    const sellerCookie = (
      await request("/auth/signin", {
        method: "POST",
        body: seller
      })
    ).cookie;
    const buyerCookie = (
      await request("/auth/signin", {
        method: "POST",
        body: {
          userId: "Buyer_1",
          password: seller.password
        }
      })
    ).cookie;
    const strangerCookie = (
      await request("/auth/signin", {
        method: "POST",
        body: {
          userId: "Stranger_1",
          password: seller.password
        }
      })
    ).cookie;
    const listing = await request("/listings", {
      method: "POST",
      cookie: sellerCookie,
      body: {
        title: "Purchase Test",
        description: "Testing buyer-initiated purchases",
        price: "25.00",
        category: "Electronics"
      }
    });
    assert.equal(listing.status, 201);
    const id = listing.body.data.id;
    const unauthenticated = await request(
      "/transactions/purchase",
      {
        method: "POST",
        body: { listingId: id }
      }
    );
    assert.equal(unauthenticated.status, 401);
    const ownPurchase = await request(
      "/transactions/purchase",
      {
        method: "POST",
        cookie: sellerCookie,
        body: { listingId: id }
      }
    );
    assert.equal(ownPurchase.status, 400);
    const attempts = await Promise.all([
      request("/transactions/purchase", {
        method: "POST",
        cookie: buyerCookie,
        body: { listingId: id }
      }),
      request("/transactions/purchase", {
        method: "POST",
        cookie: strangerCookie,
        body: { listingId: id }
      })
    ]);
    assert.deepEqual(
      attempts.map(result => result.status).sort(),
      [201, 409]
    );
    const successfulIndex = attempts.findIndex(
      result => result.status === 201
    );
    const transaction =
      attempts[successfulIndex].body.transaction;
    const expectedBuyer =
      successfulIndex === 0 ? "Buyer_1" : "Stranger_1";
    assert.equal(transaction.listingId, id);
    assert.equal(transaction.buyerId, expectedBuyer);
    assert.equal(transaction.sellerId, seller.userId);
    assert.equal(transaction.salePrice, "25.00");
    const soldListing = await request("/listings/" + id);
    assert.equal(soldListing.body.data.status, "sold");
    const reactivation = await request("/listings/" + id, {
      method: "PUT",
      cookie: sellerCookie,
      body: { status: "active" }
    });
    assert.equal(reactivation.status, 409);
    const edit = await request("/listings/" + id, {
      method: "PUT",
      cookie: sellerCookie,
      body: { price: 1 }
    });
    assert.equal(edit.status, 409);
    const deletion = await request("/listings/" + id, {
      method: "DELETE",
      cookie: sellerCookie
    });
    assert.equal(deletion.status, 409);
    const records = await pool.query(
      "SELECT * FROM transactions WHERE listing_id = $1",
      [id]
    );
    assert.equal(records.rowCount, 1);
  });
});
