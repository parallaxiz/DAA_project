import React from 'react';
import { Shield, AlertTriangle, Mail } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { siteConfig } from '../config/site.js';

export const PrivacyPage: React.FC = () => {
  return (
    <>
      <SEO
        title="Privacy Policy | CampusConnect"
        description="Privacy policy for CampusConnect by Ved at VIT Pune. Details what data is collected, location handling, retention periods, and user deletion rights."
        canonicalPath="/privacy"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
            Legal &amp; Privacy Transparency
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
            Privacy Policy
          </h1>
          <p className="text-xs text-brand-text-muted mt-0.5">
            Effective Date: November 2026 &bull; Maintained by {siteConfig.legalEntity}
          </p>
        </div>

        {/* Visible Non-Lawyer Reviewed Alert */}
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-md flex items-start space-x-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-brand-text space-y-0.5">
            <span className="font-semibold block">Academic Disclaimer &amp; Legal Notice:</span>
            <p className="text-brand-text-muted">
              This document is prepared by student developer <strong>{siteConfig.legalEntity}</strong> for the
              Design and Analysis of Algorithms course at VIT Pune. <em>These terms are not reviewed by an attorney.</em>{' '}
              CampusConnect is strictly an educational student project and not a commercial transportation
              or ridesharing enterprise.
            </p>
          </div>
        </div>

        <div className="bg-brand-card p-6 rounded-md border border-brand-border space-y-5 text-xs text-brand-text leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-brand-text">1. Information We Collect</h2>
            <p className="text-brand-text-muted">
              CampusConnect operates with data minimization principles. We collect only what is strictly
              necessary to demonstrate carpool matching algorithms:
            </p>
            <ul className="list-disc list-inside space-y-1 text-brand-text-muted pl-2">
              <li>
                <strong>Google Account Profile:</strong> Your name, email address, and avatar URL provided via
                Google OAuth 2.0.
              </li>
              <li>
                <strong>Academic Department:</strong> Declared department (e.g. Computer Engineering, IT) to assist
                peers in finding departmental commute partners.
              </li>
              <li>
                <strong>Commuter Schedules:</strong> Weekly timetable intervals (start and end times) used by
                Algorithm B (Greedy Interval Scheduling) to find overlapping free hours.
              </li>
              <li>
                <strong>Geographic Coordinates:</strong> Suburb origin and optional browser GPS pings used solely
                by Algorithm A (D&amp;C Closest Pair) and Algorithm E (Held-Karp Route Sequencing).
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-brand-text">2. How Coordinates &amp; Location Data Are Handled</h2>
            <p className="text-brand-text-muted">
              Location data is sensitive. CampusConnect enforces strict privacy controls:
            </p>
            <ul className="list-disc list-inside space-y-1 text-brand-text-muted pl-2">
              <li>
                Browser live location sharing is <strong>opt-in only</strong>. You must explicitly confirm before
                any GPS coordinates are transmitted.
              </li>
              <li>You can toggle live location sharing OFF at any time via the map controls.</li>
              <li>
                GPS updates stop immediately when you sign out or when your browser tab becomes hidden.
              </li>
              <li>
                Non-matched peers view only approximate neighborhood centroids (e.g. "Kothrud", "Kharadi"),
                never high-precision home addresses.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-brand-text">3. Data Retention &amp; Automatic Cleanup</h2>
            <p className="text-brand-text-muted">
              Live location coordinates stored in PostgreSQL are ephemeral. Rows older than 30 minutes
              are automatically purged via scheduled serverless cron routes. Demo seed records are isolated
              with a dedicated <code className="text-xs bg-brand-surface px-1 py-0.5 rounded">is_simulated = true</code> flag.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-brand-text">4. Right to Deletion &amp; Contact</h2>
            <p className="text-brand-text-muted">
              You maintain full ownership of your data. You may request total erasure of your profile, vehicle
              records, and schedule data at any time by emailing the maintainer:
            </p>
            <div className="p-3 bg-brand-surface/40 rounded-xl border border-brand-border w-fit text-xs font-semibold">
              <a href={`mailto:${siteConfig.contactEmail}`} className="text-brand-primary hover:underline">
                {siteConfig.contactEmail}
              </a>{' '}
              &bull; VIT Pune Kondhwa Campus
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default PrivacyPage;

