import nodemailer from "nodemailer";

interface ResetEmailInput {
  to: string;
  name: string;
  resetUrl: string;
  code: string;
}

export interface ResetEmailResult {
  delivered: boolean;
  provider: "resend" | "smtp" | "dev-preview";
  devPreviewUrl?: string;
  devCode?: string;
}

/**
 * Sends a password reset link and 6-digit code via Resend or SMTP when configured.
 * In development without an email provider configured, logs to server console and
 * returns a safe preview notice so local testing remains unblocked.
 */
export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
  code,
}: ResetEmailInput): Promise<ResetEmailResult> {
  const from = process.env.EMAIL_FROM || "Personal Wallet <noreply@example.com>";
  const subject = "Reset your Personal Wallet password";
  const text = [
    `Hi ${name},`,
    "",
    "We received a request to reset your Personal Wallet password.",
    `Your 6-digit verification code: ${code}`,
    `Or open this reset link (valid for 20 minutes): ${resetUrl}`,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="margin:0;padding:32px 16px;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;margin:0 auto;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background-color:#0b1120;padding:20px 28px;">
            <span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">Personal</span><span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#12d6a0;">Wallet</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 28px 24px;">
            <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#10b981;">
              PASSWORD RESET
            </p>
            <h1 style="margin:0 0 14px;font-size:21px;font-weight:700;color:#0f172a;line-height:1.3;">
              Reset your password
            </h1>
            <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
              Hi ${name}, we received a request to reset the password for your Personal Wallet account. Click the button below to choose a new one.
            </p>
            <p style="margin:0 0 20px;">
              <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background-color:#059669;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
                Reset password
              </a>
            </p>
            <p style="margin:0 0 22px;font-size:12.5px;color:#64748b;">
              This link expires in 20 minutes and can only be used once. Verification code: <strong style="color:#0f172a;letter-spacing:1px;">${code}</strong>
            </p>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 20px;" />
            <p style="margin:0 0 6px;font-size:12px;color:#64748b;">
              Button not working? Paste this link into your browser:
            </p>
            <p style="margin:0 0 18px;font-size:12px;line-height:1.5;word-break:break-all;">
              <a href="${resetUrl}" style="color:#059669;text-decoration:underline;">${resetUrl}</a>
            </p>
            <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
              If you didn&apos;t request a password reset, you can safely ignore this email &mdash; your password will remain unchanged.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f8fafc;padding:18px 28px;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:11.5px;color:#94a3b8;">
              &copy; ${new Date().getFullYear()} Personal Wallet. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend failed: ${body}`);
    }
    return { delivered: true, provider: "resend" };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({ from, to, subject, text, html });
    return { delivered: true, provider: "smtp" };
  }

  console.info(`[Dev Password Reset] To: ${to} | Code: ${code} | Link: ${resetUrl}`);

  if (process.env.NODE_ENV !== "production") {
    return {
      delivered: false,
      provider: "dev-preview",
      devPreviewUrl: resetUrl,
      devCode: code,
    };
  }

  throw new Error(
    "Email delivery is not configured. Set RESEND_API_KEY or SMTP credentials."
  );
}
