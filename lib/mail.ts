import "server-only";

import nodemailer from "nodemailer";
import { campaignEmail } from "@/lib/email-templates";
import { logger } from "@/lib/logger";
import { withRetry } from "@/lib/retry";

interface MailInput { to: string; subject: string; html: string }

function numericSetting(name: string, fallback: number, minimum: number, maximum: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? Math.floor(Math.min(maximum, Math.max(minimum, value))) : fallback;
}

function mailSettings() {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const password = process.env.SMTP_PASSWORD || process.env.EMAIL_PWD;
  const host = process.env.SMTP_HOST || (user?.toLowerCase().endsWith("@gmail.com") ? "smtp.gmail.com" : undefined);
  return { host, user, password };
}

export function mailConfigured() {
  const { host, user, password } = mailSettings();
  return Boolean(host && user && password);
}

export async function sendMail(input: MailInput) {
  if (!mailConfigured()) {
    logger.warn("mail.skipped", { reason: "smtp_not_configured", subject: input.subject, recipient: input.to });
    return false;
  }
  const { host, user, password } = mailSettings();
  const transport = nodemailer.createTransport({
    host,
    port: numericSetting("SMTP_PORT", 587, 1, 65_535),
    secure: process.env.SMTP_SECURE === "true",
    requireTLS: process.env.SMTP_REQUIRE_TLS !== "false",
    auth: { user, pass: password },
    connectionTimeout: numericSetting("SMTP_CONNECTION_TIMEOUT_MS", 10_000, 1_000, 120_000),
    greetingTimeout: numericSetting("SMTP_GREETING_TIMEOUT_MS", 10_000, 1_000, 120_000),
    socketTimeout: numericSetting("SMTP_SOCKET_TIMEOUT_MS", 20_000, 1_000, 300_000),
  });
  const attempts = numericSetting("EMAIL_RETRY_ATTEMPTS", 3, 1, 5);
  try {
    const result = await withRetry(
      () => transport.sendMail({ from: process.env.EMAIL_FROM || user, ...input }),
      {
        attempts,
        delayMs: numericSetting("EMAIL_RETRY_DELAY_MS", 500, 0, 30_000),
        shouldRetry: isRetryableMailError,
        onRetry: (error, nextAttempt) => logger.warn("mail.retrying", { subject: input.subject, recipient: input.to, nextAttempt, error: error instanceof Error ? error.message : String(error) }),
      },
    );
    logger.info("mail.sent", { subject: input.subject, recipient: input.to, messageId: result.messageId });
    return true;
  } catch (error) {
    logger.error("mail.failed", error, { subject: input.subject, recipient: input.to, attempts });
    throw error;
  } finally {
    transport.close();
  }
}

function isRetryableMailError(error: unknown) {
  const candidate = error as { code?: string; responseCode?: number };
  if (candidate.code === "EAUTH") return false;
  return !candidate.responseCode || candidate.responseCode < 500;
}

export function otpEmail(name: string, otp: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h2>Verify your Simsan account</h2><p>Hello ${name},</p><p>Your verification code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${otp}</p><p>This code expires in 15 minutes.</p></div>`;
}

export { campaignEmail };
