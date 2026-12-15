import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import bcrypt from "bcrypt";
import request from "supertest";

import { createApp } from "../app.js";
import sql from "../config/db.js";

const app = createApp();

after(async () => {
  await sql.end();
});

describe("POST /user/register", () => {
  test("registration stores separately salted bcrypt hashes for identical passwords", async (t) => {
    const password = "ExamplePassword1!";
    const hashes = [];

    for (let i = 0; i < 2; i++) {
      const email = `registration-${randomUUID()}@example.com`;
      t.after(async () => {
        await sql`DELETE FROM public.users WHERE user_email = ${email}`;
      });

      await request(app)
        .post("/user/register")
        .send({ firstName: "Test", lastName: "User", email, password })
        .expect(201);

      const [user] = await sql`
        SELECT user_password FROM public.users WHERE user_email = ${email}
      `;
      const hash = user.user_password;
      assert.notEqual(hash, password);
      assert.equal(await bcrypt.compare(password, hash), true);
      assert.equal(await bcrypt.compare("WrongPassword1!", hash), false);
      hashes.push(hash);
    }

    assert.notEqual(hashes[0], hashes[1]);
  });

  test("registration stores SQL-like text in a first name literally", async (t) => {
    const email = `registration-${randomUUID()}@example.com`;
    const firstName = "O'Brien -- SELECT";
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    await request(app)
      .post("/user/register")
      .send({ firstName, lastName: "User", email, password: "Abcdef1!" })
      .expect(201);

    const rows = await sql`
      SELECT user_firstname FROM public.users WHERE user_email = ${email}
    `;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].user_firstname, firstName);
  });

  test("registration rejects a request without a body", async () => {
    const response = await request(app).post("/user/register").expect(400);

    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, "MISSING_REQUIRED_FIELDS");
  });

  test("registration rejects an incomplete body", async () => {
    const response = await request(app)
      .post("/user/register")
      .send({
        firstName: "Test",
        lastName: "User",
        email: "registration@example.com",
      })
      .expect(400);

    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, "MISSING_REQUIRED_FIELDS");
  });

  describe("registration request validation", () => {
    const validUser = {
      firstName: "Test",
      lastName: "User",
      email: `registration-${randomUUID()}@example.com`,
      password: "Abcdef1!",
    };

    for (const [label, firstName] of [
      ["null", null],
      ["an empty string", ""],
    ]) {
      test(`registration rejects a first name set to ${label}`, async () => {
        const response = await request(app)
          .post("/user/register")
          .send({ ...validUser, firstName })
          .expect(400);

        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "MISSING_REQUIRED_FIELDS");
      });
    }

    test("registration rejects a numeric first name", async () => {
      const response = await request(app)
        .post("/user/register")
        .send({ ...validUser, firstName: 123 })
        .expect(400);

      assert.equal(response.body.success, false);
      assert.equal(response.body.error.code, "VALIDATION_ERROR");
      assert.deepEqual(
        response.body.error.details.map(({ field }) => field),
        ["firstName"],
      );
    });

    test("registration rejects a whitespace-only first name", async (t) => {
      const email = `registration-${randomUUID()}@example.com`;
      t.after(async () => {
        await sql`DELETE FROM public.users WHERE user_email = ${email}`;
      });

      await request(app)
        .post("/user/register")
        .send({ ...validUser, email, firstName: " \t " })
        .expect(400);
    });

    test("registration reports invalid email and password fields together", async () => {
      const response = await request(app)
        .post("/user/register")
        .send({ ...validUser, email: "invalid-email", password: "Abcde1!" })
        .expect(400);

      assert.equal(response.body.success, false);
      assert.equal(response.body.error.code, "VALIDATION_ERROR");
      assert.deepEqual(
        response.body.error.details.map(({ field }) => field).sort(),
        ["email", "password"],
      );
    });

    test("registration rejects malformed JSON with a JSON error response", async () => {
      const response = await request(app)
        .post("/user/register")
        .type("json")
        .send('{"firstName":')
        .expect("Content-Type", /json/)
        .expect(400);

      assert.equal(response.body.success, false);
      assert.equal(response.body.error.code, "INVALID_JSON");
      assert.deepEqual(response.body.error.details, []);
    });
  });

  test("registration rejects a malformed email address", async () => {
    const response = await request(app)
      .post("/user/register")
      .send({
        firstName: "Test",
        lastName: "User",
        email: "invalid-email",
        password: "Abcdef1!",
      })
      .expect(400);

    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, "VALIDATION_ERROR");
    assert.deepEqual(
      response.body.error.details.map(({ field }) => field),
      ["email"],
    );
  });

  test("registration rejects passwords that fail any complexity requirement", async (t) => {
    const email = `registration-${randomUUID()}@example.com`;
    const cases = [
      ["fewer than eight characters", "Abcde1!"],
      ["no uppercase letter", "abcdef1!"],
      ["no lowercase letter", "ABCDEF1!"],
      ["no number", "Abcdefg!"],
      ["no special character", "Abcdefg1"],
    ];

    for (const [reason, password] of cases) {
      await t.test(reason, async () => {
        const response = await request(app)
          .post("/user/register")
          .send({ firstName: "Test", lastName: "User", email, password })
          .expect(400);

        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "VALIDATION_ERROR");
        assert.deepEqual(
          response.body.error.details.map(({ field }) => field),
          ["password"],
        );
      });
    }
  });

  test("registration accepts a password that meets all minimum complexity requirements", async (t) => {
    const email = `registration-${randomUUID()}@example.com`;
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    const response = await request(app)
      .post("/user/register")
      .send({
        firstName: "Test",
        lastName: "User",
        email,
        password: "Abcdef1!",
      })
      .expect(201);

    assert.equal(response.body.success, true);
  });

  test("succesful registration returns 201 and the registered user information", async (t) => {
    const email = `registration-${randomUUID()}@example.com`;
    const testUser = {
      firstName: "Test",
      lastName: "User",
      email,
      password: "ExamplePassword1!",
    };
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });
    const response = await request(app)
      .post("/user/register")
      .send(testUser)
      .expect(201);

    assert.equal(response.body.success, true);

    const registeredUser = response.body.data;
    assert.equal(registeredUser.user_email, email);
    assert.equal(registeredUser.user_firstname, testUser.firstName);
    assert.equal(registeredUser.user_lastname, testUser.lastName);

    assert.equal(Object.hasOwn(registeredUser, "password"), false);
    assert.equal(Object.hasOwn(registeredUser, "user_password"), false);
  });
  test("registration rejects an email that is already registered", async (t) => {
    assert.ok(
      process.env.DATABASE_URL,
      "Set DATABASE_URL to the test database",
    );

    const email = `registration-${randomUUID()}@example.com`;
    const user = {
      firstName: "Test",
      lastName: "User",
      email,
      password: "ExamplePassword1!",
    };

    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    await request(app).post("/user/register").send(user);

    const duplicate = await request(app)
      .post("/user/register")
      .send(user)
      .expect(409);

    assert.equal(duplicate.body.error.code, "EMAIL_ALREADY_REGISTERED");

    const [{ count }] = await sql`
        SELECT count(*)::int AS count
        FROM public.users
        WHERE user_email = ${email}
        `;
    assert.equal(count, 1);
  });

  test("concurrent registrations for the same email create exactly one user", async (t) => {
    const email = `registration-${randomUUID()}@example.com`;
    const user = {
      firstName: "Test",
      lastName: "User",
      email,
      password: "Abcdef1!",
    };
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    const responses = await Promise.all([
      request(app).post("/user/register").send(user),
      request(app).post("/user/register").send(user),
    ]);

    const [{ count }] = await sql`
            SELECT count(*)::int AS count FROM public.users WHERE user_email = ${email}
        `;
    assert.equal(count, 1);

    const [created, duplicate] = responses.sort((a, b) => a.status - b.status);
    assert.deepEqual([created.status, duplicate.status], [201, 409]);
    assert.equal(duplicate.body.error.code, "EMAIL_ALREADY_REGISTERED");
  });
});

