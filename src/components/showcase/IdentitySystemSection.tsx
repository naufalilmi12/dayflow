import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DayflowHorizontalLogo } from '../brand/DayflowLogos';

interface ColorToken {
  name: string;
  role: string;
  hex: string;
  rgb: string;
  textClass: string;
  borderClass: string;
}

const BRAND_COLORS: ColorToken[] = [
  {
    name: 'Primary Navy',
    role: '60% Canvas Foundation',
    hex: '#071426',
    rgb: '7, 20, 38',
    textClass: 'text-[#F8FAFC]',
    borderClass: 'border-white/15',
  },
  {
    name: 'Secondary Navy',
    role: '30% Elevated Surface',
    hex: '#0D1B30',
    rgb: '13, 27, 48',
    textClass: 'text-[#F8FAFC]',
    borderClass: 'border-white/15',
  },
  {
    name: 'Electric Blue',
    role: 'Primary Action & Flow Origin',
    hex: '#2563EB',
    rgb: '37, 99, 235',
    textClass: 'text-[#F8FAFC]',
    borderClass: 'border-transparent',
  },
  {
    name: 'Cyan',
    role: 'Continuity Accent & Focus',
    hex: '#38BDF8',
    rgb: '56, 189, 248',
    textClass: 'text-[#071426]',
    borderClass: 'border-transparent',
  },
  {
    name: 'White',
    role: 'Primary Typography & Mark',
    hex: '#F8FAFC',
    rgb: '248, 250, 252',
    textClass: 'text-[#071426]',
    borderClass: 'border-slate-200',
  },
  {
    name: 'Muted Gray',
    role: 'Secondary Metadata & Guides',
    hex: '#94A3B8',
    rgb: '148, 163, 184',
    textClass: 'text-[#071426]',
    borderClass: 'border-transparent',
  },
];

export const IdentitySystemSection: React.FC = () => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const copyColor = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex((prev) => (prev === hex ? null : prev)), 1600);
    } catch {
      setCopiedHex(null);
    }
  };

  return (
    <section id="identity" className="py-20 lg:py-24 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6">
        <div className="mb-12">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#38BDF8] mb-3">
            02. Color & Typography
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
            Color Architecture & Geometric Type
          </h2>
          <p className="mt-3 text-base text-[#94A3B8] max-w-2xl leading-relaxed">
            Deep nocturnal navy grounds the workspace for sustained focus, while Electric Blue and Cyan highlight active momentum and daily continuity.
          </p>
        </div>

        {/* Color Swatches Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {BRAND_COLORS.map((color) => (
            <button
              key={color.hex}
              type="button"
              onClick={() => copyColor(color.hex)}
              className="group text-left rounded-2xl border border-white/10 bg-[#0D1B30] overflow-hidden transition-colors hover:border-[#38BDF8]/40 cursor-pointer"
            >
              <div
                className={`h-24 p-4 flex items-end justify-between border-b ${color.borderClass}`}
                style={{ backgroundColor: color.hex }}
              >
                <span className={`font-mono text-xs font-medium tabular-nums ${color.textClass}`}>
                  {color.hex}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium opacity-80 group-hover:opacity-100 transition-opacity ${color.textClass}`}
                >
                  {copiedHex === color.hex ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </span>
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">{color.name}</h3>
                  <p className="text-xs text-[#94A3B8] mt-1">{color.role}</p>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                  rgb({color.rgb})
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Typography & Clearspace Spec */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30] p-8">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#94A3B8] mb-5">
              Typography System
            </p>
            <div className="space-y-6">
              <div className="pb-6 border-b border-white/10">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                    Outfit Geometric Display
                  </span>
                  <span className="text-xs font-mono text-[#38BDF8] shrink-0">Display / Headings</span>
                </div>
                <p className="text-sm text-[#94A3B8] tracking-[0.22em] uppercase mt-3">
                  ORGANIZE YOUR DAY. SHAPE YOUR LIFE.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-mono text-[#38BDF8] mb-2">UI & Body · Plus Jakarta Sans</p>
                  <p className="text-sm text-[#F8FAFC] leading-relaxed">
                    Clean geometric proportions designed for dense schedules, habit streaks, and effortless multi-hour scanning.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#38BDF8] mb-2">Metrics · JetBrains Mono</p>
                  <p className="font-mono text-2xl font-medium tabular-nums text-[#F8FAFC]">
                    06:30 — 09:00
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">Tabular numerals for time blocks</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1B30] p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#94A3B8] mb-5">
                Clearspace & Proportions
              </p>
              <div className="rounded-xl bg-[#071426] border border-dashed border-[#38BDF8]/35 p-8 flex items-center justify-center relative">
                <div className="border border-dashed border-white/20 px-6 py-4">
                  <DayflowHorizontalLogo polarity="dark" size="md" />
                </div>
                <span className="absolute top-2.5 left-3 text-[10px] font-mono tabular-nums text-[#38BDF8]">
                  0.5x margin
                </span>
                <span className="absolute bottom-2.5 right-3 text-[10px] font-mono tabular-nums text-[#94A3B8]">
                  x = symbol height
                </span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Min Digital Width</span>
              <span className="font-mono tabular-nums text-[#F8FAFC]">120px lockup · 32px icon · 16px favicon</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
