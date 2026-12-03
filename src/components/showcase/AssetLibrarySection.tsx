import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  DayflowAppIcon,
  DayflowFavicon,
  DayflowHorizontalLogo,
  DayflowPrimaryLogo,
  DayflowSymbol,
  DayflowWordmark,
} from '../brand/DayflowLogos';
import {
  buildAppIconSvg,
  buildFaviconSvg,
  buildHorizontalSvg,
  buildPrimarySvg,
  buildSymbolSvg,
  buildWordmarkSvg,
  downloadSvgFile,
} from '../../utils/svgExport';

interface AssetRow {
  id: string;
  name: string;
  filename: string;
  spec: string;
  bgClass: string;
  preview: React.ReactNode;
  svg: () => string;
}

const ASSETS: AssetRow[] = [
  {
    id: 'primary-dark',
    name: 'Primary Lockup (Dark)',
    filename: 'dayflow-primary-dark.svg',
    spec: '220 × 120 · Symbol + Wordmark',
    bgClass: 'bg-[#071426] border-white/10',
    preview: <DayflowPrimaryLogo polarity="dark" size="sm" />,
    svg: () => buildPrimarySvg('dark'),
  },
  {
    id: 'primary-light',
    name: 'Primary Lockup (Light)',
    filename: 'dayflow-primary-light.svg',
    spec: '220 × 120 · Symbol + Wordmark',
    bgClass: 'bg-[#F8FAFC] border-slate-200',
    preview: <DayflowPrimaryLogo polarity="light" size="sm" />,
    svg: () => buildPrimarySvg('light'),
  },
  {
    id: 'horizontal-dark',
    name: 'Horizontal Lockup (Dark)',
    filename: 'dayflow-horizontal-dark.svg',
    spec: '280 × 64 · Sidebar & Nav',
    bgClass: 'bg-[#071426] border-white/10',
    preview: <DayflowHorizontalLogo polarity="dark" size="sm" />,
    svg: () => buildHorizontalSvg('dark'),
  },
  {
    id: 'horizontal-light',
    name: 'Horizontal Lockup (Light)',
    filename: 'dayflow-horizontal-light.svg',
    spec: '280 × 64 · Light Headers',
    bgClass: 'bg-[#F8FAFC] border-slate-200',
    preview: <DayflowHorizontalLogo polarity="light" size="sm" />,
    svg: () => buildHorizontalSvg('light'),
  },
  {
    id: 'symbol-color',
    name: 'Icon Symbol (Brand)',
    filename: 'dayflow-symbol.svg',
    spec: '64 × 64 · Standalone D-Flow',
    bgClass: 'bg-[#071426] border-white/10',
    preview: <DayflowSymbol size={44} polarity="dark" />,
    svg: () => buildSymbolSvg('dark'),
  },
  {
    id: 'wordmark-dark',
    name: 'Vector Wordmark (Dark)',
    filename: 'dayflow-wordmark-dark.svg',
    spec: '191 × 28 · Pure Path Glyphs',
    bgClass: 'bg-[#071426] border-white/10',
    preview: <DayflowWordmark height={18} polarity="dark" />,
    svg: () => buildWordmarkSvg('dark'),
  },
  {
    id: 'mono-white',
    name: 'Monochrome (Pure White)',
    filename: 'dayflow-monochrome-white.svg',
    spec: '280 × 64 · #FFFFFF Lockup',
    bgClass: 'bg-[#000000] border-white/15',
    preview: <DayflowHorizontalLogo polarity="mono-white" size="sm" />,
    svg: () => buildHorizontalSvg('mono-white'),
  },
  {
    id: 'mono-black',
    name: 'Monochrome (Pure Black)',
    filename: 'dayflow-monochrome-black.svg',
    spec: '280 × 64 · #000000 Lockup',
    bgClass: 'bg-[#FFFFFF] border-slate-200',
    preview: <DayflowHorizontalLogo polarity="mono-black" size="sm" />,
    svg: () => buildHorizontalSvg('mono-black'),
  },
  {
    id: 'app-icon',
    name: 'Application Icon (1:1)',
    filename: 'dayflow-app-icon.svg',
    spec: '128 × 128 · Rounded Square',
    bgClass: 'bg-[#0D1B30] border-white/10',
    preview: <DayflowAppIcon size={48} />,
    svg: () => buildAppIconSvg(),
  },
  {
    id: 'favicon',
    name: 'Browser Favicon',
    filename: 'dayflow-favicon.svg',
    spec: '32 × 32 · Simplified Mark',
    bgClass: 'bg-[#0D1B30] border-white/10',
    preview: <DayflowFavicon size={32} />,
    svg: () => buildFaviconSvg(),
  },
];

export const AssetLibrarySection: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <section id="assets" className="py-20 lg:py-24 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#38BDF8] mb-3">
              04. Deliverables
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
              Reusable SVG Vector Assets
            </h2>
            <p className="mt-3 text-base text-[#94A3B8] max-w-2xl leading-relaxed">
              Every symbol, wordmark, lockup, application icon, and favicon is authored as clean, dependency-free SVG path artwork ready for production.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ASSETS.map((asset) => (
            <div
              key={asset.id}
              className="rounded-2xl border border-white/10 bg-[#0D1B30] p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-5"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`w-28 h-20 rounded-xl border flex items-center justify-center p-3 shrink-0 ${asset.bgClass}`}
                >
                  {asset.preview}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                    {asset.name}
                  </h3>
                  <p className="text-xs font-mono text-[#94A3B8] truncate mt-1">{asset.filename}</p>
                  <p className="text-[11px] font-mono tabular-nums text-[#38BDF8] mt-1">{asset.spec}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 justify-end">
                <button
                  type="button"
                  onClick={() => handleCopy(asset.id, asset.svg())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-[#F8FAFC] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedId === asset.id ? (
                    <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === asset.id ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(asset.filename, asset.svg())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
