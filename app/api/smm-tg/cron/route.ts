import { NextResponse } from "next/server";
import { runScheduledPosts } from "@/lib/smm-cron";

const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(req: Request) {
  if (CRON_SECRET) {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "") ?? req.nextUrl?.searchParams?.get("secret");
    if (token !== CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await runScheduledPosts();
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: 0, errors: [e instanceof Error ? e.message : String(e)] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}
