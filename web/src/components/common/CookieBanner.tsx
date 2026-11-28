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
      className="fixed bottom-4 left-4 right-4 md:left-8 md:max-w-lg z-50 bg-brand-card p-5 rounded-lg shadow-md border border-brand-border text-brand-text"
    >
      <div className="flex items-start space-x-3">
        <Cookie className="w-5 h-5 text-brand-text-muted flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-brand-text mb-1">
            Privacy &amp; Cookie Consent
          </h2>
          <p className="text-xs text-brand-text-muted leading-relaxed mb-3">
            CampusConnect uses strictly essential local storage for authentication, plus optional
            anonymized analytics to optimize transit corridors. No personal data is ever sold.
          </p>

          {showCustomize && (
            <div className="bg-brand-surface p-2.5 rounded-md mb-3 space-y-2 border border-brand-border text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-brand-text">Essential Storage</span>
                <span className="text-[11px] text-brand-text-muted">Required</span>
              </div>
              <div className="flex items-center justify-between">
                <label htmlFor="analytics-consent" className="font-medium text-brand-text cursor-pointer">
                  Anonymized Analytics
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
                  className="px-3.5 py-1.5 bg-brand-primary text-white text-xs font-medium rounded-md hover:bg-brand-primary-hover transition-colors min-h-[44px]"
                >
                  Accept All
                </button>
                <button
                  onClick={handleRejectAll}
                  className="px-3.5 py-1.5 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border transition-colors min-h-[44px]"
                >
                  Essential Only
                </button>
                <button
                  onClick={() => setShowCustomize(true)}
                  className="text-xs text-brand-text-muted hover:text-brand-text px-2 py-1 min-h-[44px] flex items-center"
                >
                  Customize
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleSaveCustom}
                  className="px-3.5 py-1.5 bg-brand-primary text-white text-xs font-medium rounded-md hover:bg-brand-primary-hover transition-colors min-h-[44px]"
                >
                  Save Preferences
                </button>
                <button
                  onClick={() => setShowCustomize(false)}
                  className="px-3 py-1.5 text-xs text-brand-text-muted hover:text-brand-text min-h-[44px]"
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

