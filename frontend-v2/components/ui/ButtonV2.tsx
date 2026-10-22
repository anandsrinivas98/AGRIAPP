'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { springTactile } from './motion';

interface ButtonV2Props extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary' | 'amber' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  className?: string;
}

export const ButtonV2: React.FC<ButtonV2Props> = ({
  variant = 'primary',
  size = 'md',
  children,
  icon,
  iconPosition = 'right',
  className = '',
  ...props
}) => {
  const baseStyles =
    'relative inline-flex items-center justify-center font-medium select-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0E2A1C] whitespace-nowrap cursor-pointer';

  const sizeStyles: Record<string, string> = {
    sm: 'text-xs px-3.5 py-1.5 rounded-lg gap-1.5',
    md: 'text-sm px-5 py-2.5 rounded-xl gap-2',
    lg: 'text-base px-6 py-3.5 rounded-xl gap-2.5',
  };

  const variantStyles: Record<string, string> = {
    primary:
      'bg-[#0E2A1C] hover:bg-[#16432C] text-white shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_12px_rgba(14,42,28,0.15)] border border-white/10 active:bg-[#0B2116]',
    secondary:
      'bg-white hover:bg-[#F5F3EE] text-[#121814] border border-[#0E2A1C]/12 shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:bg-[#EAE6DD]',
    amber:
      'bg-[#D97706] hover:bg-[#B45309] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_4px_14px_rgba(217,119,6,0.22)] active:bg-[#92400E]',
    ghost:
      'bg-transparent hover:bg-[#0E2A1C]/5 text-[#121814] active:bg-[#0E2A1C]/10',
  };

  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      transition={springTactile}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
      {icon && iconPosition === 'right' && <span className="shrink-0">{icon}</span>}
    </motion.button>
  );
};
