/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Camera, Upload, Sparkles, History, Search, RefreshCw, X, Download, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

const ERAS = [
  { id: 'egypt', name: 'Ancient Egypt', prompt: 'in ancient Egypt, wearing pharaoh or royal attire, pyramids in background, cinematic lighting, highly detailed' },
  { id: 'rome', name: 'Ancient Rome', prompt: 'in ancient Rome, wearing a toga or gladiator armor, colosseum in background, dramatic lighting' },
  { id: 'medieval', name: 'Medieval Europe', prompt: 'in medieval Europe, wearing knight armor or royal medieval clothing, castle in background, oil painting style' },
  { id: 'renaissance', name: 'Renaissance', prompt: 'as a Renaissance portrait, wearing 16th century clothing, painted by Leonardo da Vinci, sfumato technique' },
  { id: 'pirate', name: 'Golden Age of Piracy', prompt: 'as a pirate captain on a ship, wearing a tricorn hat and pirate coat, ocean background, cinematic' },
  { id: 'wildwest', name: 'Wild West', prompt: 'in the Wild West, wearing a cowboy hat and duster coat, dusty saloon town background, sepia tone' },
  { id: 'victorian', name: 'Victorian Era', prompt: 'in the Victorian era, wearing formal 19th century clothing, foggy London street background, vintage photography style' },
  { id: '1920s', name: '1920s Roaring Twenties', prompt: 'in the 1920s, wearing flapper dress or tailored suit, art deco background, vintage black and white photo' },
  { id: '1960s', name: '1960s Hippie', prompt: 'in the 1960s, wearing colorful tie-dye and round glasses, Woodstock festival background, vintage film look' },
  { id: '1980s', name: '1980s Retro', prompt: 'in the 1980s, wearing neon clothing, synthwave grid background, vibrant neon colors, VHS aesthetic' },
];

