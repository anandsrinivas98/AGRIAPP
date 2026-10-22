'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ButtonV2 } from '../ui/ButtonV2';
import { springSnappy, springTactile } from '../ui/motion';
import { Sprout, Menu, X, ArrowUpRight } from 'lucide-react';

export const NavbarV2: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Intelligence', href: '#intelligence' },
    { label: 'Diagnostics', href: '#diagnostics' },
    { label: 'Commodity Markets', href: '#markets' },
    { label: 'Operations', href: '#operations' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full h-[68px] bg-[#F8F7F4]/80 backdrop-blur-md border-b border-[#0E2A1C]/8 transition-all">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 group select-none">
          <div className="w-9 h-9 rounded-xl bg-[#0E2A1C] text-white flex items-center justify-center shadow-sm group-hover:bg-[#16432C] transition-colors">
            <Sprout className="w-5 h-5 text-[#86efac]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-semibold text-base tracking-tight text-[#0E2A1C]">AgriSense</span>
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-[#0E2A1C]/6 text-[#0E2A1C]/70">v2.0</span>
          </div>
        </Link>

        {/* Desktop Single-Line Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-white/70 px-3 py-1.5 rounded-full border border-[#0E2A1C]/6 shadow-sm">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="px-3.5 py-1.5 text-xs font-medium text-[#4A5850] hover:text-[#0E2A1C] hover:bg-[#0E2A1C]/5 rounded-full transition-all duration-150"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Primary Action */}
        <div className="hidden md:flex items-center gap-3">
          <Link href="/auth/login" className="text-xs font-medium text-[#4A5850] hover:text-[#0E2A1C] px-3 py-2 transition-colors">
            Sign In
          </Link>
          <Link href="/auth/register">
            <ButtonV2 size="sm" variant="primary" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Get Started
            </ButtonV2>
          </Link>
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex md:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-[#0E2A1C] hover:bg-[#0E2A1C]/5 transition-colors focus:outline-none"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={springTactile}
            className="md:hidden absolute top-[68px] left-0 right-0 bg-[#F8F7F4] border-b border-[#0E2A1C]/10 p-5 shadow-lg"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#121814] hover:bg-[#0E2A1C]/5 rounded-xl transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-3 mt-2 border-t border-[#0E2A1C]/8 flex flex-col gap-2.5">
                <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                  <ButtonV2 variant="secondary" size="md" className="w-full">
                    Sign In
                  </ButtonV2>
                </Link>
                <Link href="/auth/register" onClick={() => setMobileMenuOpen(false)}>
                  <ButtonV2 variant="primary" size="md" className="w-full">
                    Launch Application
                  </ButtonV2>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
