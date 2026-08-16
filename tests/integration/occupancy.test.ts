import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "pg";

// Supabase local par défaut ; surchargeable pour cibler une autre base.
const DB_URL =
  process.env.SUPABASE_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

describe("occupancy_blocks : contrainte d'exclusion anti-double-booking", () => {
  let db: Client;

  beforeAll(async () => {
    db = new Client(DB_URL);
    await db.connect();
  });

  afterAll(async () => {
    await db.end();
  });

  // LE critère de sortie de la phase 1.
  it("rejette deux réservations chevauchantes sur la même praticienne avec 23P01", async () => {
    await db.query("begin");
    try {
      const { rows } = await db.query(
        "insert into staff (display_name) values ('TEST exclusion') returning id",
      );
      const staffId = rows[0].id as string;

      // 1er blocage 09:00–10:00 UTC → occupancy_block créé par trigger
      await db.query(
        "insert into blocked_slots (staff_id, starts_at, ends_at, reason) values ($1, $2, $3, 'test')",
        [staffId, "2999-01-01T09:00:00Z", "2999-01-01T10:00:00Z"],
      );

      // 2e blocage 09:30–10:30 UTC : chevauche → doit échouer
      let code: string | undefined;
      try {
        await db.query(
          "insert into blocked_slots (staff_id, starts_at, ends_at, reason) values ($1, $2, $3, 'test')",
          [staffId, "2999-01-01T09:30:00Z", "2999-01-01T10:30:00Z"],
        );
      } catch (error) {
        code = (error as { code?: string }).code;
      }

      expect(code).toBe("23P01");
    } finally {
      await db.query("rollback");
    }
  });

  it("autorise deux créneaux dos à dos [début, fin) sur la même praticienne", async () => {
    await db.query("begin");
    try {
      const { rows } = await db.query(
        "insert into staff (display_name) values ('TEST adjacent') returning id",
      );
      const staffId = rows[0].id as string;

      await db.query(
        "insert into blocked_slots (staff_id, starts_at, ends_at) values ($1, $2, $3)",
        [staffId, "2999-01-01T09:00:00Z", "2999-01-01T10:00:00Z"],
      );

      // 10:00–11:00 démarre exactement à la fin du précédent → autorisé
      await expect(
        db.query(
          "insert into blocked_slots (staff_id, starts_at, ends_at) values ($1, $2, $3)",
          [staffId, "2999-01-01T10:00:00Z", "2999-01-01T11:00:00Z"],
        ),
      ).resolves.toBeDefined();
    } finally {
      await db.query("rollback");
    }
  });
});
