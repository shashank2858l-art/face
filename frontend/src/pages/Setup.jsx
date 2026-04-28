import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Camera, ScanFace, AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import api from '../services/api';

const Setup = () => {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  
  const [status, setStatus] = useState('idle'); // idle, capturing, processing, success, error
  const [errorMsg, setErrorMsg] = useState('');

  const captureAndRegister = useCallback(async () => {
    setStatus('capturing');
    setErrorMsg('');
    
    await new Promise(r => setTimeout(r, 500));
    
    const imageSrc = webcamRef.current.getScreenshot();
    
    if (!imageSrc) {
      setStatus('error');
      setErrorMsg('Could not capture image. Ensure camera is ready.');
      return;
    }

    setStatus('processing');

    try {
      const res = await fetch(imageSrc);
      const blob = await res.blob();

      const formData = new FormData();
      formData.append('photo', blob, 'initial_admin.jpg');

      const response = await api.post('/setup/register-first-admin', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        setStatus('success');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg(error.response?.data?.message || 'Registration failed');
    }
  }, [webcamRef, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px]"
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-dark p-8 rounded-3xl w-full max-w-md z-10 relative overflow-hidden"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-500/10 text-purple-500 mb-4">
            <ScanFace size={32} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">System Initialization</h1>
          <p className="text-gray-400 mt-2 text-sm">Register the primary administrator face.</p>
        </div>

        {status === 'success' ? (
          <div className="flex flex-col items-center justify-center py-12">
            <CheckCircle className="text-green-500 w-16 h-16 mb-4" />
            <h2 className="text-xl font-semibold">Admin Registered</h2>
            <p className="text-gray-400 mt-2 text-sm text-center">Your face has been securely stored.<br/>Redirecting to login...</p>
          </div>
        ) : (
          <>
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video mb-6 ring-1 ring-white/10 shadow-2xl">
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover"
                videoConstraints={{ facingMode: "user" }}
              />
              
              {(status === 'capturing' || status === 'processing') && (
                <div className="absolute inset-0 bg-purple-500/10 pointer-events-none">
                  <div className="w-full h-1 bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,1)] animate-scan" />
                </div>
              )}
            </div>

            <div className="mb-6 h-6 flex justify-center items-center">
              {status === 'idle' && <span className="text-gray-400 text-sm flex items-center gap-2"><Camera size={14}/> Camera ready</span>}
              {status === 'capturing' && <span className="text-purple-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Capturing face...</span>}
              {status === 'processing' && <span className="text-purple-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Registering with Luxand...</span>}
              {status === 'error' && <span className="text-red-400 text-sm flex items-center gap-2 text-center"><AlertCircle size={14}/> {errorMsg}</span>}
            </div>

            <button
              onClick={captureAndRegister}
              disabled={status === 'capturing' || status === 'processing'}
              className="w-full py-3 px-4 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {status === 'error' ? 'Retry Registration' : 'Register Admin Face'}
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default Setup;
