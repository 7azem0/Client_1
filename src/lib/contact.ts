// Customer-facing WhatsApp is deliberately separate from the manual payment
// wallet. InstaPay and Vodafone Cash continue to use 01149496290.
export const WHATSAPP_DISPLAY_NUMBER = "01025261642";
export const WHATSAPP_INTERNATIONAL_NUMBER = "201025261642";

export const MANUAL_PAYMENT_DISPLAY_NUMBER = "01149496290";
export const MANUAL_PAYMENT_INTERNATIONAL_NUMBER = "+201149496290";

export function whatsappUrl(message?: string): string {
  const url = `https://wa.me/${WHATSAPP_INTERNATIONAL_NUMBER}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}
