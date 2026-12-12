import { useState } from 'react';
import { Search } from 'lucide-react';

const EMOJI_CATEGORIES = [
  {
    name: 'Smileys',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
      '🙂', '😉', '😌', '😍', '🥰', '😘', '😋', '😛', '😜', '🤪',
      '😎', '🤩', '🥳', '😏', '😒', '😔', '😢', '😭', '😤', '😡',
      '🤯', '😱', '😳', '🥺', '🤔', '🤫', '🤭', '😴', '🤒', '🤕',
    ],
  },
  {
    name: 'Gestures',
    emojis: [
      '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👋', '🤚',
      '👏', '🙌', '🙏', '🤝', '💪', '🫶', '❤️', '🧡', '💛', '💚',
      '💙', '💜', '🖤', '🤍', '💔', '❤️‍🔥', '✨', '🔥', '💯', '🎉',
    ],
  },
  {
    name: 'Objects',
    emojis: [
      '💬', '📢', '🔔', '📌', '📎', '📁', '📝', '💻', '📱', '🎧',
      '📷', '🎥', '🚀', '⚡', '🌟', '☀️', '🌙', '☕', '🍕', '🏆',
    ],
  },
];

export default function EmojiPickerPopover({ onSelect, className = '' }) {
  const [activeCategory, setActiveCategory] = useState(0);
  const [search, setSearch] = useState('');

  const allEmojis = EMOJI_CATEGORIES.flatMap((c) => c.emojis);
  const displayEmojis = search.trim()
    ? allEmojis
    : EMOJI_CATEGORIES[activeCategory].emojis;

  return (
    <div
      className={`w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-3 animate-slide-up ${className}`}
    >
      <div className="relative mb-2.5">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Browse emojis..."
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        />
      </div>

      {!search.trim() && (
        <div className="flex items-center gap-1 mb-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          {EMOJI_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setActiveCategory(idx)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                activeCategory === idx
                  ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-8 gap-1 max-h-48 overflow-y-auto pr-0.5">
        {displayEmojis.map((emoji, idx) => (
          <button
            key={`${emoji}-${idx}`}
            type="button"
            onClick={() => onSelect(emoji)}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-transform active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
