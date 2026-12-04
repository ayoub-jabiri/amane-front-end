import { unstable_rethrow } from "next/navigation";
import {
  backendEvidenceSchema,
  checkEvidenceFile,
  EVIDENCE_DESCRIPTION_MAX,
  EVIDENCE_MAX_BYTES,
  evidenceCategories,
} from "@/lib/schemas/evidence";
import { BackendError, backendRequest, clientIp } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { fail, invalid } from "@/lib/server/respond";

/** A 50 MB upload goes browser -> this server -> backend: give both legs time. */
export const maxDuration = 120;
const UPLOAD_TIMEOUT_MS = 100_000;
/** The file plus the multipart framing of the other fields. */
const MAX_REQUEST_BYTES = EVIDENCE_MAX_BYTES + 1024 * 1024;

/** The receipt belongs to the visitor alone: never cached by anything. */
const NO_STORE = { "Cache-Control": "no-store" } as const;

const tooLarge = () => Response.json({ success: false, message: "The file is too large (50 MB maximum)." }, { status: 413, headers: NO_STORE });

/**
 * POST /api/backend/evidences  (multipart: `file`, optional `category`, `description`) -> the tamper-proof receipt.
 * The browser's multipart body is checked (size, type, fields) and re-sent as `FormData` to the backend with the
 * visitor's IP: no `Content-Type` is forced, so fetch writes the multipart boundary itself.
 */
export async function POST(request: Request) {
  try {
    const declared = Number(request.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) return tooLarge();

    let incoming: FormData;
    try {
      incoming = await request.formData();
    } catch {
      return invalid("A multipart form with a file is required.");
    }

    const file = incoming.get("file");
    if (!(file instanceof File)) return invalid("A file is required.");
    const problem = checkEvidenceFile(file);
    if (problem === "tooLarge") return tooLarge();
    if (problem) return invalid(problem === "empty" ? "The file is empty." : "Only JPEG, PNG, WebP, MP4 and MOV files are accepted.");

    const category = incoming.get("category");
    const description = incoming.get("description");
    if (category !== null && (typeof category !== "string" || (category !== "" && !(evidenceCategories as readonly string[]).includes(category)))) {
      return invalid("Unknown category.");
    }
    if (description !== null && (typeof description !== "string" || description.length > EVIDENCE_DESCRIPTION_MAX)) {
      return invalid(`The description must be at most ${EVIDENCE_DESCRIPTION_MAX} characters.`);
    }

    // Only the declared fields are forwarded (the backend refuses any other).
    const outgoing = new FormData();
    outgoing.append("file", file, file.name);
    if (category) outgoing.append("category", category);
    if (description?.trim()) outgoing.append("description", description.trim());

    const reply = await backendRequest(backendEndpoints.publicEvidences, {
      method: "POST",
      body: outgoing,
      ip: clientIp(request.headers),
      timeoutMs: UPLOAD_TIMEOUT_MS,
      schema: backendEvidenceSchema,
    });
    return Response.json({ success: true, message: "OK", data: reply.data }, { status: 201, headers: NO_STORE });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof BackendError && error.status === 413) return tooLarge();
    return fail(error);
  }
}