export default function App() {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [loadingState, setLoadingState] = useState<{ active: boolean; message: string }>({ active: false, message: '' });
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Camera handling
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
      setIsCapturing(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please ensure permissions are granted.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCapturing(false);
  };

  const takePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setSourceImage(dataUrl);
        setResultImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setSourceImage(dataUrl);
        setResultImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const getBase64Data = (dataUrl: string) => {
    return dataUrl.split(',')[1];
  };

  const getMimeType = (dataUrl: string) => {
    return dataUrl.split(';')[0].split(':')[1];
  };

  const timeTravel = async (eraPrompt: string) => {
    if (!sourceImage) return;
    
    setLoadingState({ active: true, message: 'Traveling through time...' });
    setAnalysis(null);
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: getBase64Data(sourceImage),
                mimeType: getMimeType(sourceImage),
              },
            },
            {
              text: `A portrait of this person ${eraPrompt}. Ensure the face matches the original person.`,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          setResultImage(imageUrl);
          foundImage = true;
          break;
        }
      }
      
      if (!foundImage) {
        throw new Error("No image generated.");
      }
    } catch (err) {
      console.error("Time travel error:", err);
      alert("Failed to travel through time. Please try again.");
    } finally {
      setLoadingState({ active: false, message: '' });
    }
  };

  const editImage = async () => {
    if (!resultImage || !editPrompt.trim()) return;
    
    setLoadingState({ active: true, message: 'Applying edits...' });
    setAnalysis(null);
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: getBase64Data(resultImage),
                mimeType: getMimeType(resultImage),
              },
            },
            {
              text: editPrompt,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          setResultImage(imageUrl);
          foundImage = true;
          break;
        }
      }
      
      if (!foundImage) {
        throw new Error("No image generated.");
      }
      setEditPrompt('');
    } catch (err) {
      console.error("Edit error:", err);
      alert("Failed to edit image. Please try again.");
    } finally {
      setLoadingState({ active: false, message: '' });
    }
  };

  const analyzeImage = async () => {
    if (!resultImage) return;
    
    setLoadingState({ active: true, message: 'Analyzing image...' });
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: {
          parts: [
            {
              inlineData: {
                data: getBase64Data(resultImage),
                mimeType: getMimeType(resultImage),
              },
            },
            {
              text: 'Analyze this image in detail. Describe the historical context (if any), the clothing, the setting, and the overall mood or style of the image.',
            },
          ],
        },
      });

      setAnalysis(response.text || "Could not analyze the image.");
    } catch (err) {
      console.error("Analysis error:", err);
      alert("Failed to analyze image. Please try again.");
    } finally {
      setLoadingState({ active: false, message: '' });
    }
  };

  const reset = () => {
    setSourceImage(null);
    setResultImage(null);
    setAnalysis(null);
    setEditPrompt('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-semibold tracking-tight">ChronoBooth</h1>
          </div>
          {sourceImage && (
            <button 
              onClick={reset}
              className="text-sm font-medium text-slate-400 hover:text-white transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Start Over
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {!sourceImage && !isCapturing && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto text-center mt-12"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-500/10 text-indigo-400 mb-8">
              <Sparkles className="w-10 h-10" />
            </div>
            <h2 className="text-4xl font-bold tracking-tight mb-4">Travel Through Time</h2>
            <p className="text-lg text-slate-400 mb-12">
              Take a photo and instantly transport yourself to any historical era using AI.
            </p>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <button 
                onClick={startCamera}
                className="flex flex-col items-center justify-center gap-4 p-8 rounded-2xl border border-slate-800 bg-slate-900 hover:bg-slate-800/80 hover:border-indigo-500/50 transition-all group"
              >
                <div className="w-12 h-12 rounded-full bg-slate-800 group-hover:bg-indigo-500/20 flex items-center justify-center transition-colors">
                  <Camera className="w-6 h-6 text-slate-300 group-hover:text-indigo-400" />
                </div>
                <span className="font-medium">Take a Photo</span>
              </button>
              
              <label className="flex flex-col items-center justify-center gap-4 p-8 rounded-2xl border border-slate-800 bg-slate-900 hover:bg-slate-800/80 hover:border-indigo-500/50 transition-all group cursor-pointer">
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                <div className="w-12 h-12 rounded-full bg-slate-800 group-hover:bg-indigo-500/20 flex items-center justify-center transition-colors">
                  <Upload className="w-6 h-6 text-slate-300 group-hover:text-indigo-400" />
                </div>
                <span className="font-medium">Upload Photo</span>
              </label>
            </div>
          </motion.div>
        )}

        {isCapturing && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-2xl mx-auto"
          >
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-slate-800 shadow-2xl">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover transform -scale-x-100"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 to-transparent flex justify-center items-center gap-4">
                <button 
                  onClick={stopCamera}
                  className="w-12 h-12 rounded-full bg-slate-800/80 text-white flex items-center justify-center backdrop-blur-sm hover:bg-slate-700 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
                <button 
                  onClick={takePhoto}
                  className="w-16 h-16 rounded-full bg-white border-4 border-slate-300 flex items-center justify-center hover:scale-105 transition-transform"
                >
                  <div className="w-12 h-12 rounded-full bg-white border border-slate-200"></div>
                </button>
                <div className="w-12 h-12"></div>
              </div>
            </div>
          </motion.div>
        )}

        {sourceImage && !isCapturing && (
          <div className="grid lg:grid-cols-[1fr_400px] gap-8 items-start mt-8">
            {/* Main Image Area */}
            <div className="space-y-6">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 aspect-[4/3] flex items-center justify-center shadow-2xl">
                {resultImage && (
                  <img 
                    src={resultImage} 
                    alt="Result" 
                    className="w-full h-full object-contain"
                  />
                )}
                
                <AnimatePresence>
                  {loadingState.active && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-10"
                    >
                      <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                      <p className="text-lg font-medium text-indigo-100 animate-pulse">{loadingState.message}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Edit Controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-2">
                <div className="relative flex-1">
                  <Wand2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="text" 
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="e.g., Add a retro filter, make it black and white..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    onKeyDown={(e) => e.key === 'Enter' && editImage()}
                    disabled={loadingState.active}
                  />
                </div>
                <button 
                  onClick={editImage}
                  disabled={!editPrompt.trim() || loadingState.active}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white font-medium rounded-xl transition-colors flex items-center gap-2"
                >
                  Edit
                </button>
              </div>
            </div>

            {/* Sidebar Controls */}
            <div className="space-y-6">
              {/* Eras */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <History className="w-4 h-4" />
                  Time Destinations
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {ERAS.map((era) => (
                    <button
                      key={era.id}
                      onClick={() => timeTravel(era.prompt)}
                      disabled={loadingState.active}
                      className="p-3 text-left rounded-xl border border-slate-800 bg-slate-950 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-colors disabled:opacity-50 text-sm font-medium"
                    >
                      {era.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Analysis */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    Image Analysis
                  </h3>
                  <button
                    onClick={analyzeImage}
                    disabled={loadingState.active}
                    className="text-xs font-medium bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Analyze Now
                  </button>
                </div>
                
                {analysis ? (
                  <div className="text-sm text-slate-300 leading-relaxed space-y-4">
                    <Markdown>{analysis}</Markdown>
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 text-center py-8">
                    Click "Analyze Now" to discover the historical context and details of your image.
                  </div>
                )}
              </div>
              
              {/* Actions */}
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    if (resultImage) {
                      const a = document.createElement('a');
                      a.href = resultImage;
                      a.download = 'time-travel-photo.jpg';
                      a.click();
                    }
                  }}
                  disabled={!resultImage || loadingState.active}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Save Image
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
