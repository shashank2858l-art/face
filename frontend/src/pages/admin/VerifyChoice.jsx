import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Fingerprint, ScanFace, ChevronRight, ShieldAlert } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import { browserSupportsWebAuthn, platformAuthenticatorIsAvailable } from '@simplewebauthn/browser';
import fpPromise from '@fingerprintjs/fingerprintjs';

const VerifyChoice = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const tempToken = useAuthStore((state) => state.tempToken);
  
  const [webAuthnSupported, setWebAuthnSupported] = useState(false);
  const [visitorId, setVisitorId] = useState('');
  const [loading, setLoading] = useState(true);

  // Expected from LoginStep1
  const faceRegistered = location.state?.faceRegistered || false;
  // hasWebAuthn could be used to know if the user registered a device before
  const hasWebAuthn = location.state?.hasWebAuthn || false;

  useEffect(() => {
    if (!tempToken) return;

    const checkSupport = async () => {
      // FingerprintJS for device intelligence
      const fp = await fpPromise.load();
      const result = await fp.get();
      setVisitorId(result.visitorId);

      // WebAuthn Support
      const isSupported = browserSupportsWebAuthn();
      let platformAuthAvailable = false;
      if (isSupported) {
        platformAuthAvailable = await platformAuthenticatorIsAvailable();
      }
      setWebAuthnSupported(isSupported && platformAuthAvailable);
      setLoading(false);
    };

    checkSupport();
  }, [tempToken]);

  if (!tempToken) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleChoice = (type) => {
    if (type === 'face') {
      navigate('/admin/verify-face', { state: { visitorId } });
    } else if (type === 'fingerprint') {
      navigate('/admin/verify-fingerprint', { state: { visitorId } });
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-black"><span className="text-white">Loading security modules...</span></div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-black text-white">
      {/* Animated background blobs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/30 rounded-full blur-[120px]"
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="z-10 w-full max-w-lg"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Choose Secure Verification</h1>
          <p className="text-gray-400">Select a biometric method to complete login</p>
        </div>

        <div className="space-y-4">
          {/* FINGERPRINT / DEVICE UNLOCK */}
          {webAuthnSupported ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleChoice('fingerprint')}
              className="w-full relative group glass-dark p-6 rounded-2xl border border-primary-500/30 hover:border-primary-500/60 transition-all shadow-[0_0_20px_rgba(59,130,246,0.15)] flex items-center justify-between overflow-hidden"
            >
              <div className="absolute inset-0 bg-primary-500/5 group-hover:bg-primary-500/10 transition-colors" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-14 h-14 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 group-hover:scale-110 transition-transform">
                  <Fingerprint size={28} />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-lg text-white">Device Biometrics</h3>
                  <p className="text-primary-300/80 text-sm">Touch ID, Face ID, or Windows Hello</p>
                  <span className="inline-block mt-1 px-2 py-0.5 bg-primary-500/20 text-primary-400 text-xs rounded-full border border-primary-500/30">Recommended</span>
                </div>
              </div>
              <ChevronRight className="text-gray-500 group-hover:text-primary-400 transition-colors relative z-10" />
            </motion.button>
          ) : (
            <div className="w-full glass-dark p-6 rounded-2xl border border-white/5 opacity-60 flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gray-800 flex items-center justify-center text-gray-500">
                <ShieldAlert size={28} />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-lg text-gray-400">Device Biometrics</h3>
                <p className="text-gray-500 text-sm">Not supported on this device/browser</p>
              </div>
            </div>
          )}

          {/* FACE VERIFICATION */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleChoice('face')}
            className="w-full relative group glass-dark p-6 rounded-2xl border border-white/10 hover:border-white/30 transition-all flex items-center justify-between overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-gray-300 group-hover:scale-110 transition-transform">
                <ScanFace size={28} />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-lg text-white">Face Verification</h3>
                <p className="text-gray-400 text-sm">Use webcam and Luxand.Cloud AI</p>
                {!faceRegistered && (
                  <span className="inline-block mt-1 px-2 py-0.5 bg-yellow-500/20 text-yellow-500 text-xs rounded-full border border-yellow-500/30">Not Setup Yet</span>
                )}
              </div>
            </div>
            <ChevronRight className="text-gray-500 group-hover:text-white transition-colors relative z-10" />
          </motion.button>
        </div>

      </motion.div>
    </div>
  );
};

export default VerifyChoice;
