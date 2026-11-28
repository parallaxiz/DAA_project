import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './context/AuthContext.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { Navbar } from './components/common/Navbar.js';
import { Footer } from './components/common/Footer.js';
import { CookieBanner } from './components/common/CookieBanner.js';
import { SkipToContent } from './components/common/SkipToContent.js';

// Lazy-loaded code-split page routes
const LandingPage = lazy(() => import('./pages/LandingPage.js'));
const LoginPage = lazy(() => import('./pages/LoginPage.js'));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage.js'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage.js'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.js'));
const FindPoolPage = lazy(() => import('./pages/FindPoolPage.js'));
const CreatePoolPage = lazy(() => import('./pages/CreatePoolPage.js'));
const MyRidesPage = lazy(() => import('./pages/MyRidesPage.js'));
const ScheduleEditorPage = lazy(() => import('./pages/ScheduleEditorPage.js'));
const GateTrafficPage = lazy(() => import('./pages/GateTrafficPage.js'));
const AlgorithmLabPage = lazy(() => import('./pages/AlgorithmLabPage.js'));
const DemoPage = lazy(() => import('./pages/DemoPage.js'));
const ContactPage = lazy(() => import('./pages/ContactPage.js'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.js'));
const TermsPage = lazy(() => import('./pages/TermsPage.js'));
const AccessibilityPage = lazy(() => import('./pages/AccessibilityPage.js'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.js'));

const LoadingFallback: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-3">
    <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
    <span className="text-xs font-semibold text-brand-text-muted">Loading route...</span>
  </div>
);

export const App: React.FC = () => {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="flex flex-col min-h-screen bg-brand-background text-brand-text selection:bg-brand-primary selection:text-brand-text">
              <SkipToContent />
              <Navbar />

              <main id="main-content" className="flex-grow pt-16" tabIndex={-1}>
                <Suspense fallback={<LoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                    <Route path="/onboarding" element={<OnboardingPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/find-pool" element={<FindPoolPage />} />
                    <Route path="/create-pool" element={<CreatePoolPage />} />
                    <Route path="/my-rides" element={<MyRidesPage />} />
                    <Route path="/schedules" element={<ScheduleEditorPage />} />
                    <Route path="/traffic" element={<GateTrafficPage />} />
                    <Route path="/algo-lab" element={<AlgorithmLabPage />} />
                    <Route path="/algorithms" element={<Navigate to="/algo-lab" replace />} />
                    <Route path="/pools" element={<Navigate to="/find-pool" replace />} />
                    <Route path="/demo" element={<DemoPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/accessibility" element={<AccessibilityPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </main>

              <Footer />
              <CookieBanner />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
};

export default App;

