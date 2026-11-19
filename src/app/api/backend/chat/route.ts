import { CHAT_MAX_LENGTH } from "@/lib/constants";
import { backendPublicPost, clientIp, unwrap } from "@/lib/server/backend";
import { fail, invalid, ok } from "@/lib/server/respond";

/** POST /api/backend/chat  { message }  ->  { answer } (anonymous: no token or cookie reaches the backend). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > CHAT_MAX_LENGTH) return invalid("Invalid chat message");

  try {
    const response = await backendPublicPost<{ data?: { answer: string } }>("/chat", { message }, clientIp(request.headers));
    return ok(unwrap(response));
  } catch (error) {
    return fail(error);
  }
}
