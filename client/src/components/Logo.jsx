import { Waves } from 'lucide-react';

export default function Logo({ size = 'md', showText = true, className = '' }) {
  const sizes = {
    sm: { box: 'w-8 h-8 rounded-xl', icon: 'w-4 h-4', text: 'text-base' },
    md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', text: 'text-xl' },
    lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${s.box} gradient-bg flex items-center justify-center text-white shadow-glow relative overflow-hidden`}
      >
        <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity" />
        <Waves className={s.icon} strokeWidth={2.4} />
      </div>
      {showText && (
        <span className={`${s.text} font-extrabold tracking-tight text-slate-900 dark:text-white`}>
          CHAT<span className="gradient-text">WAVE</span>
        </span>
      )}
    </div>
  );
}
