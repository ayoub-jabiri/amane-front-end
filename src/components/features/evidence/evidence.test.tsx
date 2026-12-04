import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EvidenceIntro } from "@/components/features/evidence/EvidenceIntro";
import { EvidenceUploader } from "@/components/features/evidence/EvidenceUploader";
import { ApiError } from "@/lib/api/client";
import { uploadEvidence } from "@/lib/api/evidence";
import { EVIDENCE_MAX_BYTES } from "@/lib/schemas/evidence";
import { fr } from "@/messages/fr";

vi.mock("@/lib/api/evidence", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/evidence")>()), uploadEvidence: vi.fn() }));
const upload = vi.mocked(uploadEvidence);

const t = fr.evidence;
const receipt = { reference_code: "EV-2026-K7M2QX", file_hash: "c".repeat(64), file_type: "image/png", file_size: 2048, recorded_at: "2026-12-07T10:00:00Z" };
const png = (name = "photo.png", size = 2048) => new File([new Uint8Array(size)], name, { type: "image/png" });
const input = () => screen.getByTestId("file-input") as HTMLInputElement;

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.clearAllMocks());

describe("EvidenceUploader", () => {
  it("accepts only photos and videos in the picker, with a camera shortcut", () => {
    render(<EvidenceUploader t={t} />);
    expect(input().accept).toContain("video/quicktime");
    expect(input().accept).toContain(".mov");
    expect(screen.getByRole("button", { name: t.upload.camera })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.upload.submit })).toBeNull();
  });

  it("refuses a wrong type or an oversized file on the spot, without uploading", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<EvidenceUploader t={t} />);

    await user.upload(input(), new File(["x"], "run.exe", { type: "application/x-msdownload" }));
    expect(screen.getByRole("alert").textContent).toBe(t.upload.errors.type);

    const huge = new File([new Uint8Array(1)], "big.mp4", { type: "video/mp4" });
    Object.defineProperty(huge, "size", { value: EVIDENCE_MAX_BYTES + 1 });
    await user.upload(input(), huge);
    expect(screen.getByRole("alert").textContent).toBe(t.upload.errors.tooLarge);
    expect(upload).not.toHaveBeenCalled();
  });

  it("previews the chosen photo, then uploads it with the optional fields and shows the receipt", async () => {
    upload.mockResolvedValue(receipt);
    const user = userEvent.setup();
    render(<EvidenceUploader t={t} />);

    await user.upload(input(), png());
    expect(screen.getByAltText(t.upload.previewImage).getAttribute("src")).toBe("blob:preview");
    expect(screen.getByTestId("file-name").textContent).toBe("photo.png");

    await user.selectOptions(screen.getByLabelText(t.upload.category), "cyber");
    await user.type(screen.getByLabelText(t.upload.description), "Message reçu");
    await user.click(screen.getByRole("button", { name: t.upload.submit }));

    await waitFor(() => expect(screen.getByText(receipt.reference_code)).toBeTruthy());
    expect(screen.getByText(receipt.file_hash)).toBeTruthy();
    const [sent] = upload.mock.calls[0];
    expect(sent).toMatchObject({ category: "cyber", description: "Message reçu" });
    expect(sent.file.name).toBe("photo.png");
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it("previews a video with controls", async () => {
    const user = userEvent.setup();
    render(<EvidenceUploader t={t} />);
    await user.upload(input(), new File([new Uint8Array(10)], "clip.mp4", { type: "video/mp4" }));
    const video = screen.getByLabelText(t.upload.previewVideo) as HTMLVideoElement;
    expect(video.tagName).toBe("VIDEO");
    expect(video.controls).toBe(true);
  });

  it("explains an upload failure and lets the visitor retry with the file still selected", async () => {
    upload.mockRejectedValueOnce(new ApiError("Too many", 429, 60, "rateLimited"));
    const user = userEvent.setup();
    render(<EvidenceUploader t={t} />);

    await user.upload(input(), png());
    await user.click(screen.getByRole("button", { name: t.upload.submit }));
    expect((await screen.findByRole("alert")).textContent).toBe(t.upload.errors.rateLimited);
    expect(screen.getByTestId("file-name").textContent).toBe("photo.png");
    expect((screen.getByRole("button", { name: t.upload.submit }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("copies the reference code and the fingerprint, and can record another proof", async () => {
    upload.mockResolvedValue(receipt);
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<EvidenceUploader t={t} />);

    await user.upload(input(), png());
    await user.click(screen.getByRole("button", { name: t.upload.submit }));
    await screen.findByText(receipt.reference_code);

    const copies = screen.getAllByRole("button", { name: t.receipt.copy });
    await user.click(copies[0]);
    await user.click(copies[1]);
    expect(writeText).toHaveBeenNthCalledWith(1, receipt.reference_code);
    expect(writeText).toHaveBeenNthCalledWith(2, receipt.file_hash);

    await user.click(screen.getByRole("button", { name: t.receipt.another }));
    expect(screen.getByTestId("dropzone")).toBeTruthy();
  });
});

describe("EvidenceIntro", () => {
  it("shows the safety guidance, the emergency numbers and the quick exit button", () => {
    render(<EvidenceIntro t={t} emergency={fr.community.emergency} common={fr.common} />);
    expect(screen.getByRole("heading", { name: t.safety.title })).toBeTruthy();
    for (const point of t.points) expect(screen.getByText(point)).toBeTruthy();
    expect(screen.getByRole("link", { name: fr.community.emergency.call19 }).getAttribute("href")).toBe("tel:19");
    expect(screen.getByRole("link", { name: fr.community.emergency.call177 }).getAttribute("href")).toBe("tel:177");
    expect(screen.getByRole("button", { name: new RegExp(fr.common.quickExit) })).toBeTruthy();
  });
});
