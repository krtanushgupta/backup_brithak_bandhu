import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { BuilderDashboard } from './dashboards/BuilderDashboard';
import { ContractorDashboard } from './dashboards/ContractorDashboard';
import { WorkerDashboard } from './dashboards/WorkerDashboard';
import { AgnesHoverProvider } from './components/agnes';
import { BB_EASE } from './components/ui/MotionPrimitives';

function AppRouter() {
  const {
    isAuthenticated,
    firebaseUser,
    account,
    authReady,
    loadingAccount,
    activeRole,
    canSwitchDemoPersonas,
    authError,
    refreshAccount,
    logout,
  } = useAuth();

  if (!authReady || (firebaseUser && loadingAccount)) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#07070B] text-[#171717] dark:text-zinc-100 flex items-center justify-center p-6 transition-colors duration-150">
        <div className="bg-white dark:bg-[#0D0E14] border border-[#E7E5E4] dark:border-white/[0.1] rounded-xl px-7 py-5 flex flex-col items-center gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.6)]">
          <Loader2 className="w-5 h-5 animate-spin text-[#EA580C] dark:text-red-500" />
          <span className="text-sm font-semibold tracking-tight text-[#171717] dark:text-white">
            Brithak Bandhu
          </span>
          <span className="text-xs text-[#737373] dark:text-zinc-400">Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (isAuthenticated && !account && !canSwitchDemoPersonas && authError) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#07070B] text-[#171717] dark:text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#0D0E14] border border-rose-200 dark:border-red-500/35 rounded-xl p-7 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.6)]">
          <h2 className="font-display text-lg font-semibold text-[#171717] dark:text-white">
            Could not load your profile
          </h2>
          <p className="text-sm text-[#737373] dark:text-zinc-400 leading-relaxed">{authError}</p>
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void refreshAccount()}
              className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] dark:bg-red-600 dark:hover:bg-red-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg border border-[#E7E5E4] dark:border-white/[0.12] text-[#171717] dark:text-zinc-200 text-xs font-medium hover:bg-[#F5F5F4] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const viewKey = !isAuthenticated
    ? 'landing'
    : !account && !canSwitchDemoPersonas
      ? 'onboarding'
      : activeRole === 'builder'
        ? 'builder'
        : activeRole === 'contractor'
          ? 'contractor'
          : 'worker';

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={viewKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16, ease: BB_EASE }}
      >
        {viewKey === 'landing' ? (
          <LandingPage />
        ) : viewKey === 'onboarding' ? (
          <OnboardingPage />
        ) : viewKey === 'builder' ? (
          <BuilderDashboard />
        ) : viewKey === 'contractor' ? (
          <ContractorDashboard />
        ) : (
          <WorkerDashboard />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <ThemeProvider>
          <AgnesHoverProvider>
            <AuthProvider>
              <AppRouter />
            </AuthProvider>
          </AgnesHoverProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
