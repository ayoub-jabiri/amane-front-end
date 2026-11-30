import { backendChatSchema } from "@/lib/schemas/backend";
import { chatRequestSchema } from "@/lib/schemas/chat";
import { backendPublicPost } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { route } from "@/lib/server/handler";

/** Above BACKEND_TIMEOUT_MS plus one cold-start retry; the backend call is what takes time. */
export const maxDuration = 30;

/** POST /api/backend/chat  { message }  ->  { answer } (anonymous: no token or cookie reaches the backend). */
export const POST = route({
  source: "json",
  schema: chatRequestSchema,
  run: async ({ message }, { ip }) =>
    (await backendPublicPost(backendEndpoints.chat, { message }, ip, backendChatSchema)).data,
});
