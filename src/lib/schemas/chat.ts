import { z } from "zod";
import { CHAT_MAX_LENGTH } from "@/lib/constants";

const INVALID = "Invalid chat message";

/** Body of `POST /api/backend/chat` (and of the backend's `POST /chat`). */
export const chatRequestSchema = z.object(
  {
    message: z
      .string({ error: INVALID })
      .trim()
      .min(1, { error: INVALID })
      .max(CHAT_MAX_LENGTH, { error: INVALID }),
  },
  { error: INVALID },
);

/** `data` of a successful chat answer: a non-blank string. */
export const chatAnswerSchema = z.object({
  answer: z.string().refine((answer) => answer.trim().length > 0, { error: "The chat response has no answer" }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatAnswer = z.infer<typeof chatAnswerSchema>;
