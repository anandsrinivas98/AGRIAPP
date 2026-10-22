import React from 'react';
import { ShieldCheck, Zap, Layers, TrendingUp } from 'lucide-react';

export const LiveMetricsV2: React.FC = () => {
  const stats = [
    {
      label: 'Cultivated Land Analyzed',
      value: '2.4M+',
      unit: 'Acres',
      icon: <Layers className="w-4 h-4 text-[#16432C]" />,
    },
    {
      label: 'Diagnostic Scan Speed',
      value: '<120',
      unit: 'ms/leaf',
      icon: <Zap className="w-4 h-4 text-[#D97706]" />,
    },
    {
      label: 'Verified Model Accuracy',
      value: '99.2%',
      unit: 'EfficientNet-B0',
      icon: <ShieldCheck className="w-4 h-4 text-[#16432C]" />,
    },
    {
      label: 'Average Harvest Yield Gain',
      value: '+28%',
      unit: 'season/season',
      icon: <TrendingUp className="w-4 h-4 text-[#D97706]" />,
    },
  ];

  return (
    <section className="border-y border-[#0E2A1C]/8 bg-white/70 backdrop-blur-sm py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 divide-y md:divide-y-0 md:divide-x divide-[#0E2A1C]/8">
          {stats.map((stat, i) => (
            <div key={stat.label} className={`flex flex-col ${i > 0 ? 'pt-4 md:pt-0 md:pl-8' : ''}`}>
              <div className="flex items-center gap-1.5 text-xs text-[#526057] mb-1 font-medium">
                {stat.icon}
                <span>{stat.label}</span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0E2A1C] font-mono">
                  {stat.value}
                </span>
                <span className="text-xs text-[#7E8D84] font-medium">{stat.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
