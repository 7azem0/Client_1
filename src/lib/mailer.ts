/**
 * Outbound email via SMTP (nodemailer).
 *
 * Configuration comes from env — see .env.example:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 *
 * When SMTP is not configured the system stays fully functional and
 * notifications are recorded as SIMULATED (demo mode), so the store
 * works out-of-the-box before credentials are added.
 */
import nodemailer from "nodemailer";

export type MailResult = "SENT" | "SIMULATED" | "FAILED" | "SKIPPED";

export function smtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendNotificationEmail(opts: {
  to: string;
  subject: string;
  body: string;
}): Promise<MailResult> {
  // No real address on the order → nothing to send to
  if (!opts.to || !EMAIL_RE.test(opts.to)) return "SKIPPED";

  // Credentials not (yet) added → demo mode
  if (!smtpConfigured()) return "SIMULATED";

  const port = Number(process.env.SMTP_PORT ?? 587);
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });

    await transporter.sendMail({
      from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
      to: opts.to,
      subject: opts.subject,
      text: opts.body,
      html: `<!doctype html>
<html lang="ar" dir="rtl"><body style="font-family:Tahoma,Arial,sans-serif;background:#FBF8F3;padding:24px;color:#171717">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #eee">
    <div style="font-size:22px;font-weight:900;color:#B8963E">الشيخ شعبان — رياض الصالحين</div>
    <h1 style="font-size:17px;margin:16px 0 8px">${escapeHtml(opts.subject)}</h1>
    <p style="font-size:14px;line-height:1.9;color:#444">${escapeHtml(opts.body)}</p>
    <hr style="border:none;border-top:1px solid #eee;margin:20px 0">
    <p style="font-size:12px;color:#999">الشيخ شعبان — رياض الصالحين · منذ 1995 · جلاليب رجالية، زي محجبات، هدايا حج وعمرة</p>
  </div>
</body></html>`,
    });
    return "SENT";
  } catch (err) {
    console.error(
      "[mail] send failed:",
      err instanceof Error ? err.message : err
    );
    return "FAILED";
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
