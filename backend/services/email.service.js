import nodemailer from "nodemailer";

class EmailService {
  static getTransporter() {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user,
        pass
      }
    });
  }

  static isConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  }

  static async sendMail({ to, subject, html, text }) {
    const transporter = this.getTransporter();
    const from = process.env.EMAIL_FROM || '"Secure Realtime Chat" <noreply@example.com>';

    if (!transporter) {
      console.warn("⚠️ [EmailService] SMTP credentials not configured (SMTP_HOST/SMTP_USER/SMTP_PASS). Falling back to console logging.");
      console.log(`
============================================================
📧 EMAIL DISPATCH (DEV CONSOLE FALLBACK)
------------------------------------------------------------
From:    ${from}
To:      ${to}
Subject: ${subject}
Text:    ${text || "(HTML only)"}
============================================================
      `);
      return { messageId: "dev-console-fallback" };
    }

    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html,
        text
      });
      console.log(`✉️ [EmailService] Email sent successfully to ${to} (MessageId: ${info.messageId})`);
      return info;
    } catch (error) {
      console.error(`💥 [EmailService] Failed to send email via SMTP to ${to}:`, error.message);
      throw error;
    }
  }

  static async sendVerificationEmail(name, email, link) {
    const subject = "Verify Your Email Address - Secure Chat App";
    const text = `Hello ${name},\n\nPlease verify your email address by opening the following link:\n${link}\n\nThis link will expire in 24 hours.`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <h2 style="color: #4f46e5; margin-bottom: 16px;">Verify Your Email Address</h2>
        <p style="color: #334155; font-size: 15px; line-height: 1.6;">Hello <strong>${name}</strong>,</p>
        <p style="color: #334155; font-size: 15px; line-height: 1.6;">We received a request to verify or update your email address on <strong>Secure Realtime Chat</strong>. Click the button below to confirm:</p>
        <div style="margin: 28px 0; text-align: center;">
          <a href="${link}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px; display: inline-block;">Verify Email Address</a>
        </div>
        <p style="color: #64748b; font-size: 13px; line-height: 1.5;">If the button above does not work, copy and paste this link into your browser:<br/><a href="${link}" style="color: #4f46e5; word-break: break-all;">${link}</a></p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">If you did not request this change, you can safely ignore this email.</p>
      </div>
    `;

    return this.sendMail({
      to: email,
      subject,
      text,
      html
    });
  }
}

export { EmailService };
