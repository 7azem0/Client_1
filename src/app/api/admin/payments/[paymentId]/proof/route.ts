import { isAdminRequest } from "@/lib/auth/authorization";
import { getPaymentProof } from "@/lib/payments";
import {
  readPaymentProof,
  validatePaymentProofBuffer,
  PaymentProofError,
} from "@/lib/payment-proofs";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ paymentId: string }> }
) {
  if (!(await isAdminRequest(req))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { paymentId } = await ctx.params;
  try {
    const proof = await getPaymentProof(paymentId);
    if (!proof) return new Response("Not found", { status: 404 });
    const file = await readPaymentProof(proof.fileName);
    validatePaymentProofBuffer(file, proof.mimeType);
    const extension = proof.mimeType === "application/pdf"
      ? "pdf"
      : proof.mimeType === "image/png"
        ? "png"
        : proof.mimeType === "image/webp"
          ? "webp"
          : "jpg";
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": proof.mimeType,
        "Content-Disposition": `attachment; filename="payment-proof.${extension}"`,
        "Content-Length": String(file.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'",
      },
    });
  } catch (err) {
    if (err instanceof PaymentProofError) {
      return new Response("Not found", { status: err.status });
    }
    console.error("Admin proof download failed:", err);
    return new Response("Server error", { status: 500 });
  }
}
