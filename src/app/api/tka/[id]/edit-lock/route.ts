import { NextRequest, NextResponse } from "next/server";
import { gsRequest } from "@/libs/api/getsmart";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const lockToken =
    request.headers.get("x-tka-lock-token") ??
    request.nextUrl.searchParams.get("lockToken") ??
    undefined;
  const force = request.nextUrl.searchParams.get("force") === "true";

  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, message: "ID TKA tidak valid" },
      { status: 400 },
    );
  }
  if (lockToken && !UUID_RE.test(lockToken)) {
    return NextResponse.json(
      { success: false, message: "lockToken tidak valid" },
      { status: 400 },
    );
  }

  const params = new URLSearchParams();
  if (force) params.set("force", "true");
  if (lockToken) params.set("lockToken", lockToken);
  const query = params.toString();

  const result = await gsRequest<void>(
    `/tka/${id}/edit-lock${query ? `?${query}` : ""}`,
    {
      method: "DELETE",
      headers: lockToken ? { "X-TKA-Lock-Token": lockToken } : undefined,
    },
  );

  if (result.ok) {
    return NextResponse.json({ success: true });
  }

  return NextResponse.json(
    {
      success: false,
      message: result.message,
      errors: result.errors,
    },
    { status: result.status },
  );
}
