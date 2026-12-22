import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** 개발 중 모듈이 다시 로드돼도 연결을 새로 만들지 않도록 globalThis에 둔다 */
const holder = globalThis as unknown as { __db?: Promise<Db> };

/**
 * DATABASE_URL이 있으면 그 Postgres에 붙는다.
 * 없으면 개발·테스트에서만 내장 DB(PGlite)를 쓰고, 운영에서는 글이 사라지는 일이 없도록 바로 멈춘다.
 */
export function getDb(): Promise<Db> {
  if (!holder.__db) {
    holder.__db = open();
    // 첫 연결에 실패하면 다음 요청에서 다시 시도한다
    holder.__db.catch(() => {
      holder.__db = undefined;
    });
  }
  return holder.__db;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { openPostgres } = await import("./postgres");
    return openPostgres(url);
  }
  // 이 조건은 빌드할 때 값이 정해져서, 운영 빌드에는 내장 DB가 들어가지 않는다
  if (process.env.NODE_ENV !== "production") {
    const { openLocal } = await import("./local");
    return openLocal();
  }
  throw new Error("DATABASE_URL이 없습니다. 운영 환경에는 Postgres 주소가 필요합니다.");
}
