import React, { useState } from 'react';
import { Check, Copy, Download, Grid } from 'lucide-react';
import {
  BrandPolarity,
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

type SurfaceMode = 'dark' | 'light' | 'mono-white' | 'mono-black';

const SURFACE_OPTIONS: { id: SurfaceMode; label: string }[] = [
  { id: 'dark', label: 'Primary Navy' },
  { id: 'light', label: 'Light Canvas' },
  { id: 'mono-white', label: 'Mono White' },
  { id: 'mono-black', label: 'Mono Black' },
];

const ICON_SIZES = [32, 48, 64, 128] as const;

export const LogoSystemSection: React.FC = () => {
  const [surface, setSurface] = useState<SurfaceMode>('dark');
  const [showGrid, setShowGrid] = useState(false);
  const [iconScale, setIconScale] = useState<(typeof ICON_SIZES)[number]>(64);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isLightStage = surface === 'light' || surface === 'mono-black';
  const stageBg =
    surface === 'dark'
      ? 'bg-[#071426] border-white/10'
      : surface === 'mono-white'
        ? 'bg-[#000000] border-white/15'
        : surface === 'mono-black'
          ? 'bg-[#FFFFFF] border-slate-200'
          : 'bg-[#F8FAFC] border-slate-200';

  const stageCaption = isLightStage ? 'text-slate-600' : 'text-[#94A3B8]';
  const stageTitle = isLightStage ? 'text-[#071426]' : 'text-[#F8FAFC]';

  const handleCopy = async (id: string, svgString: string) => {
    try {
      await navigator.clipboard.writeText(svgString);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const polarity: BrandPolarity = surface;

  return (
    <section id="logos" className="py-20 lg:py-24 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#38BDF8] mb-3">
              01. Logo System
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
              Precision D-Flow Geometry
            </h2>
            <p className="mt-3 text-base text-[#94A3B8] max-w-2xl leading-relaxed">
              Constructed on a 64-unit architectural grid. The letter D splits along an ascending diagonal channel with an inner continuity wave, communicating daily rhythm and steady forward progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              className="inline-flex items-center p-1 rounded-lg bg-[#0D1B30] border border-white/10"
              role="group"
              aria-label="Logo surface mode"
            >
              {SURFACE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSurface(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    surface === opt.id
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowGrid((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showGrid
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
                  : 'bg-[#0D1B30] border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Construction Grid</span>
            </button>
          </div>
        </div>

        {/* Asymmetric Bento Grid of Core Logo Variations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. Primary Lockup (Col Span 7) */}
          <div className={`lg:col-span-7 rounded-2xl border p-8 flex flex-col justify-between min-h-[320px] transition-colors ${stageBg}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className={`font-display text-base font-semibold ${stageTitle}`}>Primary Logo</h3>
                <p className={`text-xs mt-1 ${stageCaption}`}>
                  D-Flow symbol · Uppercase vector wordmark · Tagline lockup
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('primary', buildPrimarySvg(polarity))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isLightStage
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 text-[#F8FAFC] hover:bg-white/5'
                  }`}
                >
                  {copiedId === 'primary' ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'primary' ? 'Copied' : 'Copy SVG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(`dayflow-primary-${surface}.svg`, buildPrimarySvg(polarity))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            <div className="py-10 flex items-center justify-center">
              <DayflowPrimaryLogo
                polarity={polarity}
                size="lg"
                showTagline
                showGrid={showGrid}
              />
            </div>

            <div className={`text-xs flex items-center gap-2 ${stageCaption}`}>
              <span>Clearspace 1.0x symbol height</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Min width 120px</span>
            </div>
          </div>

          {/* 2. Icon Logo & Symbol Isolation (Col Span 5) */}
          <div className={`lg:col-span-5 rounded-2xl border p-8 flex flex-col justify-between min-h-[320px] transition-colors ${stageBg}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className={`font-display text-base font-semibold ${stageTitle}`}>Icon Symbol</h3>
                <p className={`text-xs mt-1 ${stageCaption}`}>
                  Standalone mark · Mobile & compact surfaces
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('symbol', buildSymbolSvg(polarity))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isLightStage
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 text-[#F8FAFC] hover:bg-white/5'
                  }`}
                >
                  {copiedId === 'symbol' ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'symbol' ? 'Copied' : 'Copy SVG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(`dayflow-symbol-${surface}.svg`, buildSymbolSvg(polarity))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            <div className="py-8 flex items-center justify-center">
              <DayflowSymbol size={108} polarity={polarity} showGrid={showGrid} />
            </div>

            <div className={`text-xs flex items-center gap-2 ${stageCaption}`}>
              <span>64×64 vector coordinate base</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">9u uniform stroke</span>
            </div>
          </div>

          {/* 3. Horizontal Lockup (Col Span 7) */}
          <div className={`lg:col-span-7 rounded-2xl border p-8 flex flex-col justify-between min-h-[240px] transition-colors ${stageBg}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className={`font-display text-base font-semibold ${stageTitle}`}>Horizontal Lockup</h3>
                <p className={`text-xs mt-1 ${stageCaption}`}>
                  Navigation bars · Sidebars · Authentication headers
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('horizontal', buildHorizontalSvg(polarity))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isLightStage
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 text-[#F8FAFC] hover:bg-white/5'
                  }`}
                >
                  {copiedId === 'horizontal' ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'horizontal' ? 'Copied' : 'Copy SVG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(`dayflow-horizontal-${surface}.svg`, buildHorizontalSvg(polarity))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            <div className="py-8 flex items-center justify-center">
              <DayflowHorizontalLogo polarity={polarity} size="lg" />
            </div>

            <div className={`text-xs flex items-center gap-2 ${stageCaption}`}>
              <span>Optical gap 0.35× symbol</span>
              <span aria-hidden="true">·</span>
              <span>Separate reusable vector assets</span>
            </div>
          </div>

          {/* 4. Standalone Vector Wordmark (Col Span 5) */}
          <div className={`lg:col-span-5 rounded-2xl border p-8 flex flex-col justify-between min-h-[240px] transition-colors ${stageBg}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className={`font-display text-base font-semibold ${stageTitle}`}>Vector Wordmark</h3>
                <p className={`text-xs mt-1 ${stageCaption}`}>
                  Custom uppercase paths · Optical kerning
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('wordmark', buildWordmarkSvg(polarity))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isLightStage
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 text-[#F8FAFC] hover:bg-white/5'
                  }`}
                >
                  {copiedId === 'wordmark' ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'wordmark' ? 'Copied' : 'Copy SVG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(`dayflow-wordmark-${surface}.svg`, buildWordmarkSvg(polarity))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            <div className="py-8 flex items-center justify-center">
              <DayflowWordmark height={28} polarity={polarity} />
            </div>

            <div className={`text-xs flex items-center gap-2 ${stageCaption}`}>
              <span>Pure SVG &lt;path&gt; glyphs</span>
              <span aria-hidden="true">·</span>
              <span>Zero font dependency</span>
            </div>
          </div>

          {/* 5. Application Icon 1:1 & Size Verification (Col Span 7) */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30] p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">Application Icon</h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Square 1:1 rounded composition · Verified down to 32px
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center p-1 rounded-lg bg-[#071426] border border-white/10">
                  {ICON_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setIconScale(sz)}
                      className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                        iconScale === sz
                          ? 'bg-[#2563EB] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => downloadSvgFile('dayflow-app-icon.svg', buildAppIconSvg())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-8 py-4 px-4 rounded-xl bg-[#071426] border border-white/10">
              <div className="flex items-center justify-center w-36 h-36">
                <DayflowAppIcon size={iconScale} />
              </div>

              <div className="flex items-end gap-6 flex-1 justify-end pr-2">
                {ICON_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setIconScale(sz)}
                    className="flex flex-col items-center gap-2.5 group cursor-pointer"
                  >
                    <DayflowAppIcon
                      size={sz > 64 ? 64 : sz}
                      className={`transition-transform duration-200 group-hover:scale-105 ${
                        iconScale === sz ? 'ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-[#071426] rounded-[22%]' : ''
                      }`}
                    />
                    <span className="text-[11px] font-mono tabular-nums text-[#94A3B8] group-hover:text-[#F8FAFC]">
                      {sz}×{sz}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 6. Simplified Browser Favicon & Monochrome Contrast Pair (Col Span 5) */}
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1B30] p-8 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">Favicon & Monochrome</h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Simplified tab mark · Pure B&W reproduction
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadSvgFile('dayflow-favicon.svg', buildFaviconSvg())}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Favicon SVG</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 flex flex-col items-center justify-center gap-3">
                <div className="flex items-center gap-3">
                  <DayflowFavicon size={32} />
                  <DayflowFavicon size={16} />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">32px / 16px</span>
              </div>

              <div className="rounded-xl bg-[#000000] border border-white/15 p-4 flex flex-col items-center justify-center gap-3">
                <DayflowSymbol size={36} polarity="mono-white" />
                <span className="text-[11px] text-[#94A3B8]">Pure White</span>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-slate-200 p-4 flex flex-col items-center justify-center gap-3">
                <DayflowSymbol size={36} polarity="mono-black" />
                <span className="text-[11px] text-slate-700">Pure Black</span>
              </div>
            </div>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              The simplified favicon omits the inner wave stroke so the D-Flow silhouette remains sharp at 16×16 pixels.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
