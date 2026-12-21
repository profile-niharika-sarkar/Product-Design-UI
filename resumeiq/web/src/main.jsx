import { Component, lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import './index.css';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { isConfigured } from './lib/supabase.js';
import { buttonClass, Empty, FeedbackProvider, Loading } from './components/ui.jsx';
import Shell from './components/Shell.jsx';
import { ForgotPassword, Login, ResetPassword, SignUp } from './pages/Auth.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const MasterResume = lazy(() => import('./pages/MasterResume.jsx'));
const CreateResume = lazy(() => import('./pages/CreateResume.jsx'));
const JobAnalyzer = lazy(() => import('./pages/JobAnalyzer.jsx'));
const AtsAnalysis = lazy(() => import('./pages/AtsAnalysis.jsx'));
const Applications = lazy(() => import('./pages/Applications.jsx'));
const Templates = lazy(() => import('./pages/Templates.jsx'));
const SettingsPage = lazy(() => import('./pages/Settings.jsx'));
const Editor = lazy(() => import('./pages/Editor.jsx'));
const Compare = lazy(() => import('./pages/Compare.jsx'));

function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  // Keyed by user so nothing from one account can linger on screen for the next.
  return user ? <Shell key={user.id} /> : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}
function GuestOnly() {
  const { user, loading } = useAuth();
  const { state } = useLocation();
  if (loading) return <Loading />;
  return user ? <Navigate to={state?.from ?? '/dashboard'} replace /> : <Outlet />;
}

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Empty title="This page stopped working" action={<button type="button" className={buttonClass()} onClick={() => window.location.reload()}>Reload</button>}>Reloading usually fixes it. Your saved work is safe.</Empty>;
  }
}

const page = (el) => <Suspense fallback={<Loading />}>{el}</Suspense>;
function App() {
  if (!isConfigured) {
    return <Empty title="ResumeIQ is not configured yet">Set VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and VITE_API_URL, then rebuild. The steps are in docs/DEPLOYMENT.md.</Empty>;
  }
  return (
    <AuthProvider>
      <FeedbackProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<Protected />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={page(<Dashboard />)} />
              <Route path="/master" element={page(<MasterResume />)} />
              <Route path="/create" element={page(<CreateResume />)} />
              <Route path="/jobs" element={page(<JobAnalyzer />)} />
              <Route path="/jobs/:id" element={page(<JobAnalyzer />)} />
              <Route path="/ats" element={page(<AtsAnalysis />)} />
              <Route path="/applications" element={page(<Applications />)} />
              <Route path="/templates" element={page(<Templates />)} />
              <Route path="/settings" element={page(<SettingsPage />)} />
              <Route path="/resumes/:id" element={page(<Editor />)} />
              <Route path="/compare" element={page(<Compare />)} />
              <Route path="*" element={<Empty title="This page does not exist" action={<Link className={buttonClass()} to="/dashboard">Go to the dashboard</Link>} />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FeedbackProvider>
    </AuthProvider>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><ErrorBoundary><App /></ErrorBoundary></StrictMode>);
