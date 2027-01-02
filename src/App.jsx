import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LoaderProvider } from '@/context/LoaderContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { UnsavedChangesProvider } from '@/context/UnsavedChangesContext';
import GlobalLoader from '@/components/shared/GlobalLoader';

// Lazy load pages to prevent Vite from fetching everything at once and overloading the dev tunnel
const JmsAuth = React.lazy(() => import('./pages/JmsAuth'));
const MetaConnect = React.lazy(() => import('./pages/MetaConnect'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const BrandSetup = React.lazy(() => import('./pages/BrandSetup'));
const ContentStudio = React.lazy(() => import('./pages/ContentStudio'));
const History = React.lazy(() => import('./pages/History'));
const Profile = React.lazy(() => import('./pages/Profile'));
const AutoReply = React.lazy(() => import('./pages/AutoReply'));
const AdCampaigns = React.lazy(() => import('./pages/AdCampaigns'));

// Only show PageLoader on subsequent route transitions (initial-preloader handles hard refresh seamlessly)
const PageLoader = () => {
  if (document.getElementById('initial-preloader')) return null;
  return <GlobalLoader text="Loading workspace..." />;
};

// Smoothly dismisses the initial HTML pre-loader once the first lazy route has mounted
const DismissPreloader = () => {
  useEffect(() => {
    const el = document.getElementById('initial-preloader');
    if (el) {
      el.style.opacity = '0';
      const timer = setTimeout(() => el.remove(), 220);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, []);
  return null;
};

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <TooltipProvider delayDuration={250}>
          <LoaderProvider>
            <ToastProvider>
              <UnsavedChangesProvider>
                <Router>
                  <Suspense fallback={<PageLoader />}>
                    <DismissPreloader />
                    <Routes>
                      <Route path="/" element={<Navigate to="/auth" replace />} />
                      <Route path="/auth" element={<JmsAuth />} />
                      <Route path="/meta-connect" element={<MetaConnect />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/brand-setup" element={<BrandSetup />} />
                      <Route path="/studio" element={<ContentStudio />} />
                      <Route path="/history" element={<History />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/auto-reply" element={<Navigate to="/auto-reply/settings" replace />} />
                      <Route path="/auto-reply/settings" element={<AutoReply section="settings" />} />
                      <Route path="/auto-reply/reply-history" element={<AutoReply section="comment-history" />} />
                      <Route path="/auto-reply/dm-history" element={<AutoReply section="dm-history" />} />
                      <Route path="/ad-campaigns" element={<Navigate to="/ad-campaigns/create" replace />} />
                      <Route path="/ad-campaigns/create" element={<AdCampaigns section="CREATE" />} />
                      <Route path="/ad-campaigns/history" element={<AdCampaigns section="HISTORY" />} />
                      <Route path="/ad-campaigns/performance" element={<AdCampaigns section="PERFORMANCE" />} />
                    </Routes>
                  </Suspense>
                </Router>
              </UnsavedChangesProvider>
            </ToastProvider>
          </LoaderProvider>
        </TooltipProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
