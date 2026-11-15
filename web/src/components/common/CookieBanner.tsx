import React, { useState, useEffect } from 'react';
import { Cookie, Shield, Check, X } from 'lucide-react';
import { initAnalytics } from '../../lib/analytics.js';

export const CookieBanner: React.FC = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    const consent = localStorage.getItem('campusconnect_cookie_consent');
    if (!consent) {
      setShowBanner(true);
    } else {
      initAnalytics();
    }
  }, []);

  const saveConsent = (analytics: boolean) => {
    const preferences = {
      essential: true,
      analytics,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem('campusconnect_cookie_consent', JSON.stringify(preferences));
    setShowBanner(false);
    if (analytics) {
      initAnalytics();
    }
  };

  const handleAcceptAll = () => saveConsent(true);
  const handleRejectAll = () => saveConsent(false);
  const handleSaveCustom = () => saveConsent(analyticsEnabled);

  if (!showBanner) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and Privacy Consent"
      className="fixed bottom-4 left-4 right-4 md:left-8 md:max-w-xl z-50 bg-brand-card/95 backdrop-blur-md p-6 rounded-2xl shadow-2xl border border-brand-border animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-start space-x-3">
        <Cookie className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h2 className="text-base font-bold text-brand-text mb-1">
            Privacy &amp; Cookie Consent
          </h2>
          <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
            CampusConnect uses strictly essential local storage for authentication and UI preferences,
            plus optional privacy-friendly anonymous analytics (GA4/GTM) to optimize university transit
            routes. We never track or sell personal data.
          </p>

          {showCustomize && (
            <div className="bg-brand-surface/30 p-3 rounded-lg mb-4 space-y-2 border border-brand-border text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-brand-text">Essential Cookies</span>
                <span className="text-brand-text-muted">Always Active</span>
              </div>
              <div className="flex items-center justify-between">
                <label htmlFor="analytics-consent" className="font-semibold text-brand-text cursor-pointer">
                  Anonymized Analytics (GA4 / GTM)
                </label>
                <input
                  id="analytics-consent"
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!showCustomize ? (
              <>
                <button
                  onClick={handleAcceptAll}
                  className="px-4 py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-lg shadow hover:bg-brand-primary-hover transition-colors min-h-[44px]"
                >
                  Accept All
                </button>
                <button
                  onClick={handleRejectAll}
                  className="px-4 py-2 bg-brand-surface/60 text-brand-text text-xs font-semibold rounded-lg hover:bg-brand-surface transition-colors min-h-[44px]"
                >
                  Essential Only
                </button>
                <button
                  onClick={() => setShowCustomize(true)}
                  className="text-xs text-brand-text-muted hover:text-brand-text underline px-2 py-1 min-h-[44px] flex items-center"
                >
                  Customize
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleSaveCustom}
                  className="px-4 py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-lg shadow hover:bg-brand-primary-hover transition-colors min-h-[44px]"
                >
                  Save Preferences
                </button>
                <button
                  onClick={() => setShowCustomize(false)}
                  className="px-3 py-2 text-xs text-brand-text-muted hover:text-brand-text min-h-[44px]"
                >
                  Back
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;

