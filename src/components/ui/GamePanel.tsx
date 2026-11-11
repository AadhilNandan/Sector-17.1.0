import React from 'react';
import { cn } from '../../utils/cn';

export interface GamePanelProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  variant?: 'solid' | 'subtle' | 'highlight' | 'elevated';
}

export const GamePanel: React.FC<GamePanelProps> = ({
  children,
  className,
  title,
  subtitle,
  headerAction,
  variant = 'solid',
  ...props
}) => {
  const variantClass = {
    solid: 'glass-panel',
    subtle: 'bg-[#0B1422]/65 backdrop-blur-md border border-white/8 shadow-xl',
    highlight: 'glass-panel-highlight',
    elevated: 'glass-panel-elevated',
  }[variant];

  return (
    <div className={cn('relative rounded-[14px] overflow-hidden', variantClass, className)} {...props}>
      {(title || headerAction) && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8 bg-[#080D16]/40">
          <div>
            {title && (
              <h3 className="font-display text-xs md:text-sm font-semibold tracking-wider uppercase text-[#F1F5FA]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="font-mono text-[10px] text-[#A5B1C2] mt-0.5 tracking-wide">{subtitle}</p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      <div className="p-5">{children}</div>
    </div>
  );
};
