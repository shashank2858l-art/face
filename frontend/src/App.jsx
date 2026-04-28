import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Setup from './pages/Setup';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginStep1 from './pages/admin/LoginStep1';
import VerifyChoice from './pages/admin/VerifyChoice';
import FaceVerify from './pages/admin/FaceVerify';
import FingerprintVerify from './pages/admin/FingerprintVerify';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<Setup />} />
        
        {/* Admin Biometric Flow */}
        <Route path="/admin/login" element={<LoginStep1 />} />
        <Route path="/admin/verify-choice" element={<VerifyChoice />} />
        <Route path="/admin/verify-face" element={<FaceVerify />} />
        <Route path="/admin/verify-fingerprint" element={<FingerprintVerify />} />
        
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
