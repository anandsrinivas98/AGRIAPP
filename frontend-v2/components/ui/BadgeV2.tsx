import React from 'react';

interface BadgeV2Props {
  variant?: 'forest' | 'amber' | 'stone' | 'neutral';
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}

export const BadgeV2: React.FC<BadgeV2Props> = ({
  variant = 'forest',
  children,
  dot = true,
  className = '',
}) => {
  const variantStyles: Record<'forest' | 'amber' | 'stone' | 'neutral', string> = {
    forest: 'bg-[#EBF3EE] text-[#0E2A1C] border-[#16432C]/15',
    amber: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/20',
    stone: 'bg-[#EFECE6] text-[#2D3830] border-[#0E2A1C]/10',
    neutral: 'bg-white text-[#121814] border-[#0E2A1C]/10 shadow-[0_1px_2px_rgba(0,0,0,0.02)]',
  };

  const dotColors: Record<'forest' | 'amber' | 'stone' | 'neutral', string> = {
    forest: 'bg-[#1E5C3C]',
    amber: 'bg-[#D97706]',
    stone: 'bg-[#4A5850]',
    neutral: 'bg-[#0E2A1C]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border tracking-wide select-none ${variantStyles[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
      {children}
    </span>
  );
};
