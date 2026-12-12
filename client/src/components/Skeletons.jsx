export function ConversationListSkeleton() {
  return (
    <div className="space-y-2 p-3">
      {Array.from({ length: 7 }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-3 p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 animate-pulse"
        >
          <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="flex justify-between">
              <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-10 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
            <div className="h-3 w-44 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MessageListSkeleton() {
  return (
    <div className="space-y-4 p-6">
      {[false, true, false, false, true].map((isOwn, idx) => (
        <div key={idx} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} animate-pulse`}>
          <div
            className={`h-12 rounded-2xl ${
              isOwn
                ? 'w-56 bg-brand-500/20 dark:bg-brand-500/25'
                : 'w-64 bg-slate-200/80 dark:bg-slate-800'
            }`}
          />
        </div>
      ))}
    </div>
  );
}

export function AdminCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="h-32 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 animate-pulse"
        >
          <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-700 mb-4" />
          <div className="h-8 w-20 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}
