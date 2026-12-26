export const MAX_PAYMENT_PROOF_SIZE = 5 * 1024 * 1024;

export type PaymentProofMimeType = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export type PaymentProofMetadata = {
  kind: "payment_proof";
  fileName: string;
  originalName: string;
  mimeType: PaymentProofMimeType;
  size: number;
};

export class PaymentProofError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "PaymentProofError";
    this.status = status;
  }
}

const EXTENSIONS: Record<PaymentProofMimeType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export function paymentProofExtension(mimeType: PaymentProofMimeType): string {
  return EXTENSIONS[mimeType];
}

export function normalizePaymentProofMimeType(value: string): PaymentProofMimeType | null {
  const mime = value.toLowerCase().split(";", 1)[0].trim();
  if (mime === "image/jpg") return "image/jpeg";
  return mime === "image/jpeg" || mime === "image/png" || mime === "image/webp" || mime === "application/pdf"
    ? mime
    : null;
}

export function isSafePaymentProofFileName(fileName: string): boolean {
  return typeof fileName === "string" &&
    !fileName.includes("/") &&
    !fileName.includes("\\") &&
    /^[a-f0-9-]+\.(jpg|png|webp|pdf)$/i.test(fileName);
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hasValidMagic(buffer: Uint8Array, mimeType: PaymentProofMimeType): boolean {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return buffer.length >= 8 && hex(buffer.subarray(0, 8)) === "89504e470d0a1a0a";
  }
  if (mimeType === "image/webp") {
    return buffer.length >= 12 && ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP";
  }
  return buffer.length >= 5 && ascii(buffer, 0, 5) === "%PDF-";
}

export function validatePaymentProofBuffer(
  buffer: Uint8Array,
  suppliedMimeType: string
): PaymentProofMimeType {
  if (buffer.length === 0) throw new PaymentProofError("The receipt file is empty");
  if (buffer.length > MAX_PAYMENT_PROOF_SIZE) {
    throw new PaymentProofError("The receipt file is larger than 5 MB", 413);
  }
  const mimeType = normalizePaymentProofMimeType(suppliedMimeType);
  if (!mimeType) throw new PaymentProofError("Please upload a JPG, PNG, WebP, or PDF receipt");
  if (!hasValidMagic(buffer, mimeType)) {
    throw new PaymentProofError("The receipt file content is not valid");
  }
  return mimeType;
}

export function isPaymentProofMetadata(value: unknown): value is PaymentProofMetadata {
  if (typeof value !== "object" || value === null) return false;
  const metadata = value as Record<string, unknown>;
  return (
    metadata.kind === "payment_proof" &&
    typeof metadata.fileName === "string" &&
    isSafePaymentProofFileName(metadata.fileName) &&
    typeof metadata.originalName === "string" &&
    typeof metadata.mimeType === "string" &&
    normalizePaymentProofMimeType(metadata.mimeType) === metadata.mimeType &&
    typeof metadata.size === "number" &&
    metadata.size > 0 &&
    metadata.size <= MAX_PAYMENT_PROOF_SIZE
  );
}
