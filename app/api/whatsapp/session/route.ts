import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("whatsapp_session")
      .select("status, qr, updated_at")
      .eq("id", 1)
      .single();

    if (error) {
      return NextResponse.json({ status: "disconnected", qr: null });
    }

    return NextResponse.json({
      status: data.status ?? "disconnected",
      qr: data.qr ?? null,
      updated_at: data.updated_at,
    });
  } catch {
    return NextResponse.json({ status: "disconnected", qr: null });
  }
}
