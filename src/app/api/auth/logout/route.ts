import { NextResponse } from "next/server";
import { logout } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site";

export async function POST() {
  await logout();
  return NextResponse.redirect(`${await getSiteUrl()}/`, 303);
}
