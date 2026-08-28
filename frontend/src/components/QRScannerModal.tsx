import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { api } from '../api/client';
import { QRPaymentSession, Payment } from '../types';
import {
  Camera,
  QrCode,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  IndianRupee,
  User,
  Calendar,
  Sparkles,
} from 'lucide-react';

interface QRScannerModalProps {
  isOpen?: boolean;
  onClose: () => void;
  onPaymentSuccess?: (payment: Payment) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({ onClose, onPaymentSuccess }) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'manual'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [manualToken, setManualToken] = useState<string>('');
  const [sessionData, setSessionData] = useState<QRPaymentSession | null>(null);
  const [completedPayment, setCompletedPayment] = useState<Payment | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play();
        requestAnimationFrame(tick);
      }
    } catch (err: any) {
      console.warn('Camera initiation failed:', err);
      setCameraError(
        'Unable to access camera. Please allow camera permissions or use manual code entry.'
      );
      setActiveTab('manual');
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  // Frame processing loop for QR detection
  const tick = () => {
    if (
      videoRef.current &&
      videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
      canvasRef.current &&
      isScanning
    ) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.height = videoRef.current.videoHeight;
        canvas.width = videoRef.current.videoWidth;
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code && code.data) {
          handleTokenDetected(code.data);
          return;
        }
      }
    }
    if (isScanning && activeTab === 'camera') {
      animationFrameRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    if (activeTab === 'camera' && !sessionData && !completedPayment) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [activeTab, sessionData, completedPayment]);

  // Handle Token Inspection
  const handleTokenDetected = async (rawToken: string) => {
    let cleanToken = rawToken.trim();
    // In case QR data was formatted as JSON or URL
    if (cleanToken.startsWith('{')) {
      try {
        const parsed = JSON.parse(cleanToken);
        if (parsed.token) cleanToken = parsed.token;
      } catch (e) {}
    }

    setIsScanning(false);
    setIsLoadingSession(true);
    setErrorMessage(null);
    stopCamera();

    try {
      const res = await api.verifyQRPaymentSession(cleanToken);
      setSessionData(res.session);
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid or expired QR code.');
      setIsScanning(true);
    } finally {
      setIsLoadingSession(false);
    }
  };

  // Confirm Physical Cash Received
  const handleConfirmCashPayment = async () => {
    if (!sessionData) return;
    setIsConfirming(true);
    setErrorMessage(null);

    try {
      const res = await api.confirmCashPayment(sessionData.token);
      setCompletedPayment(res.payment);
      if (onPaymentSuccess) {
        onPaymentSuccess(res.payment);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to confirm payment.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleResetScan = () => {
    setSessionData(null);
    setCompletedPayment(null);
    setErrorMessage(null);
    setIsScanning(true);
    if (activeTab === 'camera') {
      startCamera();
    }
  };

  return (
    <div
      id="qr-scanner-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="qr-scanner-modal-container"
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-snug">Scan Member Cash Payment</h3>
              <p className="text-[11px] text-slate-400">
                MOREPUKUR BYAM SAMITI • Payment Verification
              </p>
            </div>
          </div>
          <button
            id="btn-close-scanner"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {/* Step 1: Completed Success Screen */}
          {completedPayment && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-4 border-emerald-50">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-900">Payment Confirmed!</h4>
                <p className="text-xs text-slate-600">
                  Cash payment of <span className="font-bold text-emerald-700">₹{completedPayment.totalAmount}</span> successfully received for{' '}
                  <span className="font-semibold text-slate-900">{completedPayment.memberName}</span>.
                </p>
                <div className="inline-block mt-2 bg-slate-100 px-3 py-1 rounded-full text-xs font-mono font-bold text-slate-700">
                  Receipt: {completedPayment.receiptNumber}
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  id="btn-scan-another"
                  onClick={handleResetScan}
                  className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl transition cursor-pointer"
                >
                  Scan Next Member
                </button>
                <button
                  id="btn-finish-scan"
                  onClick={onClose}
                  className="flex-1 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Verification & Cash Amount Inspection Screen */}
          {!completedPayment && sessionData && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                  ✓
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800">
                    QR Code Validated
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 truncate">
                    {sessionData.memberName}
                  </h4>
                  <p className="text-xs font-mono text-slate-600">
                    ID: {sessionData.memberId} {sessionData.memberPhone && `• ${sessionData.memberPhone}`}
                  </p>
                </div>
              </div>

              {/* Dues Breakdown */}
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 text-[11px] border-b border-slate-200">
                  Outstanding Month(s) to Settle
                </div>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {sessionData.breakdown.map((b, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-800">{b.monthName || b.monthKey}</p>
                        <p className="text-[11px] text-slate-500">
                          Base: ₹{b.baseFee} {b.fine > 0 ? `+ Late Fine: ₹${b.fine} (${b.lateDays} days)` : '+ No Fine'}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 text-sm">₹{b.total}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900 text-white p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-300 block">Total Cash to Collect</span>
                    <span className="text-[11px] text-slate-400">Base ₹{sessionData.totalBaseFee} + Fine ₹{sessionData.totalFine}</span>
                  </div>
                  <div className="text-xl font-black text-emerald-400">
                    ₹{sessionData.totalAmount}
                  </div>
                </div>
              </div>

              {/* Physical Confirmation Notice */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  Please collect <span className="font-bold">₹{sessionData.totalAmount}</span> cash in hand from the member before tapping confirm.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  id="btn-cancel-verify"
                  onClick={handleResetScan}
                  disabled={isConfirming}
                  className="py-3 px-4 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
                >
                  Back
                </button>
                <button
                  id="btn-confirm-cash-received"
                  onClick={handleConfirmCashPayment}
                  disabled={isConfirming}
                  className="flex-1 py-3 px-4 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/20 transition cursor-pointer disabled:opacity-50"
                >
                  {isConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying & Recording...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Cash Received (₹{sessionData.totalAmount})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Scanning & Input Modes */}
          {!completedPayment && !sessionData && (
            <div className="space-y-4">
              {/* Tab Selector */}
              <div className="flex border border-slate-200 p-1 rounded-xl bg-slate-50 text-xs font-medium">
                <button
                  id="tab-camera-scan"
                  onClick={() => setActiveTab('camera')}
                  className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'camera'
                      ? 'bg-white font-bold text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera Scanner</span>
                </button>
                <button
                  id="tab-manual-scan"
                  onClick={() => setActiveTab('manual')}
                  className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'manual'
                      ? 'bg-white font-bold text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Enter Code / Test</span>
                </button>
              </div>

              {/* Camera Scanner View */}
              {activeTab === 'camera' && (
                <div className="space-y-3">
                  <div className="relative aspect-square max-w-[280px] mx-auto bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-800 flex items-center justify-center shadow-inner">
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Scanner Target Box */}
                    <div className="absolute inset-8 border-2 border-emerald-400/80 rounded-xl pointer-events-none flex items-center justify-center">
                      <div className="w-full h-0.5 bg-emerald-400/80 animate-pulse" />
                    </div>

                    {isLoadingSession && (
                      <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center text-white gap-2">
                        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                        <span className="text-xs font-semibold">Validating QR code...</span>
                      </div>
                    )}
                  </div>

                  {cameraError ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{cameraError}</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-center text-slate-500">
                      Point camera at the dynamic QR code displayed on the member's mobile screen.
                    </p>
                  )}
                </div>
              )}

              {/* Manual Input / Test View */}
              {activeTab === 'manual' && (
                <div className="space-y-3 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Enter Payment QR Token or Session Code:
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="input-manual-token"
                        type="text"
                        placeholder="e.g. mbs_pay_..."
                        value={manualToken}
                        onChange={(e) => setManualToken(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                      />
                      <button
                        id="btn-inspect-manual-token"
                        onClick={() => handleTokenDetected(manualToken)}
                        disabled={isLoadingSession || !manualToken.trim()}
                        className="px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isLoadingSession ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <span>Verify</span>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    You can paste the token from the member's payment session or test directly.
                  </p>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
