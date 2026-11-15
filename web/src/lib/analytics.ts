declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

const GA_ID = import.meta.env.VITE_GA_ID || '';
const GTM_ID = import.meta.env.VITE_GTM_ID || '';

export function isAnalyticsAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  const consent = localStorage.getItem('campusconnect_cookie_consent');
  if (!consent) return false;
  try {
    const parsed = JSON.parse(consent);
    return parsed.analytics === true;
  } catch {
    return false;
  }
}

export function initAnalytics(): void {
  if (typeof window === 'undefined') return;
  if (!isAnalyticsAllowed()) return;

  // Initialize GA4
  if (GA_ID && !window.gtag) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer?.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      anonymize_ip: true,
      send_page_view: true,
    });
  }

  // Initialize GTM
  if (GTM_ID) {
    const gtmScript = document.createElement('script');
    gtmScript.innerHTML = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${GTM_ID}');`;
    document.head.appendChild(gtmScript);
  }
}

/**
 * Log funnel and action events to both client GA/GTM and backend PostgreSQL analytics_events
 */
export async function trackEvent(name: string, props: Record<string, any> = {}): Promise<void> {
  // 1. Google Analytics dispatch if consent granted
  if (isAnalyticsAllowed() && window.gtag) {
    window.gtag('event', name, {
      ...props,
      anonymize_ip: true,
    });
  }

  // 2. Dispatch to backend PostgreSQL analytics_events
  try {
    await fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, props }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

