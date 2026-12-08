import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, handleAuthError } from "@/lib/auth/requireUser";
import { ApiError, parseJson } from "@/lib/api/errors";
import { adminDb, Timestamp } from "@/lib/firebase/admin";
import { LEAD_STATUSES } from "@/lib/outreach/leads";

export const runtime = "nodejs";

const body = z.object({ status: z.enum(LEAD_STATUSES), note: z.string().trim().max(300).optional() });

/** Admin only: mark a school as sent, replied, not on WhatsApp or not interested. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireUser(req, ["admin"]);
    const { id } = await params;
    const b = await parseJson(req, body);
    const ref = adminDb().collection("outreachLeads").doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new ApiError(404, "NOT_FOUND", "School not found");
    await ref.update({
      status: b.status,
      ...(b.note !== undefined ? { note: b.note } : {}),
      ...(b.status === "sent" ? { sentAt: Timestamp.now() } : {}),
      updatedAt: Timestamp.now(),
      updatedBy: admin.uid,
    });
    return NextResponse.json({ ok: true, data: { status: b.status } });
  } catch (error) {
    return handleAuthError(error);
  }
}
