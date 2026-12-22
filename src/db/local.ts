import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from ".";
import * as schema from "./schema";
import { seedExamples } from "./seed";

/** 설치 없이 쓰는 개발용 DB. 처음 열 때 테이블을 만들고 예시 질문을 넣는다. */
export async function openLocal(): Promise<Db> {
  const dir = process.env.LOCAL_DB_DIR ?? path.join(process.cwd(), ".data", "pglite");
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });

  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  if (process.env.NODE_ENV === "development") await seedExamples(db);
  return db;
}
