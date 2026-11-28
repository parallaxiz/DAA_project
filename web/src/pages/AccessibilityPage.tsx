import React from 'react';
import { Eye, CheckCircle2, ShieldCheck, Mail } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { siteConfig } from '../config/site.js';

export const AccessibilityPage: React.FC = () => {
  return (
    <>
      <SEO
        title="Accessibility Statement | CampusConnect"
        description="CampusConnect accessibility statement detailing WCAG 2.1 AA compliance, high-contrast color systems, keyboard navigation, and screen reader landmarks."
        canonicalPath="/accessibility"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
            WCAG 2.1 AA Compliance
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
            Accessibility Statement
          </h1>
          <p className="text-xs text-brand-text-muted mt-0.5">
            Last Updated: November 2026 &bull; Verified by axe-core test suite
          </p>
        </div>

        <div className="bg-brand-card p-6 rounded-md border border-brand-border space-y-5 text-xs text-brand-text leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-brand-text">1. Our Commitment to Universal Access</h2>
            <p className="text-brand-text-muted">
              CampusConnect is committed to ensuring that our carpool and transit synchronizer is accessible
              to all students, faculty, and visitors at VIT Pune, including those with visual, auditory,
              motor, or cognitive disabilities. We actively build to satisfy the Web Content Accessibility
              Guidelines (WCAG) 2.1 at Level AA.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-sm font-semibold text-brand-text">2. Key Accessibility Features Implemented</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-brand-surface rounded-md border border-brand-border space-y-1">
                <span className="font-semibold text-xs text-brand-text flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Color Contrast &ge; 4.5:1
                </span>
                <p className="text-[11px] text-brand-text-muted">
                  All text elements against brand tokens utilize high-contrast pairings (such as slate #0F172A on light surfaces and #FFFFFF on primary blue), guaranteeing high-contrast legibility.
                </p>
              </div>

              <div className="p-3 bg-brand-surface rounded-md border border-brand-border space-y-1">
                <span className="font-semibold text-xs text-brand-text flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Keyboard Navigability
                </span>
                <p className="text-[11px] text-brand-text-muted">
                  All interactive controls, modals, and drawers feature visible focus rings
                  (focus-visible:ring-2), escape key listeners, and logical tab sequences.
                </p>
              </div>

              <div className="p-3 bg-brand-surface rounded-md border border-brand-border space-y-1">
                <span className="font-semibold text-xs text-brand-text flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Semantic HTML &amp; Landmarks
                </span>
                <p className="text-[11px] text-brand-text-muted">
                  Built using native &lt;header&gt;, &lt;main&gt;, &lt;nav&gt;, &lt;footer&gt;, single
                  &lt;h1&gt; tags per page, and a prominent Skip-to-Content bypass link.
                </p>
              </div>

              <div className="p-3 bg-brand-surface rounded-md border border-brand-border space-y-1">
                <span className="font-semibold text-xs text-brand-text flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Prefers-Reduced-Motion
                </span>
                <p className="text-[11px] text-brand-text-muted">
                  Animations and transit transitions automatically yield to OS-level accessibility
                  preferences (@media (prefers-reduced-motion: reduce)).
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-brand-text">3. Continuous Auditing &amp; Feedback</h2>
            <p className="text-brand-text-muted">
              We run automated accessibility scans using axe-core and Lighthouse CI. If you experience any
              barriers or have suggestions, please contact maintainer Ved:
            </p>
            <div className="p-3 bg-brand-surface/40 rounded-xl border border-brand-border w-fit text-xs font-semibold">
              <a href={`mailto:${siteConfig.contactEmail}`} className="text-brand-primary hover:underline">
                {siteConfig.contactEmail}
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default AccessibilityPage;

