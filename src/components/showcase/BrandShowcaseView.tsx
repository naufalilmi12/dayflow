import React, { useState } from 'react';
import { ArrowDownRight, ArrowLeft, Check, Copy, Download, Grid, RotateCcw, X } from 'lucide-react';
import { DayflowHorizontalLogo, DayflowPrimaryLogo } from '../brand/DayflowLogos';
import { LogoSystemSection } from './LogoSystemSection';
import { IdentitySystemSection } from './IdentitySystemSection';
import { AppPlacementsSection } from './AppPlacementsSection';
import { AssetLibrarySection } from './AssetLibrarySection';
import {
  buildAppIconSvg,
  buildFaviconSvg,
  buildHorizontalSvg,
  buildPrimarySvg,
  buildSymbolSvg,
  buildWordmarkSvg,
  downloadSvgFile,
} from '../../utils/svgExport';

interface BrandShowcaseViewProps {
  onBackToAuth?: () => void;
  embedded?: boolean;
}

export const BrandShowcaseView: React.FC<BrandShowcaseViewProps> = ({
  onBackToAuth,
  embedded = false,
}) => {
  const [heroGrid, setHeroGrid] = useState(false);
  const [heroAnimKey, setHeroAnimKey] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const reactUsageSnippet = `import {
  DayflowSymbol,
  DayflowWordmark,
  DayflowPrimaryLogo,
  DayflowHorizontalLogo,
  DayflowAppIcon,
  DayflowFavicon,
} from './components/brand/DayflowLogos';`;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(reactUsageSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className={embedded ? '' : 'relative z-10 min-h-screen bg-[#071426] text-[#F8FAFC] flex flex-col'}>
      {!embedded && (
        <header className="sticky top-0 z-40 bg-[#071426]/90 backdrop-blur-md border-b border-white/10">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-4 shrink-0">
              {onBackToAuth && (
                <button
                  type="button"
                  onClick={onBackToAuth}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
              <a href="#logos" className="whitespace-nowrap shrink-0">
                <DayflowHorizontalLogo polarity="dark" size="sm" />
              </a>
            </div>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
              <a href="#logos" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Logos
              </a>
              <a href="#identity" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Identity
              </a>
              <a href="#previews" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Placements
              </a>
              <a href="#assets" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Assets
              </a>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Export Kit
              </button>
            </div>
          </div>
        </header>
      )}

      <main className="flex-1">
        {/* Hero Section */}
        <section className={embedded ? 'py-8' : 'py-16 sm:py-24'}>
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#38BDF8] mb-4">
                  Brand Identity &amp; Vector System
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#F8FAFC] text-balance">
                  Organize your day. Shape your life.
                </h2>
                <p className="mt-5 text-base text-[#94A3B8] leading-relaxed max-w-xl">
                  An original geometric visual identity for DAYFLOW. Built around a continuous D-Flow mark that unites structure, daily rhythm, and forward momentum across every digital touchpoint.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#previews"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] transition-colors whitespace-nowrap"
                  >
                    <span>Explore App Placements</span>
                    <ArrowDownRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-white/15 text-[#F8FAFC] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export SVG Kit</span>
                  </button>
                </div>

                <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#94A3B8]">
                  <span>Personal Life Management</span>
                  <span aria-hidden="true">·</span>
                  <span>6 Color Tokens</span>
                  <span aria-hidden="true">·</span>
                  <span>10 Scalable SVG Assets</span>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0D1B30] p-8 sm:p-10 flex flex-col justify-between min-h-[380px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-[#94A3B8]">Primary Identity Specimen</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHeroGrid((g) => !g)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        heroGrid
                          ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
                          : 'border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroAnimKey((k) => k + 1)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Animate</span>
                    </button>
                  </div>
                </div>

                <div className="my-10 py-10 rounded-xl bg-[#071426] border border-white/10 flex items-center justify-center">
                  <DayflowPrimaryLogo
                    key={`hero-${heroAnimKey}`}
                    polarity="dark"
                    size="lg"
                    showTagline
                    animated
                    showGrid={heroGrid}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>Geometric D-Flow Symbol + Custom Wordmark</span>
                  <span className="font-mono tabular-nums text-[#38BDF8]">64×64 Base</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <LogoSystemSection />
        <IdentitySystemSection />
        <AppPlacementsSection />
        <AssetLibrarySection />
      </main>

      {exportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-kit-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0D1B30] p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="export-kit-title" className="font-display text-xl font-semibold text-[#F8FAFC]">
                  Export DAYFLOW Brand Kit
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Download production-ready SVG files or import reusable React components.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                aria-label="Close export modal"
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Primary Logo SVG', file: 'dayflow-primary-dark.svg', fn: () => buildPrimarySvg('dark') },
                { label: 'Horizontal Logo SVG', file: 'dayflow-horizontal-dark.svg', fn: () => buildHorizontalSvg('dark') },
                { label: 'Symbol Only SVG', file: 'dayflow-symbol.svg', fn: () => buildSymbolSvg('dark') },
                { label: 'Wordmark SVG', file: 'dayflow-wordmark-dark.svg', fn: () => buildWordmarkSvg('dark') },
                { label: 'App Icon 1:1 SVG', file: 'dayflow-app-icon.svg', fn: () => buildAppIconSvg() },
                { label: 'Browser Favicon SVG', file: 'dayflow-favicon.svg', fn: () => buildFaviconSvg() },
              ].map((item) => (
                <button
                  key={item.file}
                  type="button"
                  onClick={() => downloadSvgFile(item.file, item.fn())}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 hover:border-[#38BDF8]/40 text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <span className="truncate">{item.label}</span>
                  <Download className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8]">React Component Import</span>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy Import'}</span>
                </button>
              </div>
              <pre className="text-[11px] font-mono text-[#F8FAFC] overflow-x-auto leading-relaxed">
                {reactUsageSnippet}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
