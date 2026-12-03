import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Home,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  User,
} from 'lucide-react';
import {
  DayflowAppIcon,
  DayflowFavicon,
  DayflowHorizontalLogo,
  DayflowPrimaryLogo,
  DayflowSymbol,
} from '../brand/DayflowLogos';

type PlacementTab =
  | 'login'
  | 'register'
  | 'dashboard'
  | 'mobile'
  | 'loading'
  | 'favicon';

const TABS: { id: PlacementTab; label: string }[] = [
  { id: 'login', label: 'Animated Login' },
  { id: 'register', label: 'Registration' },
  { id: 'dashboard', label: 'Dashboard Sidebar' },
  { id: 'mobile', label: 'Mobile Navigation' },
  { id: 'loading', label: 'Loading Screen' },
  { id: 'favicon', label: 'Browser Favicon' },
];

interface TaskItem {
  id: string;
  time: string;
  title: string;
  category: string;
  done: boolean;
}

const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', time: '07:30', title: 'Morning mobility & hydration', category: 'Routine', done: true },
  { id: 't2', time: '09:00', title: 'Deep work: Product architecture review', category: 'Focus', done: true },
  { id: 't3', time: '11:30', title: 'Finalize Q2 personal milestones', category: 'Planning', done: false },
  { id: 't4', time: '16:00', title: 'Evening run & recovery log', category: 'Health', done: false },
];

