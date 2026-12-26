import "server-only";

import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  MAX_PAYMENT_PROOF_SIZE,
  PaymentProofError,
  isSafePaymentProofFileName,
  paymentProofExtension,
  validatePaymentProofBuffer,
  type PaymentProofMetadata,
} from "./payment-proof-core";

export * from "./payment-proof-core";

const configuredProofDir = process.env.PAYMENT_PROOF_DIR?.trim();
export const PAYMENT_PROOF_DIR = configuredProofDir
  ? path.resolve(configuredProofDir)
  : path.join(process.cwd(), "data", "payment-proofs");

const publicDir = path.join(process.cwd(), "public");
if (PAYMENT_PROOF_DIR === publicDir || PAYMENT_PROOF_DIR.startsWith(`${publicDir}${path.sep}`)) {
  throw new Error("PAYMENT_PROOF_DIR must not be inside the public directory");
}

export async function savePaymentProof(file: File): Promise<PaymentProofMetadata> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new PaymentProofError("No receipt file was provided");
  }
  if (file.size <= 0) throw new PaymentProofError("The receipt file is empty");
  if (file.size > MAX_PAYMENT_PROOF_SIZE) {
    throw new PaymentProofError("The receipt file is larger than 5 MB", 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = validatePaymentProofBuffer(buffer, file.type || "");
  const originalName = path.basename(file.name || "receipt")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .slice(0, 255) || "receipt";
  const fileName = `${randomUUID()}${paymentProofExtension(mimeType)}`;
  await fs.mkdir(PAYMENT_PROOF_DIR, { recursive: true });
  await fs.writeFile(path.join(PAYMENT_PROOF_DIR, fileName), buffer, { flag: "wx" });

  return { kind: "payment_proof", fileName, originalName, mimeType, size: buffer.length };
}

export async function discardPaymentProof(fileName: string): Promise<void> {
  if (!isSafePaymentProofFileName(fileName)) return;
  try {
    await fs.unlink(path.join(PAYMENT_PROOF_DIR, fileName));
  } catch {
    // Best-effort cleanup after a failed database write.
  }
}

export async function readPaymentProof(fileName: string): Promise<Buffer> {
  if (!isSafePaymentProofFileName(fileName)) {
    throw new PaymentProofError("Invalid receipt path", 404);
  }
  const directory = path.resolve(PAYMENT_PROOF_DIR);
  const absolute = path.resolve(directory, fileName);
  if (path.dirname(absolute) !== directory) throw new PaymentProofError("Invalid receipt path", 404);
  try {
    return await fs.readFile(absolute);
  } catch {
    throw new PaymentProofError("Receipt not found", 404);
  }
}
