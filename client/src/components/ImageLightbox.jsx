import { Download, X } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

export default function ImageLightbox({ image, onClose }) {
  if (!image) return null;
  const src = resolveAssetUrl(image.url || image);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-end gap-2 w-full mb-3">
          <a
            href={src}
            download={image.name || 'image'}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" />
            Download
          </a>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="Close preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={src}
          alt={image.name || 'Preview'}
          className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
        />
      </div>
    </div>
  );
}
