import React, { useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { Camera, ScanFace, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

const Settings = () => {
  const webcamRef = useRef(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, capturing, processing, success, error
  const [message, setMessage] = useState('');

  const captureAndReregister = async () => {
    setStatus('capturing');
    setMessage('');
    
    await new Promise(r => setTimeout(r, 500));
    const imageSrc = webcamRef.current?.getScreenshot();
    
    if (!imageSrc) {
      setStatus('error');
      setMessage('Could not capture image. Ensure camera is ready.');
      return;
    }

    setStatus('processing');

    try {
      const res = await fetch(imageSrc);
      const blob = await res.blob();

      const formData = new FormData();
      formData.append('photo', blob, 'admin_update.jpg');

      const response = await api.post('/admin/re-register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        setStatus('success');
        setMessage('Face successfully updated!');
        setTimeout(() => {
          setIsRegistering(false);
          setStatus('idle');
        }, 3000);
      }
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-gray-400 mt-1">Manage your account and security preferences.</p>
      </div>

      <div className="grid gap-8">
        {/* Profile Settings (Mock) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-8 rounded-2xl"
        >
          <h2 className="text-lg font-semibold mb-6">Profile Settings</h2>
          <div className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Display Name</label>
              <input 
                type="text" 
                defaultValue="Administrator"
                className="w-full bg-dark-800 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Email Address</label>
              <input 
                type="email" 
                defaultValue="admin@system.local"
                disabled
                className="w-full bg-dark-900 border border-white/5 rounded-xl px-4 py-3 text-gray-500 cursor-not-allowed"
              />
            </div>
            <button className="px-6 py-2.5 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-xl transition-colors">
              Save Changes
            </button>
          </div>
        </motion.div>

        {/* Security Settings (Actual) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-8 rounded-2xl"
        >
          <h2 className="text-lg font-semibold mb-2 text-white">Biometric Security</h2>
          <p className="text-sm text-gray-400 mb-6">Update the authorized facial profile for this administrator account.</p>

          {!isRegistering ? (
            <button 
              onClick={() => setIsRegistering(true)}
              className="flex items-center gap-3 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium rounded-xl transition-all"
            >
              <ScanFace size={20} className="text-primary-400" />
              Re-register Face Profile
            </button>
          ) : (
            <div className="bg-black/50 p-6 rounded-2xl border border-white/10 max-w-md">
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video mb-6">
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  className="w-full h-full object-cover"
                />
                {(status === 'capturing' || status === 'processing') && (
                  <div className="absolute inset-0 bg-primary-500/10">
                    <div className="w-full h-1 bg-primary-500 shadow-[0_0_15px_rgba(59,130,246,1)] animate-scan" />
                  </div>
                )}
              </div>

              {/* Status Message */}
              <div className="mb-6 h-6 flex justify-center items-center">
                {status === 'idle' && <span className="text-gray-400 text-sm flex items-center gap-2"><Camera size={14}/> Ready to capture</span>}
                {status === 'capturing' && <span className="text-primary-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Capturing...</span>}
                {status === 'processing' && <span className="text-primary-400 text-sm flex items-center gap-2"><Loader2 className="animate-spin" size={14}/> Updating Luxand profile...</span>}
                {status === 'success' && <span className="text-green-400 text-sm flex items-center gap-2"><CheckCircle size={14}/> {message}</span>}
                {status === 'error' && <span className="text-red-400 text-sm flex items-center gap-2"><AlertCircle size={14}/> {message}</span>}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setIsRegistering(false)}
                  disabled={status === 'processing'}
                  className="flex-1 py-2.5 px-4 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={captureAndReregister}
                  disabled={status === 'capturing' || status === 'processing' || status === 'success'}
                  className="flex-1 py-2.5 px-4 bg-primary-600 hover:bg-primary-500 text-white rounded-xl transition-colors disabled:opacity-50"
                >
                  {status === 'error' ? 'Retry' : 'Update Face'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Settings;
