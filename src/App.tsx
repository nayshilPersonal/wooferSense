import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Zap, Info, ShieldAlert, Play, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VibrationChart } from './components/VibrationChart';
import { FrequencySpectrum } from './components/FrequencySpectrum';
import { fft } from './utils/fft';

const BUFFER_SIZE = 256; // Power of 2 for FFT

export default function App() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [accelerationData, setAccelerationData] = useState<number[]>([]);
  const [magnitudes, setMagnitudes] = useState<Float32Array>(new Float32Array(BUFFER_SIZE / 2));
  const [peakFrequency, setPeakFrequency] = useState(0);
  const [samplingRate, setSamplingRate] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');

  const bufferRef = useRef<number[]>([]);
  const lastTimeRef = useRef<number>(0);
  const sampleIntervalsRef = useRef<number[]>([]);

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.acceleration;
    if (!acc) return;

    // We use the magnitude of the 3D acceleration vector
    // or just the Z-axis if the phone is lying flat.
    // Let's use the Z-axis as it's most relevant for a phone on a woofer.
    const value = acc.z || 0;
    
    const now = performance.now();
    if (lastTimeRef.current > 0) {
      sampleIntervalsRef.current.push(now - lastTimeRef.current);
      if (sampleIntervalsRef.current.length > 50) {
        const avgInterval = sampleIntervalsRef.current.reduce((a, b) => a + b, 0) / sampleIntervalsRef.current.length;
        setSamplingRate(1000 / avgInterval);
        sampleIntervalsRef.current = [];
      }
    }
    lastTimeRef.current = now;

    bufferRef.current.push(value);
    if (bufferRef.current.length > BUFFER_SIZE) {
      bufferRef.current.shift();
    }

    // Update UI data periodically, not on every event to save performance
    if (bufferRef.current.length === BUFFER_SIZE && bufferRef.current.length % 10 === 0) {
      const currentBuffer = [...bufferRef.current];
      setAccelerationData(currentBuffer);
      
      // Perform FFT
      const { magnitude } = fft(new Float32Array(currentBuffer));
      setMagnitudes(magnitude);

      // Find peak frequency
      let maxMag = 0;
      let maxIdx = 0;
      // Skip DC component (index 0)
      for (let i = 1; i < magnitude.length; i++) {
        if (magnitude[i] > maxMag) {
          maxMag = magnitude[i];
          maxIdx = i;
        }
      }

      if (maxMag > 0.05) { // Threshold to avoid noise
        const freq = (maxIdx * (1000 / (lastTimeRef.current - (lastTimeRef.current - (1000/60) * BUFFER_SIZE)))) / BUFFER_SIZE;
        // More accurate freq calculation using current sampling rate
        const actualFreq = (maxIdx * (samplingRate || 60)) / BUFFER_SIZE;
        setPeakFrequency(actualFreq);
      } else {
        setPeakFrequency(0);
      }
    }
  }, [samplingRate]);

  const startMonitoring = async () => {
    setError(null);
    
    // Request permission for iOS 13+
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      try {
        const response = await (DeviceMotionEvent as any).requestPermission();
        if (response === 'granted') {
          setPermissionState('granted');
          window.addEventListener('devicemotion', handleMotion);
          setIsMonitoring(true);
        } else {
          setPermissionState('denied');
          setError("Permission to access motion sensors was denied.");
        }
      } catch (err) {
        setError("Could not request motion permissions.");
      }
    } else {
      // Non-iOS or older iOS
      setPermissionState('granted');
      window.addEventListener('devicemotion', handleMotion);
      setIsMonitoring(true);
    }
  };

  const stopMonitoring = () => {
    window.removeEventListener('devicemotion', handleMotion);
    setIsMonitoring(false);
    setPeakFrequency(0);
    setAccelerationData([]);
    setMagnitudes(new Float32Array(BUFFER_SIZE / 2));
  };

  useEffect(() => {
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [handleMotion]);

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans selection:bg-emerald-100">
      <header className="px-6 py-8 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500 rounded-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">WooferSense</h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-black/40">
            <div className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-emerald-500 animate-pulse' : 'bg-black/20'}`} />
            {isMonitoring ? 'Live' : 'Standby'}
          </div>
        </div>
        <p className="text-sm text-black/60">
          Place your phone on the woofer cone to detect vibration frequency.
        </p>
      </header>

      <main className="px-6 max-w-2xl mx-auto space-y-6 pb-24">
        {/* Main Display */}
        <section className="bg-white rounded-3xl p-8 shadow-sm border border-black/5 relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs font-semibold uppercase tracking-widest text-black/30 mb-1 block">
              Detected Frequency
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-7xl font-light tracking-tighter">
                {peakFrequency > 0 ? peakFrequency.toFixed(1) : '0.0'}
              </span>
              <span className="text-2xl font-medium text-black/40">Hz</span>
            </div>
            
            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="bg-black/5 rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-black/30 block mb-1">
                  Sampling Rate
                </span>
                <span className="text-lg font-semibold">{samplingRate.toFixed(0)} Hz</span>
              </div>
              <div className="bg-black/5 rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-black/30 block mb-1">
                  Max Detectable
                </span>
                <span className="text-lg font-semibold">{(samplingRate / 2).toFixed(0)} Hz</span>
              </div>
            </div>
          </div>
          
          {/* Background decoration */}
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Zap className="w-32 h-32" />
          </div>
        </section>

        {/* Charts */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-sm font-semibold text-black/80">Vibration (Time Domain)</h2>
            <span className="text-[10px] text-black/40 uppercase font-bold tracking-widest">Z-Axis Accel</span>
          </div>
          <VibrationChart data={accelerationData} samplingRate={samplingRate} />
          
          <div className="flex items-center justify-between px-2 pt-4">
            <h2 className="text-sm font-semibold text-black/80">Spectrum (Frequency Domain)</h2>
            <span className="text-[10px] text-black/40 uppercase font-bold tracking-widest">FFT Magnitude</span>
          </div>
          <FrequencySpectrum magnitudes={magnitudes} maxFreq={samplingRate / 2} />
        </div>

        {/* Info Card */}
        <section className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex gap-4">
          <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-1" />
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-emerald-900">How it works</h3>
            <p className="text-xs leading-relaxed text-emerald-800/80">
              The app uses your phone's linear accelerometer to measure physical movement. 
              By placing it on a vibrating surface like a woofer, we can calculate the 
              frequency of the oscillation using a Fast Fourier Transform (FFT).
            </p>
          </div>
        </section>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 rounded-2xl p-6 border border-red-100 flex gap-4"
          >
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-1" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-red-900">Sensor Error</h3>
              <p className="text-xs leading-relaxed text-red-800/80">{error}</p>
            </div>
          </motion.div>
        )}
      </main>

      {/* Controls */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <AnimatePresence mode="wait">
          {!isMonitoring ? (
            <motion.button
              key="start"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={startMonitoring}
              className="flex items-center gap-3 bg-black text-white px-8 py-4 rounded-full font-bold shadow-xl shadow-black/20 hover:bg-zinc-800 transition-colors"
            >
              <Play className="w-5 h-5 fill-current" />
              Start Detection
            </motion.button>
          ) : (
            <motion.button
              key="stop"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={stopMonitoring}
              className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold shadow-xl shadow-black/10 border border-black/5 hover:bg-zinc-50 transition-colors"
            >
              <Square className="w-5 h-5 fill-current" />
              Stop Detection
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
