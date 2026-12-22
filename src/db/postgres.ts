import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { Db } from ".";
import * as schema from "./schema";

export function openPostgres(url: string): Db {
  // 서버리스에서는 인스턴스마다 풀이 생기므로 작게 잡는다
  const pool = new Pool({ connectionString: url, max: 5 });
  // 쉬고 있던 연결이 끊겨도 서버가 죽지 않게 한다. 다음 쿼리에서 새로 연결된다.
  pool.on("error", (error) => console.error("DB 연결이 끊겼습니다:", error.message));
  return drizzle(pool, { schema });
}
