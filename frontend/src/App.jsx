import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/authStore';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CandidateDashboard from './pages/CandidateDashboard';
import ProfileBuilder from './pages/AIProfileBuilder';
import ProfilePreview from './pages/ProfilePreview';
import PublicProfile from './pages/PublicProfile';
import RecruiterDashboard from './pages/RecruiterDashboard';
import CandidateView from './pages/CandidateView';

function ProtectedRoute({ children, role }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (role && user && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { token, user, fetchMe } = useAuthStore();

  useEffect(() => {
    if (token && !user) fetchMe();
  }, [token, user, fetchMe]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={
        <ProtectedRoute role="candidate"><CandidateDashboard /></ProtectedRoute>
      } />
      <Route path="/build-profile" element={
        <ProtectedRoute role="candidate"><ProfileBuilder /></ProtectedRoute>
      } />
      <Route path="/profile/build" element={
        <ProtectedRoute role="candidate"><ProfileBuilder /></ProtectedRoute>
      } />
      <Route path="/profile/preview" element={
        <ProtectedRoute role="candidate"><ProfilePreview /></ProtectedRoute>
      } />
      <Route path="/profile/public/:token" element={<PublicProfile />} />
      <Route path="/recruiter" element={
        <ProtectedRoute role="recruiter"><RecruiterDashboard /></ProtectedRoute>
      } />
      <Route path="/recruiter/candidate/:id" element={
        <ProtectedRoute role="recruiter"><CandidateView /></ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
