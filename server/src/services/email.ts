import { Resend } from 'resend';
import env from '../config/env.js';

let resendInstance: Resend | null = null;

if (env.RESEND_API_KEY) {
  resendInstance = new Resend(env.RESEND_API_KEY);
}

export interface SendAdminNotificationOptions {
  subject: string;
  senderName: string;
  senderEmail: string;
  message: string;
}

export async function sendAdminNotification(
  opts: SendAdminNotificationOptions
): Promise<boolean> {
  if (!resendInstance || !env.RESEND_API_KEY) {
    console.warn(
      `[Email Warning] RESEND_API_KEY is not configured. Gracefully skipping email dispatch for message from ${opts.senderEmail}.`
    );
    return false;
  }

  try {
    const { error } = await resendInstance.emails.send({
      from: 'CampusConnect <notifications@resend.dev>',
      to: [env.ADMIN_EMAIL],
      subject: `[CampusConnect] ${opts.subject}`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #1F2040;">
          <h2 style="color: #9FA0FF;">New CampusConnect Contact Message</h2>
          <p><strong>From:</strong> ${opts.senderName} (${opts.senderEmail})</p>
          <p><strong>Subject:</strong> ${opts.subject}</p>
          <div style="background: #FFF3E3; padding: 15px; border-radius: 8px; margin-top: 15px;">
            <p style="white-space: pre-wrap; margin: 0;">${opts.message}</p>
          </div>
          <hr style="border: none; border-top: 1px solid #D5E8E6; margin-top: 25px;" />
          <p style="font-size: 12px; color: #54567A;">
            CampusConnect • VIT Pune Academic Project • Designed by Ved
          </p>
        </div>
      `,
    });

    if (error) {
      console.error('Failed to send email via Resend:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Unexpected error sending email:', err);
    return false;
  }
}

