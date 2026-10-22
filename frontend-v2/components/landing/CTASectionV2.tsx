'use client';

import React from 'react';
import Link from 'next/link';
import { ButtonV2 } from '../ui/ButtonV2';
import { ArrowRight, Check } from 'lucide-react';

export const CTASectionV2: React.FC = () => {
  return (
    <section className="py-12 md:py-16 bg-[#F8F7F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative py-16 sm:py-20 px-6 sm:px-12 bg-[#0E2A1C] text-white rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(14,42,28,0.12)] border border-[#16432C]">
          {/* Subtle organic radial illumination */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] pointer-events-none opacity-20 blur-3xl"
            style={{
              background: 'radial-gradient(ellipse at center, #267A50 0%, transparent 70%)',
            }}
          />

          <div className="relative max-w-3xl mx-auto text-center">
            {/* Headline */}
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] leading-tight mb-5">
              Deploy Soil & Yield Intelligence Today.
            </h2>

            {/* Subtext under 20 words */}
            <p className="text-base sm:text-lg text-white/70 max-w-xl mx-auto mb-9 leading-relaxed">
              Join forward-looking growers maximizing seasonal profitability with automated agro-data analysis.
            </p>

            {/* Primary Action Button with Spring Physics */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register">
                <ButtonV2 size="lg" variant="amber" icon={<ArrowRight className="w-4 h-4" />}>
                  Create Free Producer Account
                </ButtonV2>
              </Link>
              <Link href="/auth/login">
                <ButtonV2 size="lg" variant="ghost" className="text-white hover:bg-white/10">
                  Sign In to Farm Dashboard
                </ButtonV2>
              </Link>
            </div>

            {/* 3 Value Pillars */}
            <div className="mt-12 pt-8 border-t border-white/10 flex flex-wrap justify-center items-center gap-6 sm:gap-10 text-xs text-white/60">
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#86efac]" />
                <span>Instant crop recommendations</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#86efac]" />
                <span>Integrated with Indian Agmarknet</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#86efac]" />
                <span>No credit card required</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
