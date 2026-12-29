import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { ClickSparks } from './components/ClickSparks.tsx';
import { ComingSoonDialog, FeatureGate } from './components/ComingSoon.tsx';
import { Layout } from './components/Layout.tsx';
import { Loading } from './components/Loading.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { useProfile } from './state/profile.ts';

const DeckPage = lazy(() => import('./pages/DeckPage.tsx').then((m) => ({ default: m.DeckPage })));

const TablePage = lazy(() => import('./pages/TablePage.tsx').then((m) => ({ default: m.TablePage })));
const ReadingPage = lazy(() => import('./pages/ReadingPage.tsx').then((m) => ({ default: m.ReadingPage })));
const LoveRedirect = lazy(() => import('./pages/ReadingPage.tsx').then((m) => ({ default: m.LoveRedirect })));
const ResultPage = lazy(() => import('./pages/ResultPage.tsx').then((m) => ({ default: m.ResultPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPages.tsx').then((m) => ({ default: m.HistoryPage })));
const SavedReadingPage = lazy(() => import('./pages/HistoryPages.tsx').then((m) => ({ default: m.SavedReadingPage })));
const SharedPage = lazy(() => import('./pages/HistoryPages.tsx').then((m) => ({ default: m.SharedPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage.tsx').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage })));
const MbtiPage = lazy(() => import('./pages/MbtiPages.tsx').then((m) => ({ default: m.MbtiPage })));
const MbtiTypePage = lazy(() => import('./pages/MbtiPages.tsx').then((m) => ({ default: m.MbtiTypePage })));
const WhatIfPage = lazy(() => import('./pages/WhatIfPage.tsx').then((m) => ({ default: m.WhatIfPage })));

export function App() {
  const location = useLocation();
  useEffect(() => { void useProfile.getState().load(); }, []);
  return (
    <MotionConfig reducedMotion="user">
      <ClickSparks />
      <ComingSoonDialog />
      <Layout>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Suspense fallback={<Loading />}>
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/deck" element={<DeckPage />} />
                <Route path="/reading/table" element={<TablePage />} />
                <Route path="/reading" element={<ReadingPage />} />
                <Route path="/reading/love" element={<FeatureGate feature="relationship"><LoveRedirect /></FeatureGate>} />
                <Route path="/result" element={<ResultPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/history/:id" element={<SavedReadingPage />} />
                <Route path="/share/:token" element={<SharedPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/mbti" element={<FeatureGate feature="mbti"><MbtiPage /></FeatureGate>} />
                <Route path="/mbti/:type" element={<FeatureGate feature="mbti"><MbtiTypePage /></FeatureGate>} />
                <Route path="/what-if" element={<FeatureGate feature="whatIf"><WhatIfPage /></FeatureGate>} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </Layout>
    </MotionConfig>
  );
}
