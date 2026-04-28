import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Camera, ScanFace, AlertCircle, Loader2 } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';

const Login = () => {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  
  const [status, setStatus] = useState('idle'); // idle, capturing, processing, success, error
  const [errorMsg, setErrorMsg] = useState('');

  const captureAndVerify = useCallback(async () => {
    setStatus('capturing');
    setErrorMsg('');
    
    // Simulate a brief capturing moment for UX
    await new Promise(r => setTimeout(r, 500));
    
    const imageSrc = webcamRef.current.getScreenshot();
    
    if (!imageSrc) {
      setStatus('error');
      setErrorMsg('Could not capture image. Ensure camera is ready.');
      return;
    }

    setStatus('processing');

    try {
      // Convert base64 to blob
      const res = await fetch(imageSrc);
      const blob = await res.blob();

      const formData = new FormData();
      formData.append('photo', blob, 'capture.jpg');

      const response = await api.post('/auth/face-login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        setStatus('success');
        login(response.data.user, response.data.token);
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg(error.response?.data?.message || 'Verification failed');
    }
  }, [webcamRef, navigate, login]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background blobs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/20 rounded-full blur-[100px]"
      />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={status === 'error' ? { x: [-10, 10, -10, 10, 0] } : { opacity: 1, y: 0 }}
        className="glass-dark p-8 rounded-3xl w-full max-w-md z-10 relative overflow-hidden"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-500/10 text-primary-500 mb-4">
            <ScanFace size={32} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Secure Access</h1>
          <p className="text-gray-400 mt-2 text-sm">Verify your identity to continue</p>
        </div>

        <div className="relative rounded-2xl overflow-hidden bg-black aspect-video mb-6 ring-1 ring-white/10 shadow-2xl">
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            className="w-full h-full object-cover"
            videoConstraints={{ facingMode: "user" }}
          />
          
          {/* Scanning Overlay Animation */}
          {(status === 'capturing' || status === 'processing') && (
            <div className="absolute inset-0 bg-primary-500/10 pointer-events-none">
              <div className="w-full h-1 bg-primary-500 shadow-[0_0_15px_rgba(59,130,246,1)] animate-scan" />
            </div>
          )}
        </div>

        {/* Status Indicator */}
        <div className="mb-6 h-6 flex justify-center items-center">
          {status === 'idle' && <span className="text-gray-400 text-sm flex items-center gap-2"><Camera size={14}/> Camera ready</span>}
          {status === 'capturing' && <span className="text-primary-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Capturing face...</span>}
          {status === 'processing' && <span className="text-primary-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Verifying identity...</span>}
          {status === 'success' && <span className="text-green-400 text-sm">Access granted. Redirecting...</span>}
          {status === 'error' && <span className="text-red-400 text-sm flex items-center gap-2"><AlertCircle size={14}/> {errorMsg}</span>}
        </div>

        <button
          onClick={captureAndVerify}
          disabled={status === 'capturing' || status === 'processing' || status === 'success'}
          className="w-full py-3 px-4 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {status === 'error' ? 'Retry Verification' : 'Verify & Login'}
        </button>

        <div className="mt-4 text-center">
          <a href="/setup" className="text-xs text-gray-500 hover:text-white transition-colors">First time setup? Register admin</a>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
