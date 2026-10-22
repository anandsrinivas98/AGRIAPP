'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ButtonV2 } from '../ui/ButtonV2';
import { BadgeV2 } from '../ui/BadgeV2';
import { springTactile, fadeInUp } from '../ui/motion';
import {
  ArrowRight,
  TrendingUp,
  Activity,
  CheckCircle2,
  Droplets,
  Thermometer,
  ShieldCheck,
  Cpu,
} from 'lucide-react';

interface CropDetail {
  name: string;
  variety: string;
  expectedYield: string;
  confidence: number;
  status: string;
  moisture: string;
  temp: string;
  soilHealth: string;
}

export const HeroV2: React.FC = () => {
  const [selectedCrop, setSelectedCrop] = useState<'rice' | 'wheat' | 'maize'>('rice');

  const cropTelemetry: Record<'rice' | 'wheat' | 'maize', CropDetail> = {
    rice: {
      name: 'Paddy Rice',
      variety: 'Basmati-370',
      expectedYield: '5.2 tons/ha',
      confidence: 94.6,
      status: 'Optimal Planting Window',
      moisture: '82%',
      temp: '26.4°C',
      soilHealth: 'Grade A · Loam',
    },
    wheat: {
      name: 'Durum Wheat',
      variety: 'HD-2967',
      expectedYield: '4.8 tons/ha',
      confidence: 96.1,
      status: 'Irrigation Recommended',
      moisture: '54%',
      temp: '19.2°C',
      soilHealth: 'Grade A+ · Alluvial',
    },
    maize: {
      name: 'Field Maize',
      variety: 'Hybrid-900M',
      expectedYield: '6.1 tons/ha',
      confidence: 91.8,
      status: 'Fertilizer Pre-charge',
      moisture: '65%',
      temp: '24.1°C',
      soilHealth: 'Grade B+ · Clay',
    },
  };

  const currentData = cropTelemetry[selectedCrop];

  return (
    <section className="relative pt-12 md:pt-16 pb-16 md:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Asymmetric 50/50 Grid */}
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Focused Editorial Copy */}
          <div className="lg:col-span-6 flex flex-col items-start text-left">
            
            {/* Single Eyebrow Badge */}
            <motion.div custom={0} variants={fadeInUp} initial="hidden" animate="visible" className="mb-4">
              <BadgeV2 variant="forest">
                AgriSense Intelligence v2.0
              </BadgeV2>
            </motion.div>

            {/* Headline - Max 2 Lines on Desktop */}
            <motion.h1
              custom={1}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              className="text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#0E2A1C] mb-5"
            >
              Precision Agriculture, Rooted in Intelligence.
            </motion.h1>

            {/* Subtext - Under 20 words, tight value prop */}
            <motion.p
              custom={2}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              className="text-base sm:text-lg text-[#4A5850] leading-relaxed max-w-[52ch] mb-8"
            >
              Real-time crop guidance, automated pathology scans, and hyper-local market intelligence for modern commercial farming.
            </motion.p>

            {/* Dual Tactile CTAs */}
            <motion.div
              custom={3}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              className="flex flex-wrap items-center gap-3.5"
            >
              <Link href="/auth/register">
                <ButtonV2 size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                  Start Analysis Free
                </ButtonV2>
              </Link>
              <Link href="#intelligence">
                <ButtonV2 size="lg" variant="secondary">
                  Explore Telemetry
                </ButtonV2>
              </Link>
            </motion.div>

            {/* Trust Metrics Strip */}
            <motion.div
              custom={4}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              className="mt-10 pt-6 border-t border-[#0E2A1C]/8 flex items-center gap-6 text-xs text-[#5C6B62]"
            >
              <div className="flex items-center gap-1.5 font-medium text-[#121814]">
                <ShieldCheck className="w-4 h-4 text-[#16432C]" />
                <span>99.2% Model Accuracy</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#0E2A1C]/20" />
              <div className="flex items-center gap-1.5 font-medium text-[#121814]">
                <Activity className="w-4 h-4 text-[#D97706]" />
                <span>100ms Inference</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Live Interactive AgriSense Telemetry Card */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              className="relative p-6 sm:p-7 bg-white rounded-2xl border border-[#0E2A1C]/10 shadow-[0_4px_24px_rgba(14,42,28,0.06)] overflow-hidden"
            >
              {/* Card Header with Live Telemetry Switcher */}
              <div className="flex items-center justify-between pb-5 border-b border-[#0E2A1C]/8">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                    <span className="text-xs font-semibold tracking-wider uppercase text-[#0E2A1C]/80">
                      Live Telemetry Simulator
                    </span>
                  </div>
                  <p className="text-xs text-[#7E8D84] mt-0.5">Plot 4B — Precision Sensor Array</p>
                </div>

                {/* Crop Tabs */}
                <div className="flex items-center gap-1 bg-[#F3F1EC] p-1 rounded-lg border border-[#0E2A1C]/5">
                  {(['rice', 'wheat', 'maize'] as const).map((crop) => (
                    <button
                      key={crop}
                      onClick={() => setSelectedCrop(crop)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-all duration-150 select-none ${
                        selectedCrop === crop
                          ? 'bg-white text-[#0E2A1C] shadow-sm'
                          : 'text-[#5C6B62] hover:text-[#0E2A1C]'
                      }`}
                    >
                      {crop}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Gauge & Prediction Box */}
              <motion.div
                key={selectedCrop}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springTactile}
                className="py-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs text-[#7E8D84] font-medium">Recommended Cultivar</span>
                    <h3 className="text-xl font-bold text-[#0E2A1C] mt-0.5">{currentData.name}</h3>
                    <p className="text-xs text-[#5C6B62]">{currentData.variety}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#7E8D84] font-medium">Yield Projection</span>
                    <p className="text-xl font-bold text-[#D97706] mt-0.5">{currentData.expectedYield}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                      <TrendingUp className="w-3 h-3" />
                      +{currentData.confidence}% Confidence
                    </span>
                  </div>
                </div>

                {/* Real-time Metric Spectrum */}
                <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-[#0E2A1C]/6">
                  
                  {/* Moisture */}
                  <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                    <div className="flex items-center gap-1.5 text-xs text-[#5C6B62] mb-1">
                      <Droplets className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>Moisture</span>
                    </div>
                    <span className="text-sm font-semibold text-[#121814]">{currentData.moisture}</span>
                    <div className="w-full bg-[#0E2A1C]/10 h-1 rounded-full mt-2 overflow-hidden">
                      <div className="bg-[#0284C7] h-full rounded-full transition-all duration-500" style={{ width: currentData.moisture }} />
                    </div>
                  </div>

                  {/* Temperature */}
                  <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                    <div className="flex items-center gap-1.5 text-xs text-[#5C6B62] mb-1">
                      <Thermometer className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>Ambient</span>
                    </div>
                    <span className="text-sm font-semibold text-[#121814]">{currentData.temp}</span>
                    <div className="w-full bg-[#0E2A1C]/10 h-1 rounded-full mt-2 overflow-hidden">
                      <div className="bg-[#D97706] h-full rounded-full transition-all duration-500" style={{ width: '60%' }} />
                    </div>
                  </div>

                  {/* Soil Health */}
                  <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                    <div className="flex items-center gap-1.5 text-xs text-[#5C6B62] mb-1">
                      <Cpu className="w-3.5 h-3.5 text-[#16432C]" />
                      <span>Substrate</span>
                    </div>
                    <span className="text-sm font-semibold text-[#121814] truncate block" title={currentData.soilHealth}>
                      {currentData.soilHealth}
                    </span>
                    <div className="w-full bg-[#0E2A1C]/10 h-1 rounded-full mt-2 overflow-hidden">
                      <div className="bg-[#16432C] h-full rounded-full transition-all duration-500" style={{ width: '92%' }} />
                    </div>
                  </div>
                </div>

                {/* Status Advice Bar */}
                <div className="mt-4 p-3 rounded-xl bg-[#EBF3EE] border border-[#16432C]/15 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16432C]" />
                    <span className="text-xs font-medium text-[#0E2A1C]">{currentData.status}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#16432C]/70">Auto-Refreshed</span>
                </div>
              </motion.div>
            </motion.div>
          </div>

        </div>
      </div>
    </section>
  );
};
