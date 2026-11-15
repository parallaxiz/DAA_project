import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { hashIp, checkRateLimit } from '../services/spam.js';
import { sendAdminNotification } from '../services/email.js';
import getSupabaseAdmin from '../services/supabase.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid university or contact email is required'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
  // Honeypot field: must be blank/empty
  website: z.string().optional(),
  phone_hp: z.string().optional(),
  // Timestamp when the form was opened on client (for minimum fill time verification)
  form_opened_at: z.number().int().positive(),
});

/**
 * POST /api/contact
 * Spam-protected contact endpoint with honeypot + fill time + rate limiting + Resend notification
 */
router.post('/', async (req: Request, res: Response) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', details: parsed.error.format() });
  }

  const { name, email, message, website, phone_hp, form_opened_at } = parsed.data;

  // 1. Honeypot check: Bots fill hidden fields
  if (website || phone_hp) {
    console.warn('Spam trap triggered (honeypot field filled)');
    // Silently return success to confuse bot scripts without saving spam
    return res.json({ success: true, message: 'Message received' });
  }

  // 2. Minimum fill-time check: Human takes at least 2.5s (2500ms) to fill form
  const fillDurationMs = Date.now() - form_opened_at;
  if (fillDurationMs < 2500) {
    console.warn(`Spam trap triggered: submission too rapid (${fillDurationMs}ms < 2500ms)`);
    return res.status(429).json({ error: 'Submission submitted too quickly. Please take your time.' });
  }

  // 3. Per-IP-hash sliding window rate limit
  const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.ip || '127.0.0.1';
  const ipHash = hashIp(clientIp);
  const rateLimit = await checkRateLimit(ipHash, 5, 600); // Max 5 submissions per 10 mins

  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: 'Too many messages sent from this network. Please wait a few minutes before trying again.',
    });
  }

  const supabase = getSupabaseAdmin();
  let dbSaved = false;

  try {
    const { error: dbErr } = await supabase.from('contact_messages').insert({
      name,
      email,
      message,
      ip_hash: ipHash,
      notified: false,
    });

    if (!dbErr) dbSaved = true;
    else console.warn('Database contact_messages insert warning:', dbErr.message);

    // 4. Send email to admin via Resend (graceful fallback if not configured)
    const emailSent = await sendAdminNotification({
      subject: `New inquiry from ${name}`,
      senderName: name,
      senderEmail: email,
      message,
    });

    if (emailSent && dbSaved) {
      // Mark notified = true in DB
      await supabase
        .from('contact_messages')
        .update({ notified: true })
        .eq('ip_hash', ipHash)
        .eq('email', email);
    }

    res.json({
      success: true,
      message: 'Thank you for reaching out! Your message has been received.',
      notified: emailSent,
    });
  } catch (err: any) {
    console.error('Error handling contact form submission:', err);
    res.status(500).json({ error: 'Failed to process message', details: err.message });
  }
});

export default router;

