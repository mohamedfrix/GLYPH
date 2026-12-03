import { NextResponse } from "next/server";
import { getPlatformStats } from "@/lib/users";


export async function GET() {
  try {
    return NextResponse.json(await getPlatformStats());
  } catch {
    return NextResponse.json({ accepted: 0, players: 0, perLabel: [] });
  }
}