export const AppPlacementsSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PlacementTab>('login');

  // Animated Login state
  const [loginAnimKey, setLoginAnimKey] = useState(0);
  const [loginEmail, setLoginEmail] = useState('alex@dayflow.app');
  const [loginPass, setLoginPass] = useState('••••••••••••');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Registration state
  const [regName, setRegName] = useState('Jordan Rivera');
  const [regEmail, setRegEmail] = useState('jordan@dayflow.app');
  const [regPass, setRegPass] = useState('Flow2026!');
  const [regGoal, setRegGoal] = useState<'Deep Work' | 'Habit Building' | 'Life Balance'>('Habit Building');
  const [regDone, setRegDone] = useState(false);

  // Dashboard state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [dashNav, setDashNav] = useState<'flow' | 'habits' | 'blocks' | 'settings'>('flow');
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);

  // Mobile state
  const [mobileTab, setMobileTab] = useState<'today' | 'habits' | 'focus' | 'profile'>('today');

  // Loading screen state
  const [loaderKey, setLoaderKey] = useState(0);
  const [loadProgress, setLoadProgress] = useState(0);

  useEffect(() => {
    if (activeTab !== 'loading') return;
    setLoadProgress(0);
    const interval = setInterval(() => {
      setLoadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 4);
      });
    }, 55);
    return () => clearInterval(interval);
  }, [activeTab, loaderKey]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.includes('@') || loginPass.length < 4) {
      setLoginError('Enter a valid email address and password.');
      return;
    }
    setLoginError('');
    setActiveTab('dashboard');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.includes('@')) return;
    setRegDone(true);
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <section id="previews" className="py-20 lg:py-24 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#38BDF8] mb-3">
              03. Brand Application
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
              Live Product Placements
            </h2>
            <p className="mt-3 text-base text-[#94A3B8] max-w-2xl leading-relaxed">
              Consistent proportions, spacing, and polarity across authentication, desktop workspace, mobile touch navigation, splash loading, and browser tabs.
            </p>
          </div>
        </div>

        {/* Interactive Placement Switcher */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0D1B30] border border-white/10 mb-8"
          role="tablist"
          aria-label="DAYFLOW application placements"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Interactive Stage Viewport */}
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30] overflow-hidden">
          {/* 1. ANIMATED LOGIN SCREEN */}
          {activeTab === 'login' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
              {/* Left Brand Panel */}
              <div className="lg:col-span-6 bg-[#071426] p-10 sm:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
                <div className="flex items-center justify-between">
                  <DayflowHorizontalLogo key={`login-logo-${loginAnimKey}`} polarity="dark" size="md" animated />
                  <button
                    type="button"
                    onClick={() => setLoginAnimKey((k) => k + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Intro</span>
                  </button>
                </div>

                <div className="my-12 flex flex-col items-start gap-6">
                  <DayflowSymbol key={`login-sym-${loginAnimKey}`} size={72} polarity="dark" animated />
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
                      Structure your day with calm precision.
                    </h3>
                    <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed max-w-md">
                      Sign in to continue your morning routines, focus blocks, and habit streaks across desktop and mobile.
                    </p>
                  </div>
                </div>

                <p className="text-xs tracking-[0.2em] uppercase text-[#94A3B8]">
                  ORGANIZE YOUR DAY. SHAPE YOUR LIFE.
                </p>
              </div>

              {/* Right Sign-in Form */}
              <div className="lg:col-span-6 p-10 sm:p-14 flex items-center justify-center bg-[#0D1B30]">
                <form onSubmit={handleLoginSubmit} className="w-full max-w-sm space-y-5">
                  <div>
                    <h4 className="font-display text-xl font-semibold text-[#F8FAFC]">Welcome back</h4>
                    <p className="text-xs text-[#94A3B8] mt-1">Sign in to your DAYFLOW workspace</p>
                  </div>

                  {loginError && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                      {loginError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="login-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPass ? 'text' : 'password'}
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass((v) => !v)}
                        aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-sm font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Sign In to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-center text-xs text-[#94A3B8]">
                    New to DAYFLOW?{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('register')}
                      className="text-[#38BDF8] hover:underline font-medium cursor-pointer"
                    >
                      Create an account
                    </button>
                  </p>
                </form>
              </div>
            </div>
          )}

          {/* 2. REGISTRATION SCREEN */}
          {activeTab === 'register' && (
            <div className="min-h-[560px] bg-[#071426] p-8 sm:p-14 flex items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D1B30] p-8 sm:p-10">
                <div className="flex flex-col items-center text-center mb-8">
                  <DayflowPrimaryLogo polarity="dark" size="sm" showTagline />
                </div>

                {regDone ? (
                  <div className="text-center space-y-5 py-4">
                    <div className="w-12 h-12 rounded-full bg-[#2563EB]/20 border border-[#38BDF8]/40 flex items-center justify-center mx-auto">
                      <Check className="w-6 h-6 text-[#38BDF8]" />
                    </div>
                    <div>
                      <h4 className="font-display text-lg font-semibold text-[#F8FAFC]">
                        Workspace Ready for {regName}
                      </h4>
                      <p className="text-xs text-[#94A3B8] mt-1.5">
                        Primary rhythm configured for {regGoal}.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('dashboard')}
                        className="px-4 py-2 text-xs font-medium rounded-lg bg-[#2563EB] text-[#F8FAFC] hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        Open Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegDone(false)}
                        className="px-4 py-2 text-xs font-medium rounded-lg border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        Reset Form
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                        Full name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                        Email address
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="reg-pass" className="text-xs font-medium text-[#94A3B8]">
                          Password
                        </label>
                        <span className="text-[11px] font-mono text-[#38BDF8]">
                          {regPass.length >= 8 ? 'Strong' : 'Minimum 8 chars'}
                        </span>
                      </div>
                      <input
                        id="reg-pass"
                        type="password"
                        value={regPass}
                        onChange={(e) => setRegPass(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                        Primary focus
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#071426] border border-white/10">
                        {(['Deep Work', 'Habit Building', 'Life Balance'] as const).map((goal) => (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => setRegGoal(goal)}
                            className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                              regGoal === goal
                                ? 'bg-[#2563EB] text-[#F8FAFC]'
                                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                            }`}
                          >
                            {goal}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-sm font-medium text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Create DAYFLOW Account
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* 3. DASHBOARD SIDEBAR & WORKSPACE */}
          {activeTab === 'dashboard' && (
            <div className="flex flex-col md:flex-row min-h-[560px] bg-[#071426]">
              {/* Sidebar */}
              <aside
                className={`border-b md:border-b-0 md:border-r border-white/10 bg-[#071426] flex flex-col justify-between transition-all duration-200 ${
                  sidebarCollapsed ? 'md:w-[76px]' : 'md:w-[250px]'
                }`}
              >
                <div>
                  <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
                    {sidebarCollapsed ? (
                      <div className="mx-auto">
                        <DayflowSymbol size={30} polarity="dark" />
                      </div>
                    ) : (
                      <DayflowHorizontalLogo polarity="dark" size="sm" />
                    )}
                    <button
                      type="button"
                      onClick={() => setSidebarCollapsed((c) => !c)}
                      aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                      className="hidden md:inline-flex p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                    >
                      {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                    </button>
                  </div>

                  <nav className="p-3 space-y-1">
                    {[
                      { id: 'flow' as const, label: "Today's Flow", icon: Compass },
                      { id: 'habits' as const, label: 'Daily Habits', icon: Layers },
                      { id: 'blocks' as const, label: 'Time Blocks', icon: Calendar },
                      { id: 'settings' as const, label: 'Preferences', icon: Settings },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = dashNav === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDashNav(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0D1B30] text-[#F8FAFC] border border-white/10'
                              : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 border border-transparent'
                          } ${sidebarCollapsed ? 'justify-center' : ''}`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#38BDF8]' : ''}`} />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="p-4 border-t border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#2563EB]/20 border border-[#38BDF8]/30 flex items-center justify-center text-xs font-semibold text-[#38BDF8] shrink-0">
                    AJ
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F8FAFC] truncate">Alex Jordan</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">Personal Workspace</p>
                    </div>
                  )}
                </div>
              </aside>

              {/* Main Workspace Content */}
              <div className="flex-1 bg-[#0D1B30] flex flex-col">
                <div className="h-16 px-6 border-b border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <span>DAYFLOW</span>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#F8FAFC] font-medium">
                      {dashNav === 'flow'
                        ? "Today's Flow"
                        : dashNav === 'habits'
                          ? 'Daily Habits'
                          : dashNav === 'blocks'
                            ? 'Time Blocks'
                            : 'Preferences'}
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#38BDF8]">
                    {completedCount}/{tasks.length} completed
                  </div>
                </div>

                <div className="p-6 sm:p-8 flex-1 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl bg-[#071426] border border-white/10 p-4">
                      <p className="text-xs text-[#94A3B8]">Daily Progress</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-1">
                        {Math.round((completedCount / tasks.length) * 100)}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#071426] border border-white/10 p-4">
                      <p className="text-xs text-[#94A3B8]">Focus Streak</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-1">
                        14 Days
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#071426] border border-white/10 p-4">
                      <p className="text-xs text-[#94A3B8]">Next Block</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-1">
                        11:30
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#071426] border border-white/10 overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
                      <h4 className="font-display text-sm font-semibold text-[#F8FAFC]">
                        Daily Continuity Queue
                      </h4>
                      <span className="text-xs text-[#94A3B8]">Click items to toggle state</span>
                    </div>
                    <div className="divide-y divide-white/10">
                      {tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleTask(task.id)}
                          className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03] text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {task.done ? (
                              <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-[#94A3B8] shrink-0" />
                            )}
                            <span className="font-mono text-xs tabular-nums text-[#94A3B8] shrink-0">
                              {task.time}
                            </span>
                            <span
                              className={`text-sm truncate ${
                                task.done ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <span className="text-xs text-[#94A3B8] shrink-0">{task.category}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. MOBILE NAVIGATION & APP ICON PLACEMENT */}
          {activeTab === 'mobile' && (
            <div className="p-8 sm:p-12 bg-[#071426] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F8FAFC]">
                    Thumb-Zone Mobile Architecture
                  </h3>
                  <p className="mt-2.5 text-sm text-[#94A3B8] leading-relaxed">
                    The compact D-Flow icon anchors the mobile top bar while primary destinations stay comfortably within thumb reach along the bottom navigation strip.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0D1B30] p-6 flex items-center gap-5">
                  <DayflowAppIcon size={68} />
                  <div>
                    <p className="font-display text-sm font-semibold text-[#F8FAFC]">Home Screen Icon</p>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      1:1 rounded square · High-contrast silhouette on light or dark wallpapers
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 flex justify-center">
                {/* 375px Mobile Viewport Mockup */}
                <div className="w-full max-w-[356px] h-[540px] rounded-[32px] border-[3px] border-white/15 bg-[#071426] flex flex-col overflow-hidden">
                  {/* Mobile Top Bar */}
                  <div className="h-14 px-5 border-b border-white/10 bg-[#071426] flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                      <DayflowSymbol size={24} polarity="dark" />
                      <span className="font-display text-sm font-semibold tracking-wide text-[#F8FAFC]">
                        {mobileTab === 'today'
                          ? 'Today'
                          : mobileTab === 'habits'
                            ? 'Habits'
                            : mobileTab === 'focus'
                              ? 'Focus'
                              : 'Profile'}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                      {completedCount}/{tasks.length}
                    </span>
                  </div>

                  {/* Mobile Scroll Body */}
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#0D1B30]">
                    <div className="rounded-2xl bg-[#071426] border border-white/10 p-4">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">Current Rhythm</p>
                      <p className="font-display text-lg font-semibold text-[#F8FAFC] mt-1">
                        {mobileTab === 'today' && 'Morning Continuity'}
                        {mobileTab === 'habits' && '14-Day Streak Active'}
                        {mobileTab === 'focus' && '45:00 Deep Session'}
                        {mobileTab === 'profile' && 'Alex Jordan'}
                      </p>
                    </div>

                    {tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="w-full min-h-[56px] rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {task.done ? (
                            <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0" />
                          ) : (
                            <Circle className="w-5 h-5 text-[#94A3B8] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className={`text-xs font-medium truncate ${task.done ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'}`}>
                              {task.title}
                            </p>
                            <p className="text-[11px] font-mono tabular-nums text-[#94A3B8] mt-0.5">
                              {task.time} · {task.category}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Mobile Bottom Tab Bar */}
                  <div className="h-16 px-2 border-t border-white/10 bg-[#071426] grid grid-cols-4 items-center shrink-0">
                    {[
                      { id: 'today' as const, label: 'Today', icon: Home },
                      { id: 'habits' as const, label: 'Habits', icon: Layers },
                      { id: 'focus' as const, label: 'Focus', icon: Clock },
                      { id: 'profile' as const, label: 'Profile', icon: User },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = mobileTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMobileTab(tab.id)}
                          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer ${
                            isActive ? 'text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. APPLICATION LOADING SCREEN */}
          {activeTab === 'loading' && (
            <div className="min-h-[520px] bg-[#071426] p-8 sm:p-14 flex flex-col items-center justify-between">
              <div className="w-full flex items-center justify-between">
                <span className="text-xs text-[#94A3B8]">Splash & Cold-Start Sequence</span>
                <button
                  type="button"
                  onClick={() => setLoaderKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay Splash</span>
                </button>
              </div>

              <div className="my-12 flex flex-col items-center gap-7">
                <DayflowPrimaryLogo
                  key={`splash-${loaderKey}`}
                  polarity="dark"
                  size="lg"
                  showTagline
                  animated
                />

                <div className="w-56 space-y-2.5">
                  <div className="h-1 w-full rounded-full bg-[#0D1B30] overflow-hidden border border-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-75"
                      style={{ width: `${loadProgress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
                    <span>{loadProgress < 100 ? 'Syncing daily flow' : 'Workspace ready'}</span>
                    <span className="text-[#38BDF8]">{loadProgress}%</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#94A3B8]">
                Compositor-only transforms and stroke path drawing ensure smooth 60fps initialization.
              </p>
            </div>
          )}

          {/* 6. BROWSER FAVICON PREVIEW */}
          {activeTab === 'favicon' && (
            <div className="p-8 sm:p-14 bg-[#071426] space-y-8 min-h-[520px]">
              <div className="max-w-2xl">
                <h3 className="font-display text-xl font-semibold text-[#F8FAFC]">
                  Browser Tab & Bookmark Reproduction
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                  Tested at native 16×16 tab dimensions across both dark and light browser chrome themes. This live page already serves the DAYFLOW vector favicon in your browser tab.
                </p>
              </div>

              {/* Dark Browser Chrome Mock */}
              <div className="rounded-xl border border-white/15 bg-[#0D1B30] overflow-hidden">
                <div className="px-4 pt-3 bg-[#050E1B] border-b border-white/10 flex items-end gap-2">
                  <div className="flex items-center gap-1.5 pb-3 pr-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  </div>
                  <div className="px-4 py-2 rounded-t-lg bg-[#0D1B30] border-t border-x border-white/10 flex items-center gap-2.5 min-w-[200px]">
                    <DayflowFavicon size={16} />
                    <span className="text-xs font-medium text-[#F8FAFC] truncate">DAYFLOW — Today&apos;s Flow</span>
                  </div>
                  <div className="px-4 py-2 rounded-t-lg flex items-center gap-2.5 text-[#94A3B8] min-w-[160px]">
                    <span className="w-3.5 h-3.5 rounded-sm bg-white/10" />
                    <span className="text-xs truncate">Documentation</span>
                  </div>
                </div>
                <div className="px-4 py-2.5 flex items-center gap-3 text-xs font-mono text-[#94A3B8]">
                  <span>https://app.dayflow.io/today</span>
                </div>
              </div>

              {/* Light Browser Chrome Mock */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 pt-3 bg-slate-100 border-b border-slate-200 flex items-end gap-2">
                  <div className="flex items-center gap-1.5 pb-3 pr-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  </div>
                  <div className="px-4 py-2 rounded-t-lg bg-white border-t border-x border-slate-200 flex items-center gap-2.5 min-w-[200px]">
                    <DayflowFavicon size={16} />
                    <span className="text-xs font-medium text-slate-900 truncate">DAYFLOW — Sign In</span>
                  </div>
                  <div className="px-4 py-2 rounded-t-lg flex items-center gap-2.5 text-slate-500 min-w-[160px]">
                    <DayflowFavicon size={16} withFrame={false} />
                    <span className="text-xs truncate">DAYFLOW (Transparent)</span>
                  </div>
                </div>
                <div className="px-4 py-2.5 flex items-center gap-3 text-xs font-mono text-slate-500">
                  <span>https://dayflow.io/login</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
