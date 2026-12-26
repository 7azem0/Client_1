import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

async function main() {
  const paymob = await import("../src/lib/paymob-core");
  const sample = {
    id: 192036465,
    pending: false,
    amount_cents: 100000,
    success: true,
    is_auth: false,
    is_capture: false,
    is_standalone_payment: true,
    is_voided: false,
    is_refunded: false,
    is_3d_secure: true,
    integration_id: 4097558,
    has_parent_transaction: false,
    order: { id: 217503754 },
    created_at: "2024-06-13T11:33:44.592345",
    currency: "EGP",
    source_data: { pan: "2346", sub_type: "MasterCard", type: "card" },
    owner: 302852,
    error_occured: false,
  };
  const expectedPayload =
    "1000002024-06-13T11:33:44.592345EGPfalsefalse1920364654097558truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue";
  assert.equal(paymob.paymobTransactionHmacPayload(sample), expectedPayload);

  const secret = "test-only-hmac-secret";
  const signature = createHmac("sha512", secret).update(expectedPayload).digest("hex");
  assert.equal(paymob.verifyPaymobTransactionHmac(sample, signature, secret), true);
  assert.equal(
    paymob.verifyPaymobTransactionHmac({ ...sample, amount_cents: 100001 }, signature, secret),
    false
  );
  assert.equal(paymob.verifyPaymobTransactionHmac(sample, null, secret), false);
  assert.equal(paymob.verifyPaymobTransactionHmac(sample, "not-a-signature", secret), false);

  const checkout = new URL(paymob.buildPaymobCheckoutUrl(
    {
      publicKey: "pk_test_public",
      checkoutBaseUrl: "https://eg.checkout.paymob.com/",
    },
    "csk_test_single_use"
  ));
  assert.equal(checkout.hostname, "eg.checkout.paymob.com");
  assert.equal(checkout.pathname, "/");
  assert.equal(checkout.searchParams.get("publicKey"), "pk_test_public");
  assert.equal(checkout.searchParams.get("clientSecret"), "csk_test_single_use");
  assert.equal(paymob.toInternationalPhone("01149496290"), "+201149496290");
  assert.equal(paymob.toPiasters("100.25"), 10025);

  const proofs = await import("../src/lib/payment-proof-core");
  const png = Buffer.from("89504e470d0a1a0a", "hex");
  assert.equal(proofs.validatePaymentProofBuffer(png, "image/png"), "image/png");
  assert.throws(() => proofs.validatePaymentProofBuffer(Buffer.from("not a png"), "image/png"), /content is not valid/);
  assert.throws(() => proofs.validatePaymentProofBuffer(png, "text/html"), /JPG, PNG, WebP, or PDF/);
  assert.equal(proofs.isSafePaymentProofFileName("123e4567-e89b-42d3-a456-426614174000.png"), true);
  assert.equal(proofs.isSafePaymentProofFileName("../outside.png"), false);
  assert.equal(proofs.isPaymentProofMetadata({
    kind: "payment_proof",
    fileName: "123e4567-e89b-42d3-a456-426614174000.png",
    originalName: "receipt.png",
    mimeType: "image/png",
    size: png.length,
  }), true);

  console.log("Payment helper tests passed");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
