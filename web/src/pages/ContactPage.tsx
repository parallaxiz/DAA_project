import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, MapPin, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { siteConfig } from '../config/site.js';
import { trackEvent } from '../lib/analytics.js';

const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid university or personal email'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
  website: z.string().optional(), // Honeypot trap
});

type ContactFormData = z.infer<typeof contactFormSchema>;

export const ContactPage: React.FC = () => {
  const [formOpenedAt] = useState<number>(() => Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
  });

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setSubmitSuccess(null);
    setSubmitError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          form_opened_at: formOpenedAt,
        }),
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        setSubmitSuccess(resData.message || 'Thank you! Your message has been delivered to Ved.');
        reset();
        trackEvent('contact_submitted');
      } else {
        setSubmitError(resData.error || 'Failed to deliver message.');
      }
    } catch (err: any) {
      setSubmitError(err.message || 'Network error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Contact Developer | CampusConnect"
        description="Contact Ved for inquiries, feedback, or academic questions regarding the CampusConnect real-time carpool and transit synchronizer at VIT Pune."
        canonicalPath="/contact"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
            Inquiries &amp; Academic Feedback
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
            Contact Project Maintainer
          </h1>
          <p className="text-xs text-brand-text-muted mt-0.5 max-w-2xl">
            Have questions about the DAA algorithmic implementation or suggestions for VIT Pune
            transit routing? Send a direct note to Ved.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Contact Details Card */}
          <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-text mb-3">Maintainer Information</h2>
              <div className="space-y-3 text-xs text-brand-text-muted">
                <div className="flex items-start space-x-2.5">
                  <Mail className="w-3.5 h-3.5 text-brand-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-brand-text block">Direct Email</span>
                    <a
                      href={`mailto:${siteConfig.contactEmail}`}
                      className="text-brand-primary hover:underline"
                    >
                      {siteConfig.contactEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-2.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-brand-text block">Campus Location</span>
                    <span>{siteConfig.address.full}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-brand-border text-[11px] text-brand-text-muted leading-relaxed">
              <strong className="text-brand-text block mb-1">Academic Project Notice:</strong>
              {siteConfig.academicDisclaimer}
            </div>
          </div>

          {/* Contact Form */}
          <div className="md:col-span-2 bg-brand-card p-5 rounded-md border border-brand-border">
            {submitSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-md text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                <span>{submitSuccess}</span>
              </div>
            )}

            {submitError && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-md text-red-800 dark:text-red-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              {/* Spam Honeypot: Hidden from human users via CSS */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website (Leave Blank)</label>
                <input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register('website')}
                />
              </div>

              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Your Full Name <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  aria-required="true"
                  {...register('name')}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs focus:ring-1 focus:ring-brand-primary min-h-[44px]"
                />
                {errors.name && (
                  <span className="text-brand-danger text-xs mt-1 block">{errors.name.message}</span>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Email Address <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-required="true"
                  {...register('email')}
                  placeholder="e.g. aarav@student.vit.edu"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs focus:ring-1 focus:ring-brand-primary min-h-[44px]"
                />
                {errors.email && (
                  <span className="text-brand-danger text-xs mt-1 block">{errors.email.message}</span>
                )}
              </div>

              <div>
                <label htmlFor="message" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Your Message or Feedback <span className="text-brand-danger">*</span>
                </label>
                <textarea
                  id="message"
                  rows={4}
                  aria-required="true"
                  {...register('message')}
                  placeholder="Write your inquiry, routing suggestion, or algorithm question..."
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs focus:ring-1 focus:ring-brand-primary"
                ></textarea>
                {errors.message && (
                  <span className="text-brand-danger text-xs mt-1 block">{errors.message.message}</span>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2 bg-brand-primary text-white font-medium rounded-md hover:bg-brand-primary-hover disabled:opacity-40 transition-colors flex items-center justify-center space-x-1.5 min-h-[44px] text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};

export default ContactPage;

