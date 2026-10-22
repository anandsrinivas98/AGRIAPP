import React from 'react';
import Link from 'next/link';
import { Sprout } from 'lucide-react';

export const FooterV2: React.FC = () => {
  return (
    <footer className="bg-[#F8F7F4] border-t border-[#0E2A1C]/8 pt-16 pb-12 text-[#526057] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          
          {/* Brand Col */}
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-[#0E2A1C] text-white flex items-center justify-center">
                <Sprout className="w-4 h-4 text-[#86efac]" />
              </div>
              <span className="font-semibold text-sm text-[#0E2A1C] tracking-tight">AgriSense</span>
            </div>
            <p className="text-xs text-[#526057] max-w-sm leading-relaxed mb-4">
              AI-driven agricultural intelligence engine powering crop recommendation, pathology diagnostics, and commodity yield optimization.
            </p>
            <p className="text-[11px] text-[#7E8D84]">
              v2.0.4 — Engineered for commercial agriculture.
            </p>
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="font-semibold text-[#0E2A1C] mb-3 uppercase tracking-wider text-[11px]">Intelligence</h4>
            <ul className="space-y-2">
              <li><Link href="#intelligence" className="hover:text-[#0E2A1C] transition-colors">Soil & NPK Modeling</Link></li>
              <li><Link href="#diagnostics" className="hover:text-[#0E2A1C] transition-colors">Disease Computer Vision</Link></li>
              <li><Link href="#markets" className="hover:text-[#0E2A1C] transition-colors">Yield Forecasts</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-[#0E2A1C] mb-3 uppercase tracking-wider text-[11px]">Data & Integrations</h4>
            <ul className="space-y-2">
              <li><Link href="#markets" className="hover:text-[#0E2A1C] transition-colors">Agmarknet Wholesale</Link></li>
              <li><Link href="#operations" className="hover:text-[#0E2A1C] transition-colors">Indian IMD Weather</Link></li>
              <li><Link href="/auth/login" className="hover:text-[#0E2A1C] transition-colors">APMC Directory</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-[#0E2A1C] mb-3 uppercase tracking-wider text-[11px]">Platform</h4>
            <ul className="space-y-2">
              <li><Link href="/auth/login" className="hover:text-[#0E2A1C] transition-colors">Producer Portal</Link></li>
              <li><Link href="/auth/register" className="hover:text-[#0E2A1C] transition-colors">Agronomist Sign Up</Link></li>
              <li><Link href="/privacy" className="hover:text-[#0E2A1C] transition-colors">Data Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[#0E2A1C]/6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[#7E8D84]">
          <p>© {new Date().getFullYear()} AgriSense Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-xs text-[#16432C]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              Inference Engines Operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
