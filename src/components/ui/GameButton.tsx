import React from 'react';
import { cn } from '../../utils/cn';
import { sounds } from '../../utils/soundEffects';

export type GameButtonVariant = 'amber' | 'glass' | 'cyan' | 'ghost' | 'danger';
export type GameButtonSize = 'sm' | 'md' | 'lg';

export interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  suppressSound?: boolean;
}

export const GameButton: React.FC<GameButtonProps> = ({
  children,
  className,
  variant = 'glass',
  size = 'md',
  icon,
  iconPosition = 'left',
  fullWidth = false,
  suppressSound = false,
  disabled,
  onClick,
  onMouseEnter,
  ...props
}) => {
  const sizeClasses: Record<GameButtonSize, string> = {
    sm: 'text-xs px-3.5 py-1.5 gap-2 rounded-lg',
    md: 'text-xs px-5 py-2.5 gap-2.5 rounded-lg',
    lg: 'text-sm px-7 py-3.5 gap-3 rounded-lg font-semibold',
  };

  const variantClasses: Record<GameButtonVariant, string> = {
    amber: 'btn-amber-gold text-[#05070B] font-bold',
    glass: 'btn-glass-pill',
    cyan: 'bg-[#35C6F4]/15 border border-[#35C6F4] text-[#35C6F4] hover:bg-[#35C6F4]/25 hover:border-[#7dd3fc] hover:shadow-[0_0_16px_rgba(53,198,244,0.3)] transition-all font-medium uppercase tracking-wider',
    danger:
      'bg-[#EF6464]/20 border border-[#EF6464]/60 text-red-100 hover:bg-[#EF6464]/30 hover:border-[#EF6464] hover:shadow-[0_0_16px_rgba(239,100,100,0.3)] transition-all font-medium uppercase tracking-wider',
    ghost:
      'bg-transparent text-[#A5B1C2] hover:text-[#F1F5FA] hover:bg-white/5 border border-transparent transition-all uppercase tracking-wider',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!suppressSound && !disabled) {
      if (variant === 'amber') {
        sounds.playClick(1400);
      } else {
        sounds.playClick(1100);
      }
    }
    if (onClick) onClick(e);
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!suppressSound && !disabled) {
      sounds.playHover();
    }
    if (onMouseEnter) onMouseEnter(e);
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200',
        sizeClasses[size],
        variantClasses[variant],
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      {...props}
    >
      {icon && iconPosition === 'left' && <span className="inline-flex shrink-0">{icon}</span>}
      <span className="truncate">{children}</span>
      {icon && iconPosition === 'right' && <span className="inline-flex shrink-0">{icon}</span>}
    </button>
  );
};
