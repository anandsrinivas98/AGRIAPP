'use client';

import React from 'react';
import {
  NavbarV2,
  HeroV2,
  LiveMetricsV2,
  BentoFeaturesV2,
  CTASectionV2,
  FooterV2,
} from '@/components';

export default function V2LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <NavbarV2 />
      <main className="flex-grow">
        <HeroV2 />
        <LiveMetricsV2 />
        <BentoFeaturesV2 />
        <CTASectionV2 />
      </main>
      <FooterV2 />
    </div>
  );
}
