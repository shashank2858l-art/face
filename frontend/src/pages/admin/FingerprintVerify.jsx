import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Fingerprint, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { startAuthentication } from '@simplewebauthn/browser';
import useAuthStore from '../../store/useAuthStore';
import api from '../../services/api';

const FingerprintVerify = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const tempToken = useAuthStore((state) => state.tempToken);
  const login = useAuthStore((state) => state.login);
  
  const [status, setStatus] = useState('idle'); // idle, processing, success, error
  const [errorMsg, setErrorMsg] = useState('');

  if (!tempToken) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleVerify = async () => {
    setStatus('processing');
    setErrorMsg('');

    try {
      // 1. Get auth options from backend
      const optionsRes = await api.post('/admin/webauthn/login/start', {}, {
        headers: { 'Authorization': `Bearer ${tempToken}` }
      });
      
      const options = optionsRes.data;

      // 2. Pass options to browser WebAuthn API
      let asseResp;
      try {
        asseResp = await startAuthentication(options);
      } catch (err) {
        setStatus('error');
        setErrorMsg('Authentication cancelled or failed.');
        return;
      }

      // 3. Send response to backend for verification
      const verificationRes = await api.post('/admin/webauthn/login/finish', asseResp, {
        headers: { 'Authorization': `Bearer ${tempToken}` }
      });

      if (verificationRes.data.success) {
        setStatus('success');
        login(verificationRes.data.user, verificationRes.data.token);
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg(error.response?.data?.message || 'Verification failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-black text-white">
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-1/2 left-1/4 w-96 h-96 bg-primary-600/30 rounded-full blur-[120px] -translate-y-1/2"
      />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={status === 'error' ? { x: [-10, 10, -10, 10, 0] } : { opacity: 1, y: 0 }}
        className="glass-dark p-8 rounded-3xl w-full max-w-md z-10 relative overflow-hidden ring-1 ring-white/10 shadow-[0_0_40px_rgba(59,130,246,0.1)]"
      >
        <button 
          onClick={() => navigate(-1)} 
          className="absolute top-6 left-6 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="text-center mb-8 mt-2">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary-500/10 text-primary-400 mb-6 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
            <Fingerprint size={40} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Device Biometrics</h1>
          <p className="text-gray-400 mt-2 text-sm">Use your device's fingerprint or face scanner</p>
        </div>

        <div className="mb-8 h-8 flex justify-center items-center">
          {status === 'idle' && <span className="text-gray-400 text-sm text-center">Click below to start secure verification</span>}
          {status === 'processing' && <span className="text-primary-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={16}/> Waiting for device confirmation...</span>}
          {status === 'success' && <span className="text-green-400 text-sm">Identity verified. Redirecting...</span>}
          {status === 'error' && <span className="text-red-400 text-sm flex items-center justify-center gap-2 text-center leading-tight"><AlertCircle size={16} className="shrink-0"/> {errorMsg}</span>}
        </div>

        <button
          onClick={handleVerify}
          disabled={status === 'processing' || status === 'success'}
          className="w-full py-4 px-4 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
        >
          {status === 'error' ? 'Try Again' : 'Verify Identity'}
        </button>
      </motion.div>
    </div>
  );
};

export default FingerprintVerify;
