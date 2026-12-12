import { MessageSquare } from 'lucide-react';

export default function EmptyState({
  icon: Icon = MessageSquare,
  title = 'Nothing here yet',
  description = 'Start a conversation or explore your workspace.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto animate-fade-in ${className}`}
    >
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500/15 to-accent-500/20 border border-brand-500/20 flex items-center justify-center mb-4 text-brand-500 dark:text-brand-400">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
        {description}
      </p>
      {action}
    </div>
  );
}
