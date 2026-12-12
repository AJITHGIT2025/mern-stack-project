import { resolveAssetUrl } from '../services/api';
import { getInitials } from '../utils/formatters';

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

const DOT_SIZES = {
  xs: 'w-2 h-2 border',
  sm: 'w-2.5 h-2.5 border-2',
  md: 'w-3 h-3 border-2',
  lg: 'w-3.5 h-3.5 border-2',
  xl: 'w-5 h-5 border-2',
};

const GRADIENTS = [
  'from-brand-500 to-indigo-600',
  'from-indigo-500 to-accent-600',
  'from-sky-500 to-brand-600',
  'from-violet-500 to-fuchsia-600',
  'from-blue-600 to-purple-600',
];

function pickGradient(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return GRADIENTS[sum % GRADIENTS.length];
}

export default function Avatar({
  src,
  name = '',
  size = 'md',
  isOnline,
  isGroup = false,
  className = '',
}) {
  const resolved = resolveAssetUrl(src);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const dotSize = DOT_SIZES[size] || DOT_SIZES.md;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {resolved ? (
        <img
          src={resolved}
          alt={name || 'Avatar'}
          className={`${sizeClass} rounded-full object-cover ring-2 ring-white/80 dark:ring-slate-800/90 bg-slate-200 dark:bg-slate-800`}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-full bg-gradient-to-br ${pickGradient(
            name
          )} text-white font-bold flex items-center justify-center ring-2 ring-white/80 dark:ring-slate-800/90 shadow-sm`}
        >
          {isGroup ? (name?.slice(0, 2) || 'GR').toUpperCase() : getInitials(name)}
        </div>
      )}

      {typeof isOnline === 'boolean' && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 ${dotSize} rounded-full border-white dark:border-slate-900 ${
            isOnline ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
          }`}
        />
      )}
    </div>
  );
}
