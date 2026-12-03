import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Camera,
  CheckCircle2,
  Database,
  Download,
  Globe,
  Info,
  KeyRound,
  LogOut,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import {
  AccentColorPreference,
  DailyReminderSchedulePreference,
  DateFormatPreference,
  FirstDayOfWeekPreference,
  LanguagePreference,
  LayoutDensityPreference,
  NotificationPreferences,
  NotificationSoundPreference,
  ThemeModePreference,
  TimeFormatPreference,
  WorkspaceData,
  WorkspaceDefaultRoute,
  WorkspaceSettings,
} from '../../types/productivity';
import {
  buildWorkspaceExportPayload,
  createDefaultWorkspaceSettings,
  formatDisplayTime,
  formatLongDate,
  getTodayIsoDate,
  ImportedWorkspacePreview,
  parseAndValidateWorkspaceImport,
} from '../../utils/productivityStore';
import {
  BrowserNotificationStatus,
  playNotificationSound,
  requestBrowserNotificationPermission,
} from '../../utils/reminderEngine';

type SettingsSection =
  | 'profile'
  | 'appearance'
  | 'notifications'
  | 'general'
  | 'privacy'
  | 'account';

interface SettingsViewProps {
  data: WorkspaceData;
  userEmail: string;
  accountName: string;
  accountCreatedAt?: string;
  modeLabel: string;
  isLocalAccount: boolean;
  storageBytes: number;
  browserNotifStatus: BrowserNotificationStatus;
  onBrowserNotifChange: (next: BrowserNotificationStatus) => void;
  onUpdateSettings: (next: WorkspaceSettings) => void;
  onImportWorkspace: (imported: WorkspaceData) => void | Promise<void>;
  onResetSampleData: () => void | Promise<void>;
  onClearAllData: () => void | Promise<void>;
  onUpdatePassword?: (newPassword: string) => Promise<{ message: string }>;
  onSignOut: () => Promise<void>;
}

const ACCENT_OPTIONS: {
  id: AccentColorPreference;
  label: string;
  swatch: string;
  note: string;
}[] = [
  { id: 'electric', label: 'Electric Blue', swatch: '#2563EB', note: 'DAYFLOW Default' },
  { id: 'cyan', label: 'Luminous Cyan', swatch: '#0284C7', note: 'Crisp high-contrast sky' },
  { id: 'indigo', label: 'Deep Indigo', swatch: '#4F46E5', note: 'Focused twilight' },
  { id: 'emerald', label: 'Calm Emerald', swatch: '#059669', note: 'Balanced vitality' },
];

