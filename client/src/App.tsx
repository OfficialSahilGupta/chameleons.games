import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { lazy, Suspense, useEffect } from 'react';
import CookieBanner from './components/CookieBanner';
import MobileNavbar from './components/MobileNavbar';
import GlobalMessages from './components/GlobalMessages';

// Lazy load components for better performance (code splitting)
const Login = lazy(() => import('./pages/Login'));
const Landing = lazy(() => import('./pages/Landing'));
const Lobby = lazy(() => import('./pages/Lobby'));
const Admin = lazy(() => import('./pages/Admin'));
const Room = lazy(() => import('./pages/Room'));
const About = lazy(() => import('./pages/About'));
const ChangeLog = lazy(() => import('./pages/ChangeLog'));
const Leaderboards = lazy(() => import('./pages/Leaderboards'));
const Profile = lazy(() => import('./pages/Profile'));
const Rules = lazy(() => import('./pages/Rules'));
const Support = lazy(() => import('./pages/Support'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

function App() {
  const { token, user } = useAuthStore();

  useEffect(() => {
    // Initialize theme. Default is dark if not set.
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <main>
        <Routes>
          <Route 
            path="/" 
            element={<Landing />} 
          />
          <Route path="/login" element={<Login />} />
          <Route 
            path="/lobby" 
            element={token ? <Lobby /> : <Login />} 
          />
          <Route 
            path="/admin" 
            element={token && user?.isAdmin ? <Admin /> : <Navigate to="/lobby" replace />} 
          />
          <Route 
            path="/room/:code" 
            element={<Room />} 
          />
          <Route path="/about" element={<About />} />
          <Route path="/changelog" element={<ChangeLog />} />
          <Route path="/leaderboards" element={<Leaderboards />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/support" element={<Support />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <CookieBanner />
        <MobileNavbar />
        <GlobalMessages />
      </main>
    </Suspense>
  );
}

export default App;