describe("POST /user/login", () => {
  const invalidCredentials = {
    success: false,
    error: {
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
      details: [],
    },
  };

  test("login rejects a request without a body", async () => {
    const response = await request(app).post("/user/login").expect(401);

    assert.deepEqual(response.body, invalidCredentials);
  });

  for (const [label, body] of [
    ["an empty JSON body", {}],
    ["an empty email", { email: "", password: "ExamplePassword1!" }],
    ["an empty password", { email: "login@example.com", password: "" }],
    ["both fields empty", { email: "", password: "" }],
  ]) {
    test(`login rejects ${label}`, async () => {
      const response = await request(app)
        .post("/user/login")
        .send(body)
        .expect(401);

      assert.deepEqual(response.body, invalidCredentials);
    });
  }

  test("login returns the same error for an unknown email and a wrong password", async (t) => {
    const email = `login-${randomUUID()}@example.com`;
    const password = "ExamplePassword1!";
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    await request(app)
      .post("/user/register")
      .send({ firstName: "Test", lastName: "User", email, password })
      .expect(201);

    const unknownEmail = await request(app)
      .post("/user/login")
      .send({ email: `login-${randomUUID()}@example.com`, password })
      .expect(401);

    const wrongPassword = await request(app)
      .post("/user/login")
      .send({ email, password: "WrongPassword1!" })
      .expect(401);

    assert.deepEqual(wrongPassword.body, invalidCredentials);
    assert.deepEqual(unknownEmail.body, wrongPassword.body);
  });

  test("login works when given correct email and password", async (t) => {
    const email = `login-${randomUUID()}@example.com`;
    const password = `ExamplePassword1!`;
    t.after(async () => {
      await sql`DELETE FROM public.users WHERE user_email = ${email}`;
    });

    await request(app)
      .post("/user/register")
      .send({ firstName: "Test", lastName: "User", email, password })
      .expect(201);

    await request(app)
      .post("/user/login")
      .send({ email, password })
      .expect(200);
  });
});
