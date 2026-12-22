import { randomBytes } from "node:crypto";
import { ValidationError } from "./errors";

export const LIMITS = {
  title: { min: 8, max: 120 },
  body: { max: 2000 },
  name: { max: 30 },
  answer: { min: 5, max: 3000 },
  plan: { min: 10, max: 1000 },
  contact: { max: 254 },
  offerMax: 100_000_000,
} as const;

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(9).toString("base64url")}`;
}

/** 앞뒤 공백을 뗀 문자열. Postgres가 저장하지 못하는 NUL 문자도 뺀다. */
export function text(value: unknown): string {
  return typeof value === "string" ? value.replaceAll("\0", "").trim() : "";
}

export function cleanName(value: unknown): string {
  const name = text(value);
  if (name.length > LIMITS.name.max) {
    throw new ValidationError(`이름은 ${LIMITS.name.max}자 이내로 적어 주세요.`);
  }
  return name;
}
