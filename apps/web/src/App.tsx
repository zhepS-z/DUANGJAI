import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { ClickSparks } from './components/ClickSparks.tsx';
import { Layout } from './components/Layout.tsx';
import { Loading } from './components/Loading.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

const DeckPage = lazy(() => import('./pages/DeckPage.tsx').then((m) => ({ default: m.DeckPage })));

const TablePage = lazy(() => import('./pages/TablePage.tsx').then((m) => ({ default: m.TablePage })));

export function App() {
  const location = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      <ClickSparks />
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
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </Layout>
    </MotionConfig>
  );
}
