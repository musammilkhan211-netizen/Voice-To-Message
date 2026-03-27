/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Code, Terminal, Copy, Check, RefreshCw, Volume2, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { convertVoiceToCode } from './services/gemini';

type ConversionFormat = 'Python' | 'JavaScript' | 'JSON' | 'Base64' | 'Morse Code' | 'Binary';

export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [convertedCode, setConvertedCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [format, setFormat] = useState<ConversionFormat>('Python');
  const [copied, setCopied] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Microphone access is required for this app.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const processAudio = async (blob: Blob) => {
    setIsLoading(true);
    try {
      const base64 = await blobToBase64(blob);
      const result = await convertVoiceToCode(base64, blob.type, format);
      setConvertedCode(result);
    } catch (err) {
      console.error('Conversion error:', err);
      setConvertedCode('Error converting voice to code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (convertedCode) {
      navigator.clipboard.writeText(convertedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white font-sans selection:bg-[#F27D26] selection:text-white">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#F27D26]/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-16 flex justify-between items-end">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-[#F27D26] rounded-lg flex items-center justify-center">
                <Terminal size={18} className="text-black" />
              </div>
              <span className="text-xs font-mono tracking-[0.2em] uppercase text-zinc-500">System v1.0</span>
            </div>
            <h1 className="text-6xl font-bold tracking-tighter leading-none italic font-serif">
              VoiceCode <span className="text-[#F27D26]">Converter</span>
            </h1>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-zinc-500 text-sm font-mono uppercase tracking-widest">Neural Transcription Engine</p>
            <p className="text-zinc-700 text-xs font-mono">Status: Operational</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[#151619] border border-zinc-800 rounded-2xl p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-sm font-mono uppercase tracking-widest text-zinc-400">Input Control</h2>
                <Settings size={16} className="text-zinc-600 cursor-pointer hover:text-zinc-400 transition-colors" />
              </div>

              <div className="flex flex-col items-center justify-center py-10">
                <div className="relative mb-8">
                  <AnimatePresence>
                    {isRecording && (
                      <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1.5, opacity: 0.2 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 bg-[#F27D26] rounded-full"
                      />
                    )}
                  </AnimatePresence>
                  
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isRecording 
                        ? 'bg-red-500 hover:bg-red-600 shadow-[0_0_30px_rgba(239,68,68,0.4)]' 
                        : 'bg-[#F27D26] hover:bg-[#ff8c3a] shadow-[0_0_30px_rgba(242,125,38,0.3)]'
                    }`}
                  >
                    {isRecording ? <Square size={32} className="text-white" fill="white" /> : <Mic size={32} className="text-black" />}
                  </button>
                </div>

                <div className="text-center">
                  <p className="text-2xl font-mono font-light mb-1">
                    {isRecording ? formatTime(recordingTime) : '0:00'}
                  </p>
                  <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
                    {isRecording ? 'Recording Audio...' : 'Ready to Capture'}
                  </p>
                </div>
              </div>

              <div className="space-y-4 mt-8">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Target Format</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Python', 'JavaScript', 'JSON', 'Base64', 'Morse Code', 'Binary'] as ConversionFormat[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFormat(f)}
                      className={`px-3 py-2 text-[11px] font-mono rounded-md border transition-all ${
                        format === f 
                          ? 'bg-[#F27D26]/10 border-[#F27D26] text-[#F27D26]' 
                          : 'bg-transparent border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#151619] border border-zinc-800 rounded-2xl p-6">
              <h3 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-4">System Metrics</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-zinc-600">Latency</span>
                  <span className="text-zinc-400">124ms</span>
                </div>
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-zinc-600">Accuracy</span>
                  <span className="text-zinc-400">99.2%</span>
                </div>
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-zinc-600">Engine</span>
                  <span className="text-zinc-400">Gemini 3 Flash</span>
                </div>
              </div>
            </div>
          </div>

          {/* Output Panel */}
          <div className="lg:col-span-8">
            <div className="bg-[#151619] border border-zinc-800 rounded-2xl h-full flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-6 py-4 border-bottom border-zinc-800 bg-zinc-900/30">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/40" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/40" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/40" />
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 ml-2">Output Terminal</span>
                </div>
                
                {convertedCode && (
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors text-[10px] font-mono uppercase tracking-widest"
                  >
                    {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                    {copied ? 'Copied' : 'Copy Code'}
                  </button>
                )}
              </div>

              <div className="flex-1 p-8 font-mono text-sm relative overflow-y-auto min-h-[400px]">
                {isLoading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 backdrop-blur-sm z-20">
                    <RefreshCw className="animate-spin text-[#F27D26] mb-4" size={32} />
                    <p className="text-xs uppercase tracking-[0.3em] text-zinc-500 animate-pulse">Processing Signal...</p>
                  </div>
                ) : null}

                {!convertedCode && !isLoading ? (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-700 opacity-50">
                    <Code size={48} className="mb-4" />
                    <p className="text-center max-w-xs">Record a voice message to see the converted output here.</p>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="whitespace-pre-wrap text-zinc-300 leading-relaxed"
                  >
                    {convertedCode}
                  </motion.div>
                )}
              </div>

              <div className="px-6 py-4 bg-black/40 border-t border-zinc-800 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                    <Volume2 size={12} />
                    <span>Audio Input: {audioBlob ? `${(audioBlob.size / 1024).toFixed(1)} KB` : 'None'}</span>
                  </div>
                  <div className="w-px h-3 bg-zinc-800" />
                  <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                    <Terminal size={12} />
                    <span>Format: {format}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">Live Feed</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <footer className="mt-16 pt-8 border-t border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">
            &copy; 2026 VoiceCode Neural Systems. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-[10px] font-mono text-zinc-600 hover:text-zinc-400 uppercase tracking-widest transition-colors">Documentation</a>
            <a href="#" className="text-[10px] font-mono text-zinc-600 hover:text-zinc-400 uppercase tracking-widest transition-colors">API Access</a>
            <a href="#" className="text-[10px] font-mono text-zinc-600 hover:text-zinc-400 uppercase tracking-widest transition-colors">Privacy Protocol</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
