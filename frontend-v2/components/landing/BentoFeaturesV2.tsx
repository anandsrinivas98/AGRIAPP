'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BadgeV2 } from '../ui/BadgeV2';
import { ButtonV2 } from '../ui/ButtonV2';
import { springGentle, springTactile } from '../ui/motion';
import {
  Sparkles,
  Camera,
  LineChart,
  Calendar,
  CheckCircle,
  AlertTriangle,
  ArrowUpRight,
  Sliders,
  SunMedium,
  CloudRain,
  ChevronRight,
} from 'lucide-react';

export const BentoFeaturesV2: React.FC = () => {
  // Soil NPK interactive state for Cell 1
  const [nitrogen, setNitrogen] = useState(85);
  const [phosphorus, setPhosphorus] = useState(45);
  const [potassium, setPotassium] = useState(40);

  // Disease sample selector for Cell 2
  const [activeSample, setActiveSample] = useState<'healthy' | 'blight'>('healthy');

  return (
    <section id="intelligence" className="py-20 md:py-28 bg-[#F8F7F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header - Stacked vertically (no awkward split-header), Max 1 Eyebrow */}
        <div className="max-w-3xl mb-14 text-left">
          <BadgeV2 variant="amber" className="mb-3">
            Core Modules
          </BadgeV2>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-[#0E2A1C] leading-tight mb-4">
            Autonomous Agronomy Across the Whole Growth Cycle.
          </h2>
          <p className="text-base sm:text-lg text-[#526057] leading-relaxed max-w-[65ch]">
            Every module operates on live farm telemetry, proprietary machine learning inference, and verified agro-climatic datasets.
          </p>
        </div>

        {/* Asymmetric 4-Cell Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {/* ──────────────────────────────────────────────────────────
              CELL 1: AI Soil & Crop Intelligence Engine (Span 2x2 on lg)
             ────────────────────────────────────────────────────────── */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={springGentle}
            className="lg:col-span-2 p-7 sm:p-8 bg-white rounded-2xl border border-[#0E2A1C]/8 shadow-[0_2px_12px_rgba(14,42,28,0.04)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#EBF3EE] text-[#0E2A1C] flex items-center justify-center border border-[#16432C]/10">
                  <Sliders className="w-5 h-5 text-[#16432C]" />
                </div>
                <span className="text-[11px] font-mono font-medium px-2 py-1 rounded bg-[#0E2A1C]/5 text-[#0E2A1C]/80">
                  RandomForest · 22 Parameters
                </span>
              </div>
              <h3 className="text-2xl font-bold text-[#0E2A1C] mb-2 tracking-tight">
                Soil N-P-K & Cultivar Recommendation
              </h3>
              <p className="text-sm text-[#526057] leading-relaxed max-w-xl mb-6">
                Adjust virtual substrate nutrients to preview real-time neural crop matching and expected yield output.
              </p>

              {/* Interactive Nutrients Simulator */}
              <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Nitrogen */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-[#121814] mb-1.5">
                      <span>Nitrogen (N)</span>
                      <span className="font-mono text-[#16432C]">{nitrogen} kg/ha</span>
                    </div>
                    <input
                      type="range"
                      min="20"
                      max="140"
                      value={nitrogen}
                      onChange={(e) => setNitrogen(Number(e.target.value))}
                      className="w-full accent-[#16432C] h-1.5 bg-[#0E2A1C]/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Phosphorus */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-[#121814] mb-1.5">
                      <span>Phosphorus (P)</span>
                      <span className="font-mono text-[#16432C]">{phosphorus} kg/ha</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={phosphorus}
                      onChange={(e) => setPhosphorus(Number(e.target.value))}
                      className="w-full accent-[#16432C] h-1.5 bg-[#0E2A1C]/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Potassium */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-[#121814] mb-1.5">
                      <span>Potassium (K)</span>
                      <span className="font-mono text-[#16432C]">{potassium} kg/ha</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={potassium}
                      onChange={(e) => setPotassium(Number(e.target.value))}
                      className="w-full accent-[#16432C] h-1.5 bg-[#0E2A1C]/10 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>

                {/* Instant Match Output */}
                <div className="mt-4 pt-4 border-t border-[#0E2A1C]/8 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D97706]" />
                    <span className="font-medium text-[#121814]">
                      Top Ranked: {nitrogen > 80 ? 'Paddy Rice (Basmati-370)' : 'Chickpeas (Desi Variety)'}
                    </span>
                  </div>
                  <span className="font-mono text-[#16A34A] font-semibold">
                    {Math.min(98, Math.round(85 + (nitrogen + phosphorus) / 15))}% Match
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#7E8D84]">Trained on 250,000+ historical multi-state agro parcels</span>
              <a href="/auth/register" className="inline-flex items-center text-xs font-semibold text-[#0E2A1C] hover:text-[#16432C] gap-1 group">
                Open Full Modeler <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </motion.div>


          {/* ──────────────────────────────────────────────────────────
              CELL 2: Real-time Pathology Diagnostic (Span 1x1)
             ────────────────────────────────────────────────────────── */}
          <motion.div
            id="diagnostics"
            whileHover={{ y: -3 }}
            transition={springGentle}
            className="p-7 bg-white rounded-2xl border border-[#0E2A1C]/8 shadow-[0_2px_12px_rgba(14,42,28,0.04)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center border border-[#D97706]/15">
                  <Camera className="w-5 h-5 text-[#D97706]" />
                </div>
                <span className="text-[11px] font-mono px-2 py-1 rounded bg-[#D97706]/10 text-[#92400E]">
                  EfficientNet-B0
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#0E2A1C] mb-1.5 tracking-tight">
                Computer Vision Pathology
              </h3>
              <p className="text-xs text-[#526057] leading-relaxed mb-4">
                Edge-accelerated leaf diagnostics with immediate treatment protocols.
              </p>

              {/* Sample Toggle */}
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setActiveSample('healthy')}
                  className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-lg border transition-all ${
                    activeSample === 'healthy'
                      ? 'bg-[#EBF3EE] border-[#16432C]/30 text-[#0E2A1C]'
                      : 'bg-white border-[#0E2A1C]/10 text-[#5C6B62]'
                  }`}
                >
                  Healthy Sample
                </button>
                <button
                  onClick={() => setActiveSample('blight')}
                  className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-lg border transition-all ${
                    activeSample === 'blight'
                      ? 'bg-[#FEF2F2] border-[#DC2626]/30 text-[#991B1B]'
                      : 'bg-white border-[#0E2A1C]/10 text-[#5C6B62]'
                  }`}
                >
                  Infected Leaf
                </button>
              </div>

              {/* Scanner Viewfinder Box */}
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/8 text-left relative overflow-hidden">
                {/* Viewfinder Schematic */}
                <div className="relative h-24 w-full rounded-lg bg-[#0E2A1C]/[0.03] border border-[#0E2A1C]/8 mb-3 overflow-hidden flex items-center justify-center">
                  {/* Reticle Corner Brackets */}
                  <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#16432C]/40" />
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[#16432C]/40" />
                  <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[#16432C]/40" />
                  <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#16432C]/40" />

                  {/* Leaf Specimen SVG */}
                  <svg className="w-14 h-14 opacity-70 text-[#16432C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 2L9 8C6 11 6 15 9 18C12 21 15 21 18 18C21 15 21 11 18 8L12 2Z" fill="#16432C" fillOpacity="0.08" />
                    <line x1="12" y1="2" x2="15" y2="18" strokeWidth="1.2" strokeDasharray="2 2" />
                  </svg>

                  {/* Diagnostic Bounding Box Annotation */}
                  {activeSample === 'healthy' ? (
                    <div className="absolute inset-x-4 inset-y-2 border border-[#16A34A]/50 bg-[#16A34A]/5 rounded flex items-end justify-start p-1.5">
                      <span className="text-[9px] font-mono font-medium px-1 py-0.5 rounded bg-[#16A34A] text-white">
                        Tissue Nominal · 99.2%
                      </span>
                    </div>
                  ) : (
                    <div className="absolute top-2.5 right-7 w-14 h-12 border-2 border-[#DC2626] bg-[#DC2626]/10 rounded flex flex-col items-center justify-center animate-pulse">
                      <span className="text-[8px] font-mono font-bold px-1 rounded bg-[#DC2626] text-white leading-tight">
                        LESION
                      </span>
                      <span className="text-[7px] font-mono text-[#DC2626] font-bold">97.8%</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-[#7E8D84]">Diagnostic Feed</span>
                  <span className="text-[10px] font-mono text-[#0E2A1C]/60">120ms inference</span>
                </div>
                
                {activeSample === 'healthy' ? (
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#16A34A]">
                      <CheckCircle className="w-4 h-4" />
                      <span>Corn (Maize) — Healthy</span>
                    </div>
                    <p className="text-xs text-[#5C6B62] mt-0.5">Zero pathogenic lesions detected on lamina.</p>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#DC2626]">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Early Northern Leaf Blight</span>
                    </div>
                    <p className="text-xs text-[#5C6B62] mt-0.5">Apply Azoxystrobin spray (1.5ml/L) within 48h.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#0E2A1C]/6">
              <span className="text-xs font-medium text-[#16432C]">Detects 38 common crop pathologies</span>
            </div>
          </motion.div>


          {/* ──────────────────────────────────────────────────────────
              CELL 3: Real-Time Commodity Price Intelligence (Span 1x1)
             ────────────────────────────────────────────────────────── */}
          <motion.div
            id="markets"
            whileHover={{ y: -3 }}
            transition={springGentle}
            className="p-7 bg-white rounded-2xl border border-[#0E2A1C]/8 shadow-[0_2px_12px_rgba(14,42,28,0.04)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center border border-[#0284C7]/15">
                  <LineChart className="w-5 h-5 text-[#0284C7]" />
                </div>
                <span className="text-[11px] font-mono px-2 py-1 rounded bg-[#0284C7]/10 text-[#0369A1]">
                  Agmarknet Feed
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#0E2A1C] mb-1.5 tracking-tight">
                Mandi Price Forecasts
              </h3>
              <p className="text-xs text-[#526057] leading-relaxed mb-4">
                Real-time wholesale commodity price swings and arbitrage signals.
              </p>

              {/* Price Ticker List */}
              <div className="space-y-2.5">
                {[
                  { name: 'Wheat (Sharbati)', mandi: 'Indore Mandi', price: '₹2,780/q', change: '+3.4%', up: true },
                  { name: 'Paddy (Basmati)', mandi: 'Karnal Mandi', price: '₹3,420/q', change: '+1.8%', up: true },
                  { name: 'Soybean (Yellow)', mandi: 'Ujjain Mandi', price: '₹4,650/q', change: '-0.9%', up: false },
                ].map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F7F4] border border-[#0E2A1C]/5">
                    <div>
                      <p className="text-xs font-semibold text-[#121814]">{item.name}</p>
                      <p className="text-[10px] text-[#7E8D84]">{item.mandi}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold font-mono text-[#0E2A1C]">{item.price}</p>
                      <span className={`text-[10px] font-semibold ${item.up ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                        {item.change}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#0E2A1C]/6 flex items-center justify-between">
              <span className="text-xs text-[#7E8D84]">Updated 4m ago</span>
              <span className="text-xs font-semibold text-[#0E2A1C]">2,800+ APMCs</span>
            </div>
          </motion.div>


          {/* ──────────────────────────────────────────────────────────
              CELL 4: Farm Schedule & Weather Intelligence (Span 2x1 on lg)
             ────────────────────────────────────────────────────────── */}
          <motion.div
            id="operations"
            whileHover={{ y: -3 }}
            transition={springGentle}
            className="lg:col-span-2 p-7 sm:p-8 bg-white rounded-2xl border border-[#0E2A1C]/8 shadow-[0_2px_12px_rgba(14,42,28,0.04)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#EBF3EE] text-[#0E2A1C] flex items-center justify-center border border-[#16432C]/10">
                  <Calendar className="w-5 h-5 text-[#16432C]" />
                </div>
                <span className="text-[11px] font-mono px-2 py-1 rounded bg-[#0E2A1C]/5 text-[#0E2A1C]/80">
                  Micro-Climate Sync
                </span>
              </div>
              <h3 className="text-2xl font-bold text-[#0E2A1C] mb-2 tracking-tight">
                Weather-Integrated Labor & Irrigation Dispatch
              </h3>
              <p className="text-sm text-[#526057] leading-relaxed max-w-xl mb-6">
                Automated shift scheduling dynamically aligned with rain forecasts and crop phenological milestones.
              </p>

              {/* Task Timeline Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                  <div className="flex items-center justify-between text-xs text-[#7E8D84] mb-1">
                    <span>Tomorrow · 06:00 AM</span>
                    <BadgeV2 variant="amber" dot={false} className="text-[10px] py-0.5 px-2">High Priority</BadgeV2>
                  </div>
                  <h4 className="text-sm font-semibold text-[#121814] mt-1">Drip Fertigation (Plot 3)</h4>
                  <p className="text-xs text-[#526057] mt-0.5">N-P soluble pre-charge · 4 Workers</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                  <div className="flex items-center justify-between text-xs text-[#7E8D84] mb-1">
                    <span>Friday · 08:30 AM</span>
                    <BadgeV2 variant="forest" dot={false} className="text-[10px] py-0.5 px-2">Scheduled</BadgeV2>
                  </div>
                  <h4 className="text-sm font-semibold text-[#121814] mt-1">Foliar Micronutrient Spray</h4>
                  <p className="text-xs text-[#526057] mt-0.5">Dry wind condition window</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#0E2A1C]/6">
                  <div className="flex items-center justify-between text-xs text-[#7E8D84] mb-1">
                    <span>Sunday · 05:00 PM</span>
                    <BadgeV2 variant="stone" dot={false} className="text-[10px] py-0.5 px-2">Weather Alert</BadgeV2>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <CloudRain className="w-4 h-4 text-[#0284C7]" />
                    <span className="text-sm font-semibold text-[#121814]">Rain Inflow: 22mm</span>
                  </div>
                  <p className="text-xs text-[#526057] mt-0.5">Halt furrow irrigation cycle</p>
                </div>
              </div>
            </div>

            <div className="pt-5 mt-6 border-t border-[#0E2A1C]/6 flex items-center justify-between">
              <span className="text-xs text-[#7E8D84]">Prevents water wastage and pesticide runoff</span>
              <a href="/auth/register" className="inline-flex items-center text-xs font-semibold text-[#0E2A1C] hover:text-[#16432C] gap-1 group">
                Configure Schedule <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
};