async function resizeAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function formatStorageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  userEmail,
  accountName,
  accountCreatedAt,
  modeLabel,
  isLocalAccount,
  storageBytes,
  browserNotifStatus,
  onBrowserNotifChange,
  onUpdateSettings,
  onImportWorkspace,
  onResetSampleData,
  onClearAllData,
  onUpdatePassword,
  onSignOut,
}) => {
  const { settings } = data;
  const isId = settings.language === 'id';
  const [section, setSection] = useState<SettingsSection>('profile');

  // Profile local edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(settings.displayNameOverride);
  const [emailInput, setEmailInput] = useState(settings.profileEmailOverride || userEmail);
  const [bioInput, setBioInput] = useState(settings.profileBio);
  const [avatarInput, setAvatarInput] = useState(settings.avatarDataUrl);
  const [profileError, setProfileError] = useState('');
  const [profileFeedback, setProfileFeedback] = useState('');
  const avatarFileRef = useRef<HTMLInputElement>(null);

  // Notifications feedback
  const [soundFeedback, setSoundFeedback] = useState('');

  // General feedback
  const [generalFeedback, setGeneralFeedback] = useState('');

  // Privacy & Data import/export/clear states
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<ImportedWorkspacePreview | null>(null);
  const [dataError, setDataError] = useState('');
  const [dataFeedback, setDataFeedback] = useState('');
  const [confirmAction, setConfirmAction] = useState<'reset_sample' | 'clear_all' | 'reset_prefs' | null>(null);

  // Account password change & sign out states
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [pwUpdateLoading, setPwUpdateLoading] = useState(false);
  const [pwUpdateMessage, setPwUpdateMessage] = useState('');
  const [pwUpdateError, setPwUpdateError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const effectiveName = settings.displayNameOverride.trim() || accountName;
  const effectiveEmail = settings.profileEmailOverride.trim() || userEmail;
  const initials = effectiveName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const systemDark = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }, []);

  const CATEGORIES: {
    id: SettingsSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'profile', label: isId ? 'Profil' : 'Profile', icon: User },
    { id: 'appearance', label: isId ? 'Tampilan' : 'Appearance', icon: Palette },
    { id: 'notifications', label: isId ? 'Notifikasi' : 'Notifications', icon: Bell },
    { id: 'general', label: isId ? 'Umum' : 'General', icon: Sliders },
    { id: 'privacy', label: isId ? 'Privasi & Data' : 'Privacy & Data', icon: Database },
    { id: 'account', label: isId ? 'Akun' : 'Account', icon: ShieldCheck },
  ];

  /* ---------------- PROFILE HANDLERS ---------------- */
  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setProfileError('Image must be smaller than 4 MB.');
      return;
    }
    try {
      const dataUrl = await resizeAvatarImage(file);
      setAvatarInput(dataUrl);
      setProfileError('');
      if (!editingProfile) {
        onUpdateSettings({ ...settings, avatarDataUrl: dataUrl });
        setProfileFeedback(isId ? 'Foto profil diperbarui.' : 'Profile picture updated.');
      }
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    const cleanEmail = emailInput.trim();
    const cleanBio = bioInput.trim();

    if (cleanName && cleanName.length < 2) {
      setProfileError('Display name must be at least 2 characters (or leave blank to use account default).');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    onUpdateSettings({
      ...settings,
      displayNameOverride: cleanName,
      profileEmailOverride: cleanEmail === userEmail ? '' : cleanEmail,
      profileBio: cleanBio.slice(0, 280),
      avatarDataUrl: avatarInput,
    });
    setProfileError('');
    setEditingProfile(false);
    setProfileFeedback(isId ? 'Perubahan profil disimpan.' : 'Profile changes saved.');
    window.setTimeout(() => setProfileFeedback(''), 2500);
  };

  /* ---------------- NOTIFICATIONS HANDLERS ---------------- */
  const updateNotif = (patch: Partial<NotificationPreferences>) => {
    onUpdateSettings({
      ...settings,
      notifications: { ...settings.notifications, ...patch },
    });
  };

  const handleRequestBrowserPermission = async () => {
    const next = await requestBrowserNotificationPermission();
    onBrowserNotifChange(next);
  };

  const handleTestSound = () => {
    if (settings.notifications.soundPreference === 'none') {
      setSoundFeedback('Sound is set to None. Choose Soft Chime or Gentle Pulse to preview.');
      return;
    }
    const ok = playNotificationSound(settings.notifications.soundPreference);
    setSoundFeedback(
      ok
        ? 'Played notification sound preview.'
        : 'Browser blocked audio playback or Web Audio is unsupported.',
    );
    window.setTimeout(() => setSoundFeedback(''), 2600);
  };

  /* ---------------- PRIVACY & DATA HANDLERS ---------------- */
  const handleExportData = () => {
    const payload = buildWorkspaceExportPayload(data, userEmail || 'local');
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayflow-backup-${getTodayIsoDate()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDataError('');
    setDataFeedback(
      isId
        ? 'Backup JSON berhasil diekspor.'
        : 'Personal workspace backup exported as JSON.',
    );
    window.setTimeout(() => setDataFeedback(''), 3000);
  };

  const handleImportFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const preview = parseAndValidateWorkspaceImport(text);
      setDataError('');
      setImportPreview(preview);
    } catch (err) {
      setImportPreview(null);
      setDataError(err instanceof Error ? err.message : 'Unable to validate backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    try {
      await onImportWorkspace(importPreview.data);
      setNameInput(importPreview.data.settings.displayNameOverride);
      setEmailInput(importPreview.data.settings.profileEmailOverride || userEmail);
      setBioInput(importPreview.data.settings.profileBio);
      setAvatarInput(importPreview.data.settings.avatarDataUrl);
      setImportPreview(null);
      setDataError('');
      setDataFeedback(
        isId
          ? 'Data backup berhasil divalidasi dan diimpor.'
          : 'Backup validated and imported cleanly.',
      );
      window.setTimeout(() => setDataFeedback(''), 3500);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to import backup.');
    }
  };

  const handleConfirmAction = async () => {
    try {
      if (confirmAction === 'reset_sample') {
        await onResetSampleData();
        setDataFeedback('Sample productivity data restored for this workspace.');
      } else if (confirmAction === 'clear_all') {
        await onClearAllData();
        setNameInput('');
        setEmailInput(userEmail);
        setBioInput('');
        setAvatarInput('');
        setDataFeedback('All local workspace data cleared.');
      } else if (confirmAction === 'reset_prefs') {
        const def = createDefaultWorkspaceSettings();
        onUpdateSettings(def);
        setNameInput(def.displayNameOverride);
        setEmailInput(userEmail);
        setBioInput(def.profileBio);
        setAvatarInput(def.avatarDataUrl);
        setGeneralFeedback('All settings restored to DAYFLOW defaults.');
        window.setTimeout(() => setGeneralFeedback(''), 3000);
      }
      setDataError('');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setConfirmAction(null);
    }
  };

  /* ---------------- ACCOUNT HANDLERS ---------------- */
  const handleDirectPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLocalAccount || !onUpdatePassword) return;
    setPwUpdateError('');
    setPwUpdateMessage('');

    if (newPasswordInput.length < 8) {
      setPwUpdateError('New password must be at least 8 characters long.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPwUpdateError('Password confirmation does not match.');
      return;
    }

    setPwUpdateLoading(true);
    try {
      const res = await onUpdatePassword(newPasswordInput);
      setPwUpdateMessage(res.message);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setPwUpdateError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwUpdateLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">
          {isId ? 'Pengaturan & Notifikasi' : 'Settings & Notifications'}
        </h1>
        <p className="text-xs text-[#94A3B8] mt-1">
          {isId
            ? 'Kelola profil lokal, tema tampilan, preferensi pengingat, format umum, dan pencadangan data'
            : 'Manage your workspace profile, theme appearance, reminder schedules, general preferences, and data portability'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Category Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-2.5">
          <nav
            aria-label="Settings categories"
            className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
          >
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = section === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSection(cat.id)}
                  className={`min-h-[42px] px-3.5 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Settings Active Content Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* ---------------- 1. PROFILE SETTINGS ---------------- */}
          {section === 'profile' && (
            <section
              aria-label="Profile settings"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative shrink-0">
                    {avatarInput ? (
                      <img
                        src={avatarInput}
                        alt={effectiveName}
                        className="w-16 h-16 rounded-2xl object-cover border border-[#38BDF8]/40"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#2563EB]/20 border border-[#38BDF8]/40 flex items-center justify-center font-display text-xl font-semibold text-[#38BDF8]">
                        {initials || 'DF'}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => avatarFileRef.current?.click()}
                      aria-label="Upload profile picture"
                      className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[#2563EB] text-[#F8FAFC] flex items-center justify-center shadow-md hover:bg-[#1D4ED8] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={avatarFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFile}
                      className="hidden"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h2 className="font-display text-lg font-semibold text-[#F8FAFC] truncate">
                      {effectiveName}
                    </h2>
                    <p className="text-xs text-[#94A3B8] truncate">{effectiveEmail}</p>
                    {settings.profileBio && (
                      <p className="text-xs text-[#CBD5E1] line-clamp-2 max-w-xl">
                        {settings.profileBio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {avatarInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarInput('');
                        onUpdateSettings({ ...settings, avatarDataUrl: '' });
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/15 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(settings.displayNameOverride);
                      setEmailInput(settings.profileEmailOverride || userEmail);
                      setBioInput(settings.profileBio);
                      setAvatarInput(settings.avatarDataUrl);
                      setProfileError('');
                      setEditingProfile((v) => !v);
                    }}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer"
                  >
                    {editingProfile
                      ? isId
                        ? 'Batal Edit'
                        : 'Cancel Edit'
                      : isId
                        ? 'Edit Profil'
                        : 'Edit Profile'}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#071426] px-4 py-3 text-xs text-[#94A3B8]">
                <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>
                  {isId
                    ? 'Profil dan pengaturan tampilan Anda tersimpan otomatis secara lokal di browser.'
                    : 'Your profile details and preferences are saved locally in this browser and persist across sessions.'}
                </span>
              </div>

              {profileError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{profileError}</span>
                </div>
              )}

              {profileFeedback && (
                <div className="flex items-center gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#2563EB]/15 px-4 py-3 text-xs text-[#F8FAFC]">
                  <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />
                  <span>{profileFeedback}</span>
                </div>
              )}

              {editingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="prof-name" className="block text-xs font-medium text-[#F8FAFC]">
                        {isId ? 'Nama Pengguna' : 'Display Name'}
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        placeholder={accountName}
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          if (profileError) setProfileError('');
                        }}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="prof-email" className="block text-xs font-medium text-[#F8FAFC]">
                        {isId ? 'Email Profil Lokal' : 'Profile Email'}
                      </label>
                      <input
                        id="prof-email"
                        type="email"
                        placeholder={userEmail}
                        value={emailInput}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          if (profileError) setProfileError('');
                        }}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="prof-bio" className="block text-xs font-medium text-[#F8FAFC]">
                        {isId ? 'Bio Singkat' : 'Short Bio'}
                      </label>
                      <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                        {bioInput.length}/280
                      </span>
                    </div>
                    <textarea
                      id="prof-bio"
                      rows={3}
                      maxLength={280}
                      placeholder="Write a concise personal focus statement or role..."
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                    >
                      {isId ? 'Simpan Profil' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                    <span className="text-[#94A3B8]">Display Name</span>
                    <p className="text-sm font-medium text-[#F8FAFC]">{effectiveName}</p>
                  </div>
                  <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                    <span className="text-[#94A3B8]">Email</span>
                    <p className="text-sm font-medium text-[#F8FAFC]">{effectiveEmail}</p>
                  </div>
                  <div className="sm:col-span-2 rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                    <span className="text-[#94A3B8]">Short Bio</span>
                    <p className="text-xs text-[#E2E8F0] leading-relaxed">
                      {settings.profileBio || 'No bio added yet. Click Edit Profile to add a short introduction.'}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ---------------- 2. APPEARANCE SETTINGS ---------------- */}
          {section === 'appearance' && (
            <section
              aria-label="Appearance settings"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  {isId ? 'Pengaturan Tampilan' : 'Appearance'}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Customize theme mode, brand accent highlight, and layout spacing across DAYFLOW
                </p>
              </div>

              {/* Theme Mode */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-[#F8FAFC]">Theme Mode</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'dark' as ThemeModePreference,
                        title: 'Dark Mode',
                        desc: 'Signature DAYFLOW deep navy (#071426)',
                      },
                      {
                        id: 'light' as ThemeModePreference,
                        title: 'Light Mode',
                        desc: 'Crisp high-contrast slate daylight',
                      },
                      {
                        id: 'system' as ThemeModePreference,
                        title: 'System Default',
                        desc: `Follows OS (${systemDark ? 'Dark' : 'Light'} active)`,
                      },
                    ]
                  ).map((opt) => {
                    const active = settings.themeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, themeMode: opt.id })}
                        className={`rounded-xl border p-4 text-left transition-colors cursor-pointer space-y-1 ${
                          active
                            ? 'bg-[#2563EB]/15 border-[#38BDF8]/55'
                            : 'bg-[#071426] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#F8FAFC]">{opt.title}</p>
                        <p className="text-[11px] text-[#94A3B8]">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-[#F8FAFC]">Accent Color</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACCENT_OPTIONS.map((opt) => {
                    const active = settings.accentColor === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, accentColor: opt.id })}
                        className={`rounded-xl border p-3.5 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2563EB]/15 border-[#38BDF8]/55'
                            : 'bg-[#071426] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-lg shrink-0 border border-white/20"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F8FAFC]">{opt.label}</p>
                          <p className="text-[11px] text-[#94A3B8]">{opt.note}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layout Density */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-[#F8FAFC]">Layout Density</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: 'comfortable' as LayoutDensityPreference,
                        title: 'Comfortable Layout',
                        desc: 'Generous breathing room between panels and cards',
                      },
                      {
                        id: 'compact' as LayoutDensityPreference,
                        title: 'Compact Layout',
                        desc: 'Tighter spacing to view more schedule & task rows at once',
                      },
                    ]
                  ).map((opt) => {
                    const active = settings.layoutDensity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, layoutDensity: opt.id })}
                        className={`rounded-xl border p-4 text-left transition-colors cursor-pointer space-y-1 ${
                          active
                            ? 'bg-[#2563EB]/15 border-[#38BDF8]/55'
                            : 'bg-[#071426] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#F8FAFC]">{opt.title}</p>
                        <p className="text-[11px] text-[#94A3B8]">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ---------------- 3. NOTIFICATION PREFERENCES ---------------- */}
          {section === 'notifications' && (
            <section
              aria-label="Notification preferences"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  {isId ? 'Preferensi Notifikasi' : 'Notification Preferences'}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Configure in-app reminders and browser desktop alerts while your DAYFLOW workspace is open
                </p>
              </div>

              {/* Honest Browser Permission Status */}
              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#F8FAFC]">
                      Browser Desktop Notifications:{' '}
                      <span
                        className={
                          browserNotifStatus === 'granted'
                            ? 'text-emerald-300'
                            : browserNotifStatus === 'denied'
                              ? 'text-rose-300'
                              : 'text-[#38BDF8]'
                        }
                      >
                        {browserNotifStatus === 'granted'
                          ? 'Permission Granted'
                          : browserNotifStatus === 'denied'
                            ? 'Blocked by Browser'
                            : browserNotifStatus === 'unsupported'
                              ? 'Not Supported in This Browser'
                              : 'Permission Not Granted Yet'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      {browserNotifStatus === 'granted'
                        ? 'Desktop notifications can fire while DAYFLOW is open in your browser. Background OS push when the browser tab is closed is not active.'
                        : browserNotifStatus === 'denied'
                          ? 'Browser notifications are currently blocked. In-app reminder banners and the header bell still work inside the active tab; enable site notifications in browser settings to receive desktop alerts.'
                          : browserNotifStatus === 'unsupported'
                            ? 'Your current browser does not expose the Notification API. Only in-app reminder banners inside the open tab are available.'
                            : 'Until permission is granted, only in-app reminder banners and the notification bell are active inside DAYFLOW.'}
                    </p>
                  </div>

                  {browserNotifStatus === 'default' && (
                    <button
                      type="button"
                      onClick={handleRequestBrowserPermission}
                      className="min-h-[38px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] shrink-0 cursor-pointer"
                    >
                      Enable Browser Permission
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Reminder Category Toggles */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-[#F8FAFC]">
                  Reminder Categories
                </span>
                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#071426] overflow-hidden">
                  {(
                    [
                      {
                        key: 'taskReminder',
                        title: 'Task Reminder',
                        desc: 'Alert for overdue tasks and tasks due today after reminder time',
                      },
                      {
                        key: 'scheduleReminder',
                        title: 'Schedule Reminder',
                        desc: 'Alert before scheduled calendar blocks start',
                      },
                      {
                        key: 'habitReminder',
                        title: 'Habit Reminder',
                        desc: 'Alert for daily or scheduled habits not yet completed today',
                      },
                      {
                        key: 'goalDeadlineReminder',
                        title: 'Goal Deadline Reminder',
                        desc: 'Alert when active personal goals are due within 3 days',
                      },
                      {
                        key: 'dailyReviewReminder',
                        title: 'Daily Review Reminder',
                        desc: 'Prompt to record your evening reflection & journal entry',
                      },
                    ] as const
                  ).map((item) => {
                    const enabled = settings.notifications[item.key];
                    return (
                      <div
                        key={item.key}
                        className="px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F8FAFC]">{item.title}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={item.title}
                          onClick={() => updateNotif({ [item.key]: !enabled })}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                            enabled ? 'bg-[#2563EB]' : 'bg-white/15'
                          }`}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Timing, Schedule & Sound */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="notif-time" className="block text-xs font-medium text-[#F8FAFC]">
                    Reminder Time
                  </label>
                  <input
                    id="notif-time"
                    type="time"
                    value={settings.notifications.reminderTime}
                    onChange={(e) =>
                      updateNotif({ reminderTime: e.target.value || '09:00' })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="notif-schedule"
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    Daily Reminder Schedule
                  </label>
                  <select
                    id="notif-schedule"
                    value={settings.notifications.dailyReminderSchedule}
                    onChange={(e) =>
                      updateNotif({
                        dailyReminderSchedule: e.target.value as DailyReminderSchedulePreference,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="daily">Every Day</option>
                    <option value="weekdays">Weekdays Only (Mon–Fri)</option>
                    <option value="weekends">Weekends Only (Sat–Sun)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="notif-sound" className="block text-xs font-medium text-[#F8FAFC]">
                    Notification Sound
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="notif-sound"
                      value={settings.notifications.soundPreference}
                      onChange={(e) =>
                        updateNotif({
                          soundPreference: e.target.value as NotificationSoundPreference,
                        })
                      }
                      className="flex-1 min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                    >
                      <option value="none">Muted (None)</option>
                      <option value="chime">Soft Chime</option>
                      <option value="pulse">Gentle Pulse</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleTestSound}
                      aria-label="Preview notification sound"
                      title="Preview notification sound"
                      className="min-w-[42px] min-h-[42px] rounded-xl border border-white/15 bg-[#071426] hover:border-[#38BDF8]/45 flex items-center justify-center text-[#38BDF8] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {soundFeedback && (
                <p className="text-xs text-[#38BDF8]">{soundFeedback}</p>
              )}
            </section>
          )}

          {/* ---------------- 4. GENERAL SETTINGS ---------------- */}
          {section === 'general' && (
            <section
              aria-label="General settings"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                    {isId ? 'Pengaturan Umum' : 'General Settings'}
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Language, date &amp; time formatting, calendar start day, and default startup view
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset_prefs')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
              </div>

              {generalFeedback && (
                <div className="flex items-center gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#2563EB]/15 px-4 py-3 text-xs text-[#F8FAFC]">
                  <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />
                  <span>{generalFeedback}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="gen-lang" className="block text-xs font-medium text-[#F8FAFC]">
                    Language Preference
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="gen-lang"
                      value={settings.language}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          language: e.target.value as LanguagePreference,
                        })
                      }
                      className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                    >
                      <option value="en">English (US)</option>
                      <option value="id">Bahasa Indonesia</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gen-datefmt" className="block text-xs font-medium text-[#F8FAFC]">
                    Date Format
                  </label>
                  <select
                    id="gen-datefmt"
                    value={settings.dateFormat}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        dateFormat: e.target.value as DateFormatPreference,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="MMM d, yyyy">Dec 2, 2026 (MMM d, yyyy)</option>
                    <option value="dd/MM/yyyy">02/12/2026 (DD/MM/YYYY)</option>
                    <option value="MM/dd/yyyy">12/02/2026 (MM/DD/YYYY)</option>
                    <option value="yyyy-MM-dd">2026-12-02 (YYYY-MM-DD)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gen-timefmt" className="block text-xs font-medium text-[#F8FAFC]">
                    Time Format
                  </label>
                  <select
                    id="gen-timefmt"
                    value={settings.timeFormat}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        timeFormat: e.target.value as TimeFormatPreference,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="24h">24-hour ({formatDisplayTime('16:30', '24h')})</option>
                    <option value="12h">12-hour ({formatDisplayTime('16:30', '12h')})</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gen-firstday" className="block text-xs font-medium text-[#F8FAFC]">
                    First Day of Week
                  </label>
                  <select
                    id="gen-firstday"
                    value={settings.firstDayOfWeek}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        firstDayOfWeek: e.target.value as FirstDayOfWeekPreference,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="monday">Monday</option>
                    <option value="sunday">Sunday</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="gen-defaultview"
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    Default Dashboard View
                  </label>
                  <select
                    id="gen-defaultview"
                    value={settings.defaultDashboardView}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        defaultDashboardView: e.target.value as WorkspaceDefaultRoute,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="dashboard">Main Dashboard Overview</option>
                    <option value="schedule">Schedule &amp; Calendar</option>
                    <option value="tasks">Task Manager</option>
                    <option value="habits">Habit Tracker</option>
                    <option value="goals">Personal Goals</option>
                    <option value="analytics">Analytics &amp; Statistics</option>
                    <option value="review">Daily Review &amp; Journal</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="gen-hours" className="text-xs font-medium text-[#F8FAFC]">
                    Daily Productive Focus Target
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#38BDF8]">
                    {settings.dailyFocusTargetHours} hrs / day
                  </span>
                </div>
                <input
                  id="gen-hours"
                  type="range"
                  min={1}
                  max={12}
                  value={settings.dailyFocusTargetHours}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      dailyFocusTargetHours: Math.max(1, Math.min(12, Number(e.target.value))),
                    })
                  }
                  className="w-full accent-[#2563EB] cursor-pointer"
                />
              </div>

              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#94A3B8]">Live header preview</span>
                <span className="font-mono tabular-nums text-[#38BDF8]">
                  {formatLongDate(new Date())} · {formatDisplayTime('14:30', settings.timeFormat)}
                </span>
              </div>
            </section>
          )}

          {/* ---------------- 5. PRIVACY & DATA ---------------- */}
          {section === 'privacy' && (
            <section
              aria-label="Privacy and data management"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  {isId ? 'Privasi & Pengelolaan Data' : 'Privacy & Data'}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Export full JSON backups, validate and restore imported backups, or manage local storage
                </p>
              </div>

              {dataError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{dataError}</span>
                </div>
              )}

              {dataFeedback && (
                <div className="flex items-center gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#2563EB]/15 px-4 py-3 text-xs text-[#F8FAFC]">
                  <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />
                  <span>{dataFeedback}</span>
                </div>
              )}

              {/* Export & Import */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-3 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-[#F8FAFC]">Export Personal Data</h3>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      Download a structured JSON backup of your activities, tasks, habits, goals, journals, and preferences.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON Backup</span>
                  </button>
                </div>

                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-3 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-[#F8FAFC]">Import Personal Data</h3>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      Restore from a previously exported DAYFLOW JSON file. All records are schema-validated before applying.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => importFileRef.current?.click()}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Choose Backup File</span>
                  </button>
                  <input
                    ref={importFileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFileSelect}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Privacy Information */}
              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-[#F8FAFC]">Privacy &amp; Storage Architecture</h3>
                  <span className="font-mono text-[11px] text-[#38BDF8]">
                    Browser usage: {formatStorageBytes(storageBytes)}
                  </span>
                </div>
                <p className="text-[#94A3B8] leading-relaxed">
                  DAYFLOW operates 100% locally in your browser using{' '}
                  <span className="font-mono text-[#E2E8F0]">localStorage</span>. All activities, tasks, habits, goals, journals, and preferences stay on this device with no external server or cloud database uploads.
                </p>
              </div>

              {/* Danger / Reset Controls */}
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset_sample')}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Sample Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('clear_all')}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-medium text-red-200 hover:bg-red-500/20 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Local Data</span>
                </button>
              </div>
            </section>
          )}

          {/* ---------------- 6. ACCOUNT SETTINGS ---------------- */}
          {section === 'account' && (
            <section
              aria-label="Account settings"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  {isId ? 'Pengaturan Akun' : 'Account Settings'}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Local profile status, password protection, and session controls
                </p>
              </div>

              {/* Account Status Banner */}
              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[#38BDF8]" />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-[#F8FAFC]">
                      Account Status:{' '}
                      <span className="text-[#38BDF8]">
                        {isLocalAccount
                          ? 'Active Local Profile (PBKDF2 Protected)'
                          : 'Quick Local Workspace'}
                      </span>
                    </p>
                    <p className="text-[#94A3B8] leading-relaxed">
                      All session state and productivity records persist locally inside this browser&apos;s storage. Export a JSON backup periodically if you plan to clear browser site data or switch devices.
                    </p>
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                  <span className="text-[#94A3B8]">Profile Identifier</span>
                  <p className="text-sm font-medium text-[#F8FAFC]">{userEmail}</p>
                </div>
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                  <span className="text-[#94A3B8]">Storage Mode</span>
                  <p className="text-sm font-medium text-[#38BDF8]">{modeLabel}</p>
                </div>
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                  <span className="text-[#94A3B8]">Workspace Name</span>
                  <p className="text-sm font-medium text-[#F8FAFC]">{effectiveName}</p>
                </div>
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-1">
                  <span className="text-[#94A3B8]">Profile Created / Session</span>
                  <p className="text-sm font-mono tabular-nums text-[#F8FAFC]">
                    {accountCreatedAt
                      ? new Date(accountCreatedAt).toLocaleString()
                      : formatLongDate(new Date())}
                  </p>
                </div>
              </div>

              {/* Change Local Password */}
              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#38BDF8]" />
                  <h3 className="text-xs font-semibold text-[#F8FAFC]">Local Profile Password</h3>
                </div>

                {isLocalAccount && onUpdatePassword ? (
                  <form onSubmit={handleDirectPasswordUpdate} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="acct-new-pw"
                          className="block text-[11px] font-medium text-[#94A3B8]"
                        >
                          New Password
                        </label>
                        <input
                          id="acct-new-pw"
                          type="password"
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="acct-confirm-pw"
                          className="block text-[11px] font-medium text-[#94A3B8]"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="acct-confirm-pw"
                          type="password"
                          autoComplete="new-password"
                          placeholder="Re-enter password"
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>

                    {pwUpdateError && <p className="text-xs text-red-300">{pwUpdateError}</p>}
                    {pwUpdateMessage && (
                      <p className="text-xs text-emerald-300">{pwUpdateMessage}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={pwUpdateLoading}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer disabled:opacity-60"
                      >
                        {pwUpdateLoading ? 'Updating...' : 'Update Local Password'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    You entered directly via Quick Local Workspace without a password. Sign out and create a local profile if you want password protection on this browser.
                  </p>
                )}
              </div>

              {/* Session Exit / Logout */}
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#94A3B8]">
                  Return to the DAYFLOW sign-in screen (all local data stays saved in this browser).
                </span>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={async () => {
                    setSigningOut(true);
                    await onSignOut();
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-200 inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>
                    {signingOut
                      ? 'Closing...'
                      : isLocalAccount
                        ? 'Sign Out'
                        : 'Exit Workspace'}
                  </span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Import Validation Confirmation Modal */}
      {importPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setImportPreview(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-4 shadow-2xl">
            <h2
              id="import-confirm-title"
              className="font-display text-base font-semibold text-[#F8FAFC]"
            >
              Import Validated Backup?
            </h2>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              The backup passed schema validation and will replace your current workspace records with:
            </p>
            <div className="rounded-xl bg-[#071426] border border-white/10 p-3.5 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-[#E2E8F0]">
              <span>{importPreview.counts.activities} activities</span>
              <span>{importPreview.counts.tasks} tasks</span>
              <span>{importPreview.counts.habits} habits</span>
              <span>{importPreview.counts.goals} goals</span>
              <span className="col-span-2 text-[#38BDF8]">
                {importPreview.counts.reviews} journal &amp; review entries
              </span>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
              >
                Confirm Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Clear Data / Restore Sample / Reset Preferences */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmAction(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-4 shadow-2xl">
            <h2
              id="confirm-action-title"
              className="font-display text-base font-semibold text-[#F8FAFC]"
            >
              {confirmAction === 'clear_all'
                ? 'Clear All Local Workspace Data?'
                : confirmAction === 'reset_sample'
                  ? 'Restore Sample Workspace Data?'
                  : 'Reset Settings to Default?'}
            </h2>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {confirmAction === 'clear_all'
                ? 'This will permanently erase all activities, tasks, habits, goals, journals, and custom settings stored locally for this profile. Consider exporting a JSON backup first.'
                : confirmAction === 'reset_sample'
                  ? 'This will replace your current local records with DAYFLOW starter sample data.'
                  : 'This will restore Appearance, Notification, and General preferences to DAYFLOW defaults while preserving your activities, tasks, habits, goals, and journals.'}
            </p>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-[#F8FAFC] cursor-pointer ${
                  confirmAction === 'clear_all'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                }`}
              >
                {confirmAction === 'clear_all'
                  ? 'Clear All Data'
                  : confirmAction === 'reset_sample'
                    ? 'Restore Sample Data'
                    : 'Reset Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
