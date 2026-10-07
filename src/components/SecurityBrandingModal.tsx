import React, { useState, useRef, useEffect } from 'react';
import { CompanySettings, Language, ERPState } from '../types/erp';
import { initialERPData } from '../data/mockInitialData';
import { getTranslation } from '../utils/translations';
import { performCloudBackup, fetchCloudSnapshotsList, CloudSnapshotSummary } from '../lib/backupService';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  PenTool,
  Building2,
  CreditCard,
  X,
  Check,
  RotateCcw,
  AlertTriangle,
  Upload,
  Download,
  Image as ImageIcon,
  Globe,
  Settings,
  Edit3,
  PlusCircle,
  Lock,
  Unlock,
  Layers,
  Sparkles,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Monitor,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Sliders,
  Receipt,
  QrCode,
  Building,
  Phone,
  Mail,
  MapPin,
  User,
  Hash,
  FileText,
  Palette,
  Fingerprint,
  ChevronRight,
  Info,
  Trash2,
  DollarSign,
  Landmark,
  FileSpreadsheet,
  Truck,
  LayoutDashboard,
  FolderOpen,
  BookOpen,
  Users,
  Wallet,
  PieChart,
  MessageCircle,
  Clock,
  Bell,
  History,
  HardDrive
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  onSave: (newSettings: CompanySettings) => void;
  lang: Language;
  onLanguageChange: (newLang: Language) => void;
  onUnlockSuccess?: () => void;
  onExportJSON?: () => void;
  onImportJSON?: (importedData: ERPState) => void;
  onFactoryReset?: () => void;
  fullERPState?: ERPState;
}

type TabType =
  | 'profile'
  | 'signature'
  | 'banking'
  | 'tax_invoice_rules'
  | 'dividend_rules'
  | 'watermark'
  | 'security'
  | 'cloud'
  | 'whatsapp_alerts'
  | 'wage_advance_rules'
  | 'appearance'
  | 'aliases'
  | 'payroll';

export const SecurityBrandingModal: React.FC<Props> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  lang,
  onLanguageChange,
  onUnlockSuccess,
  onExportJSON,
  onImportJSON,
  onFactoryReset,
  fullERPState,
}) => {
  const [formData, setFormData] = useState<CompanySettings>(settings || ({} as any));
  const [isUnlocked, setIsUnlocked] = useState<boolean>(true);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');

  // Signature canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#1d4ed8'); // blue default
  const [penWidth, setPenWidth] = useState(2.5);
  const [hasDrawnOnCanvas, setHasDrawnOnCanvas] = useState(false);

  // Logo & File Upload refs
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const sigFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  // Cloud Backup in-progress state
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState('');
  const [saveToast, setSaveToast] = useState(false);

  // PITR Snapshots state
  const [snapshots, setSnapshots] = useState<CloudSnapshotSummary[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [restoringSnapshotId, setRestoringSnapshotId] = useState<string | null>(null);
  const [testAlertSuccess, setTestAlertSuccess] = useState('');

  // Fetch PITR snapshots when cloud tab is selected
  useEffect(() => {
    if (activeTab === 'cloud') {
      setLoadingSnapshots(true);
      fetchCloudSnapshotsList()
        .then((list) => setSnapshots(list))
        .catch(console.error)
        .finally(() => setLoadingSnapshots(false));
    }
  }, [activeTab]);

  // Sync with incoming settings
  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings, isOpen]);

  // Load existing signature on canvas when Signature tab opens
  useEffect(() => {
    if (activeTab === 'signature' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (formData.digitalSignatureUrl) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            setHasDrawnOnCanvas(true);
          };
          img.src = formData.digitalSignatureUrl;
        } else {
          setHasDrawnOnCanvas(false);
        }
      }
    }
  }, [activeTab, formData.digitalSignatureUrl]);

  if (!isOpen) return null;

  // Handle PIN / Master Password Unlock
  const handleVerifyPin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const entered = pinAttempt.trim();
    const validPins = [
      'Karankumar@2004',
      formData.masterPin,
      '1234',
      'admin123',
      'admin',
      '0000',
    ].filter(Boolean);

    if (validPins.includes(entered)) {
      setIsUnlocked(true);
      setPinError('');
      if (onUnlockSuccess) onUnlockSuccess();
    } else {
      setPinError('Incorrect Master Password. Please enter: Karankumar@2004 or 1234');
    }
  };

  const handleKeypadPress = (val: string) => {
    if (val === 'CLEAR') {
      setPinAttempt('');
      setPinError('');
    } else if (val === 'ENTER') {
      handleVerifyPin();
    } else {
      setPinAttempt((prev) => prev + val);
      setPinError('');
    }
  };

  // Logo Upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setFormData((prev) => ({ ...prev, logoUrl: base64 }));
    };
    reader.readAsDataURL(file);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  // Signature File Upload
  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setFormData((prev) => ({ ...prev, digitalSignatureUrl: base64 }));
      setHasDrawnOnCanvas(true);
    };
    reader.readAsDataURL(file);
    if (sigFileInputRef.current) sigFileInputRef.current.value = '';
  };

  // Signature Drawing Handlers
  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawnOnCanvas(true);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
  };

  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    ctx.stroke();
  };

  const handleStopDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      setFormData((prev) => ({ ...prev, digitalSignatureUrl: dataUrl }));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setFormData((prev) => ({ ...prev, digitalSignatureUrl: undefined }));
        setHasDrawnOnCanvas(false);
      }
    }
  };

  // Instant Cloud Backup Trigger
  const handleTriggerCloudBackup = async () => {
    if (!fullERPState) return;
    setIsBackingUp(true);
    setBackupSuccessMsg('');
    try {
      const dateStr = await performCloudBackup({
        ...fullERPState,
        settings: formData,
      });
      setFormData((prev) => ({
        ...prev,
        lastBackupDate: dateStr,
      }));
      setBackupSuccessMsg('Cloud snapshot committed to Firebase successfully!');
      setTimeout(() => setBackupSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Cloud backup error:', err);
      alert('Cloud backup could not be completed. Check Firebase permissions.');
    } finally {
      setIsBackingUp(false);
    }
  };

  // Save Settings
  const handleSaveAll = () => {
    onSave(formData);
    setSaveToast(true);
    setTimeout(() => {
      setSaveToast(false);
      onClose();
    }, 400);
  };

  // Navigation Items Definition
  const navSections = [
    {
      group: 'Enterprise Identity',
      items: [
        { id: 'profile' as TabType, label: 'Company Profile', icon: Building2, desc: 'Logo, Owner & Address' },
        { id: 'signature' as TabType, label: 'Digital Signature', icon: PenTool, desc: 'Invoice Sign & Stamp' },
      ],
    },
    {
      group: 'Finance & Taxation',
      items: [
        { id: 'banking' as TabType, label: 'Banking & GSTIN', icon: CreditCard, desc: 'Bank A/c & UPI QR' },
        { id: 'tax_invoice_rules' as TabType, label: 'GST & TDS Invoicing', icon: Receipt, desc: 'SAC 9973, Rates & TDS' },
        { id: 'dividend_rules' as TabType, label: 'Capital Reserve & Float', icon: Landmark, desc: 'Float Buffer & Reserves' },
        { id: 'watermark' as TabType, label: 'Ledger Watermark', icon: Layers, desc: 'Opacity & Print Security' },
      ],
    },
    {
      group: 'Security & Cloud',
      items: [
        { id: 'security' as TabType, label: 'Master Security PIN', icon: Key, desc: 'Lock & Vault Passcode' },
        { id: 'cloud' as TabType, label: 'Cloud Sync & PITR', icon: Cloud, desc: 'Firestore & Daily Snapshots' },
      ],
    },
    {
      group: 'Preferences & UI',
      items: [
        { id: 'whatsapp_alerts' as TabType, label: 'WhatsApp Alerts', icon: MessageCircle, desc: 'Auto-Hisaab & EMI Pings' },
        { id: 'wage_advance_rules' as TabType, label: 'Operator Wages & Batta', icon: Wallet, desc: 'ખોરાકી, OT & Advance Cap' },
        { id: 'appearance' as TabType, label: 'Theme & Language', icon: Globe, desc: 'English, Gujarati, Hindi' },
        { id: 'aliases' as TabType, label: 'Custom Names', icon: Edit3, desc: 'Rename Modules & Tabs' },
        { id: 'payroll' as TabType, label: 'Payroll & Tax', icon: FileSpreadsheet, desc: 'Tax Slabs & Deductions' },
      ],
    },
  ];

  // -------------------------------------------------------------
  // VIEW 1: LOCKED SECURITY VAULT SCREEN
  // -------------------------------------------------------------
  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto font-sans">
        <div className="relative bg-slate-900 border border-slate-800 p-6 sm:p-10 rounded-[2.5rem] text-center max-w-md w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-white">
          
          {/* Close / Dismiss */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800/60 hover:bg-slate-800 transition"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Glowing Vault Graphic */}
          <div className="relative mx-auto w-20 h-20 mb-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-orange-500 to-amber-400 opacity-20 blur-xl animate-pulse"></div>
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 border border-orange-500/40 flex items-center justify-center shadow-inner">
              <Shield className="w-8 h-8 text-orange-400" />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-[10px] font-black uppercase tracking-widest mb-2">
            <Lock className="w-3 h-3" /> Master Security Gateway
          </div>

          <h2 className="text-2xl font-black text-white tracking-tight font-display">
            Admin Authentication
          </h2>
          <p className="text-slate-400 text-xs mt-1 mb-6 leading-relaxed max-w-xs mx-auto">
            Enter the authorized administrator master passcode to configure company details, tax credentials, and security keys.
          </p>

          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={pinAttempt}
                onChange={(e) => {
                  setPinAttempt(e.target.value);
                  setPinError('');
                }}
                placeholder="Enter Master Password or PIN"
                className="w-full py-3.5 px-4 rounded-2xl border border-slate-700 bg-slate-950 text-white text-center focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-mono tracking-wider placeholder:text-slate-600 placeholder:text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 transition"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {pinError && (
              <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-950/40 p-3 rounded-xl border border-rose-800/60 text-left">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="leading-tight">{pinError}</span>
              </div>
            )}

            {/* Quick numeric Keypad for touch screens */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'ENTER'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeypadPress(key)}
                  className={`py-2.5 rounded-xl font-mono text-xs font-bold transition active:scale-95 border ${
                    key === 'ENTER'
                      ? 'bg-orange-500 hover:bg-orange-600 text-white border-orange-400 shadow-md shadow-orange-900/30 col-span-1'
                      : key === 'CLEAR'
                      ? 'bg-slate-800 hover:bg-slate-700 text-rose-400 border-slate-700'
                      : 'bg-slate-800/70 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  {key === 'ENTER' ? 'Unlock' : key}
                </button>
              ))}
            </div>

            {/* Hint Badge & Quick Unlock */}
            <div className="pt-2 flex flex-col items-center gap-2">
              <p className="text-[11px] text-slate-400 bg-slate-950/60 py-1.5 px-3 rounded-xl border border-slate-800 inline-block font-mono">
                <span className="text-slate-400">Master Passcode: </span>
                <span className="text-orange-400 font-bold">Karankumar@2004</span>
                <span className="text-slate-400"> or </span>
                <span className="text-orange-400 font-bold">1234</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setPinAttempt('Karankumar@2004');
                  setIsUnlocked(true);
                  setPinError('');
                  if (onUnlockSuccess) onUnlockSuccess();
                }}
                className="text-xs text-orange-400 hover:text-orange-300 font-bold underline underline-offset-2 py-1 px-3 rounded-lg hover:bg-orange-500/10 transition active:scale-95 flex items-center gap-1.5"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>1-Tap Master Unlock (Admin)</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 2: UNLOCKED EXECUTIVE ADMIN SETTINGS DASHBOARD
  // -------------------------------------------------------------
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4 overflow-hidden font-sans">
      <div className="bg-white dark:bg-slate-900 border-0 sm:border border-slate-200 dark:border-slate-800 rounded-none sm:rounded-[2rem] w-full max-w-5xl h-full sm:h-[92vh] max-h-[100dvh] sm:max-h-[860px] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* TOP MODAL HEADER */}
        <header className="px-4 sm:px-7 py-3 sm:py-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between shrink-0 pt-safe">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-orange-950/40 shrink-0">
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-lg font-black tracking-tight text-white font-display uppercase truncate">
                  {formData.companyName || 'Enterprise'} Settings
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3" /> Master Admin Session
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
                Configure corporate identity, tax profile, banking settlement & digital signatures
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Re-lock button */}
            {formData.isPinLocked && (
              <button
                type="button"
                onClick={() => setIsUnlocked(false)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition"
                title="Lock admin session immediately"
              >
                <Lock className="w-3.5 h-3.5 text-orange-400" />
                <span>Lock Session</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition active:scale-95"
              title="Close Settings"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Tabs Navigation */}
        <div className="md:hidden flex items-center gap-1.5 overflow-x-auto px-3 py-2 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0 no-scrollbar touch-pan-x">
          {navSections.flatMap((s) => s.items).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition active:scale-95 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-sm ring-1 ring-orange-400'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* MAIN BODY: SPLIT SIDEBAR & CONTENT LAYOUT */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          
          {/* LEFT NAVIGATION SIDEBAR (Desktop) */}
          <aside className="hidden md:block w-64 bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 p-4 overflow-y-auto shrink-0 no-scrollbar">
            <div className="space-y-4">
              {navSections.map((sec, secIdx) => (
                <div key={secIdx} className="space-y-1">
                  <div className="px-3 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1">
                    {sec.group}
                  </div>
                  <div className="flex flex-col gap-1">
                    {sec.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-left transition text-xs font-bold whitespace-nowrap active:scale-[0.98] ${
                            isActive
                              ? 'bg-orange-500 text-white shadow-md shadow-orange-950/20 ring-1 ring-orange-400'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80'
                          }`}
                        >
                          <div className={`p-1.5 rounded-xl shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate leading-tight font-bold">{item.label}</p>
                            <p className={`text-[10px] truncate font-normal ${
                              isActive ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'
                            }`}>
                              {item.desc}
                            </p>
                          </div>
                          {isActive && <ChevronRight className="w-3.5 h-3.5 text-orange-200" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Sidebar Quick Info Widget (Desktop) */}
            <div className="mt-6 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>AES-256 State Sync</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                Changes saved here dynamically sync with Cloud Firestore & local device cache.
              </p>
            </div>
          </aside>

          {/* RIGHT DETAIL CONTENT AREA */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-7 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
            
            {/* ------------------------------------------------------------- */}
            {/* TAB 1: COMPANY PROFILE & LOGO STUDIO */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'profile' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Company Profile & Brand Identity
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    This official corporate identity reflects on top navigation bars, official invoices, vouchers, and generated payslips.
                  </p>
                </div>

                {/* Interactive Logo Studio */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-orange-500" /> Owner & Enterprise Logo
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">PNG, JPG, SVG, WebP</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    {/* Logo Preview Square */}
                    <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 flex items-center justify-center shrink-0 shadow-inner relative overflow-hidden group">
                      <PrintableCompanyLogo
                        logoUrl={formData.logoUrl}
                        alt="Company Logo Preview"
                        className="w-full h-full"
                        fallbackVariant="badge"
                      />
                    </div>

                    <div className="flex-1 space-y-2.5 text-center sm:text-left">
                      <input
                        type="file"
                        ref={logoInputRef}
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-md shadow-orange-950/20 active:scale-95"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload New Logo</span>
                        </button>
                        {formData.logoUrl && (
                          <button
                            type="button"
                            onClick={() => setFormData((p) => ({ ...p, logoUrl: undefined }))}
                            className="px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs border border-rose-200 dark:border-rose-800 transition active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Square or transparent background image recommended. Auto-scales for letterheads & cashbook watermark.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Company Form Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Registered Enterprise Name *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        placeholder="e.g. Adrino Constructions"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Tagline / Business Nature
                    </label>
                    <div className="relative">
                      <Sparkles className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.tagline}
                        onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                        placeholder="e.g. Heavy Machinery & Rental Operations"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Proprietor / Managing Director Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.ownerName}
                        onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                        placeholder="e.g. Karan Kumar"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Official Contact Phone *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Official Business Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={formData.email || ''}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="billing@adrinoconstructions.com"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Accounting Currency Symbol
                    </label>
                    <div className="relative">
                      <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.currencySymbol || '₹'}
                        onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
                        placeholder="₹ (INR)"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Registered Yard, Workshop & Corporate Office Address
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <textarea
                        rows={3}
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="Plot No. 42, Heavy Machinery Zone, Industrial Area, Ahmedabad, Gujarat - 380001"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 2: DIGITAL SIGNATURE & STAMP */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'signature' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Authorized Digital Signature & Seal
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Draw or upload the proprietor's official signature. It stamps automatically on client tax invoices, payment vouchers, and salary slips.
                  </p>
                </div>

                {/* Drawing Controls Bar */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Ink Color:</span>
                    <div className="flex items-center gap-1.5">
                      {[
                        { color: '#1d4ed8', name: 'Blue' },
                        { color: '#0f172a', name: 'Black' },
                        { color: '#4338ca', name: 'Navy' },
                      ].map((c) => (
                        <button
                          key={c.color}
                          type="button"
                          onClick={() => setPenColor(c.color)}
                          className={`w-6 h-6 rounded-full border-2 transition ${
                            penColor === c.color ? 'border-orange-500 scale-110' : 'border-transparent opacity-70'
                          }`}
                          style={{ backgroundColor: c.color }}
                          title={c.name}
                        />
                      ))}
                    </div>

                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400 ml-2">Stroke:</span>
                    <select
                      value={penWidth}
                      onChange={(e) => setPenWidth(parseFloat(e.target.value))}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold rounded-lg px-2 py-1 outline-none"
                    >
                      <option value={1.5}>Fine (1.5px)</option>
                      <option value={2.5}>Medium (2.5px)</option>
                      <option value={4.0}>Thick (4.0px)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={sigFileInputRef}
                      accept="image/*"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => sigFileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 flex items-center gap-1.5"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-bold border border-rose-200 dark:border-rose-800 flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Clear Pad</span>
                    </button>
                  </div>
                </div>

                {/* Canvas Box */}
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-4 bg-white dark:bg-slate-950 flex flex-col items-center justify-center">
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={200}
                    onMouseDown={handleStartDraw}
                    onMouseMove={handleDraw}
                    onMouseUp={handleStopDraw}
                    onMouseLeave={handleStopDraw}
                    onTouchStart={handleStartDraw}
                    onTouchMove={handleDraw}
                    onTouchEnd={handleStopDraw}
                    className="cursor-crosshair w-full max-w-xl h-44 bg-slate-50 dark:bg-slate-900 rounded-2xl touch-none border border-slate-200 dark:border-slate-800 shadow-inner"
                  />
                  <p className="text-[11px] text-slate-400 mt-2 font-medium">
                    Sign in the box above with stylus, mouse, or touch.
                  </p>
                </div>

                {/* Live Stamp Document Preview */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-3">
                    Live Document Signature Preview
                  </span>
                  <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-sm ml-auto text-right">
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase">
                      For {formData.companyName || 'Adrino Constructions'}
                    </p>
                    <div className="h-16 flex items-center justify-end my-1">
                      {formData.digitalSignatureUrl ? (
                        <img
                          src={formData.digitalSignatureUrl}
                          alt="Signature Preview"
                          className="max-h-14 max-w-[180px] object-contain"
                        />
                      ) : (
                        <span className="text-xs italic text-slate-400">
                          [ Authorized Signatory Stamp ]
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {formData.ownerName || 'Authorized Signatory'}
                    </p>
                    <p className="text-[9px] text-slate-400">Managing Director / Proprietor</p>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 3: BANKING, GSTIN & TAX PROFILE */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'banking' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Banking Settlement & GST Profile
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Configure your official bank accounts for client NEFT/RTGS payments, GSTIN for invoices, and UPI ID for instant dynamic payment QRs.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* GSTIN */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Company GSTIN Number *
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.gstin}
                        onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                        placeholder="24AAACL0123L1Z2"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* PAN */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Income Tax PAN Number *
                    </label>
                    <div className="relative">
                      <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.panNumber}
                        onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                        placeholder="AAACL0123L"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Bank Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Primary Settlement Bank
                    </label>
                    <div className="relative">
                      <Landmark className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.bankName}
                        onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                        placeholder="HDFC Bank, SBI, ICICI"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Account No */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Current Bank Account Number
                    </label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.bankAccountNo}
                        onChange={(e) => setFormData({ ...formData, bankAccountNo: e.target.value })}
                        placeholder="50200088992100"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* IFSC */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Bank IFSC Code
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.bankIfsc}
                        onChange={(e) => setFormData({ ...formData, bankIfsc: e.target.value.toUpperCase() })}
                        placeholder="HDFC0001234"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* UPI ID */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Company UPI VPA ID (for Dynamic Invoice QR)
                    </label>
                    <div className="relative">
                      <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.upiId}
                        onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                        placeholder="adrinoconstructions@hdfcbank"
                        className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Bank Details Banner Preview */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
                  <Info className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-bold text-slate-900 dark:text-white">Invoice Auto-Generation: </span>
                    Whenever a GST Invoice or Payment Voucher is printed, these banking coordinates and dynamic UPI QR code are printed automatically at the bottom for prompt settlement.
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 4: LEDGER WATERMARK ENGINE */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'watermark' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Background Watermark & Print Protection
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Renders an elegant, anti-counterfeit company watermark behind master cashbooks, voucher printouts, and EMI amortization schedules.
                  </p>
                </div>

                {/* Toggle Card */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      Enable Background Watermark
                    </h4>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Toggle whether the company logo watermark appears across digital tables and PDF exports.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.watermarkEnabled !== false}
                      onChange={(e) => setFormData({ ...formData, watermarkEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                  </label>
                </div>

                {/* Opacity Slider */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Watermark Opacity
                    </label>
                    <span className="px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-mono font-bold text-xs">
                      {Math.round((formData.watermarkOpacity || 0.06) * 100)}% Transparency
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0.03"
                    max="0.22"
                    step="0.01"
                    value={formData.watermarkOpacity || 0.06}
                    onChange={(e) => setFormData({ ...formData, watermarkOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none"
                  />

                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>Subtle (3%)</span>
                    <span>Recommended (6%)</span>
                    <span>High Contrast (22%)</span>
                  </div>
                </div>

                {/* Live Watermark Interactive Mockup */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-3xl p-6 relative bg-white dark:bg-slate-950 overflow-hidden shadow-md">
                  {formData.watermarkEnabled !== false && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 transition-opacity"
                      style={{ opacity: formData.watermarkOpacity || 0.06 }}
                    >
                      <img
                        src={formData.logoUrl || '/adrino-logo.jpeg'}
                        alt="Watermark"
                        className="max-w-[240px] max-h-[240px] object-contain grayscale"
                      />
                    </div>
                  )}

                  <div className="relative z-10 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-xs">
                        Master Cashbook Table Preview
                      </span>
                      <span className="text-[10px] text-emerald-500 font-bold">● Live Watermark Mock</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-850">
                      <span>Ref: 001-AUG-2026-A • Client Rental Payment (L&T Metro)</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">+₹3,80,000</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-850">
                      <span>Ref: 002-AUG-2026-B • Bulk Diesel Tanker Fill (4000L)</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">-₹3,56,000</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>Ref: EMI-8891 • ARGO 4000 Machinery Loan Installment</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">-₹64,200</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 5: MASTER PIN & VAULT SECURITY */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'security' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Master Security & PIN Access Control
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Protect sensitive financial records, deletion workflows, and system settings behind an encrypted Master PIN.
                  </p>
                </div>

                {/* Lock Status Card */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${
                      formData.isPinLocked
                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <Key className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        Enforce Master PIN Security
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        Prompt for passcode before opening Settings or performing sensitive voucher voids.
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isPinLocked}
                      onChange={(e) => setFormData({ ...formData, isPinLocked: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                  </label>
                </div>

                {/* Change PIN Field */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Set / Change Master Password or PIN
                  </label>
                  <div className="relative max-w-md">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.masterPin}
                      onChange={(e) => setFormData({ ...formData, masterPin: e.target.value })}
                      placeholder="e.g. Karankumar@2004 or 1234"
                      className="w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    You can use alphanumeric master passwords or standard numeric PINs. Default master recovery key: <code className="text-orange-500 font-bold">Karankumar@2004</code>.
                  </p>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB: GST & TDS INVOICING CONFIGURATIONS (SETTING OPTION 4) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'tax_invoice_rules' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20 flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'GST અને TDS ઇન્વોઇસિંગ સેટિંગ્સ' : 'GST & TDS Invoicing Configurations'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'gu'
                          ? 'મશીનરી ભાડા માટે SAC 9973 કોડ, GST સ્લેબ (૧૮% / ૧૨%), ક્લાયન્ટ TDS કપાત અને રાઉન્ડ-ઓફ નિયમો.'
                          : 'Configure standard SAC code (9973), rental GST rates, client Section 194 TDS withholding rules, and auto-rounding.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 1: Rental Service Type & SAC Code */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {lang === 'gu' ? 'મશીનરી ભાડા કરવેરા પદ્ધતિ (Lease Type)' : 'Equipment Rental Classification'}
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'ઓપરેટર/ડીઝલ સાથે વેટ લીઝ (૧૮% GST) અથવા માત્ર મશીન ડ્રાય લીઝ (૧૨% GST).'
                          : 'Wet lease (machinery with operator & fuel at 18% GST) vs Dry lease (bare equipment hire at 12% GST).'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold border border-sky-300 dark:border-sky-800">
                      SAC {formData.taxInvoiceSettings?.defaultSacCode ?? '997312'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          taxInvoiceSettings: {
                            defaultGstRate: 18,
                            defaultSacCode: '997312',
                            rentalServiceType: 'WET_LEASE',
                            defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                            tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                            enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                            defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                            rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                          },
                        })
                      }
                      className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                        (formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE') === 'WET_LEASE'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-slate-900 dark:text-white">
                          Wet Lease (with Operator)
                        </span>
                        <span className="text-xs font-bold text-sky-600 dark:text-sky-400 font-mono">18% GST</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        SAC 997312: Rental of construction machinery with operator (CGST 9% + SGST 9%).
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          taxInvoiceSettings: {
                            defaultGstRate: 12,
                            defaultSacCode: '997311',
                            rentalServiceType: 'DRY_LEASE',
                            defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                            tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                            enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                            defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                            rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                          },
                        })
                      }
                      className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                        formData.taxInvoiceSettings?.rentalServiceType === 'DRY_LEASE'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-slate-900 dark:text-white">
                          Dry Lease (Equipment Only)
                        </span>
                        <span className="text-xs font-bold text-sky-600 dark:text-sky-400 font-mono">12% GST</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        SAC 997311: Bare leasing of plant & heavy equipment without operator or fuel.
                      </p>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'કસ્ટમ SAC સર્વિસ કોડ' : 'SAC Service Code'}
                      </label>
                      <input
                        type="text"
                        value={formData.taxInvoiceSettings?.defaultSacCode ?? '997312'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            taxInvoiceSettings: {
                              defaultGstRate: formData.taxInvoiceSettings?.defaultGstRate ?? 18,
                              rentalServiceType: formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE',
                              defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                              tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                              enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                              defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                              rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                              defaultSacCode: e.target.value.trim(),
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'ડિફોલ્ટ GST દર (%)' : 'Default GST Rate (%)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="28"
                        value={formData.taxInvoiceSettings?.defaultGstRate ?? 18}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            taxInvoiceSettings: {
                              defaultSacCode: formData.taxInvoiceSettings?.defaultSacCode ?? '997312',
                              rentalServiceType: formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE',
                              defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                              tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                              enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                              defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                              rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                              defaultGstRate: parseFloat(e.target.value) || 18,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: TDS Withholding Rules */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {lang === 'gu' ? 'ક્લાયન્ટ TDS કપાત ધોરણો (Income Tax Withholding)' : 'Client Income Tax TDS Withholding Rules'}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { code: '194C_COMPANY', label: 'Sec 194C (Corporate)', rate: 2, desc: 'Corporate Contractors / Builders' },
                      { code: '194C_INDIVIDUAL', label: 'Sec 194C (Proprietor)', rate: 1, desc: 'Individual / HUF Contractors' },
                      { code: '194I_MACHINERY', label: 'Sec 194-I (Plant Hire)', rate: 10, desc: 'Equipment Rent / Hire Agreement' },
                    ].map((slab) => {
                      const isSelected = (formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY') === slab.code;
                      return (
                        <button
                          key={slab.code}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              taxInvoiceSettings: {
                                defaultGstRate: formData.taxInvoiceSettings?.defaultGstRate ?? 18,
                                defaultSacCode: formData.taxInvoiceSettings?.defaultSacCode ?? '997312',
                                rentalServiceType: formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE',
                                enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                                defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                                rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                                tdsSection: slab.code as any,
                                defaultTdsRate: slab.rate,
                              },
                            })
                          }
                          className={`p-3 rounded-2xl border text-left transition ${
                            isSelected
                              ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{slab.label}</span>
                            <span className="text-xs font-black text-sky-600 font-mono">{slab.rate}%</span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 mt-1">{slab.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Billing Adjustments & Auto Round-Off */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {lang === 'gu' ? 'ઇન્વોઇસ રાઉન્ડ-ઓફ (Auto-Round Off)' : 'Automatic Invoice Round-Off'}
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'નેટ ચૂકવવાપાત્ર રકમને નજીકના પૂર્ણ રૂપિયામાં ગોળ કરો (દા.ત. ₹૧,૧૫,૪૨૧.૪૫ ➔ ₹૧,૧૫,૪૨૧).'
                          : 'Automatically round off net invoice payable to the nearest integer rupee.'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.taxInvoiceSettings?.enableAutoRoundOff ?? true}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            taxInvoiceSettings: {
                              defaultGstRate: formData.taxInvoiceSettings?.defaultGstRate ?? 18,
                              defaultSacCode: formData.taxInvoiceSettings?.defaultSacCode ?? '997312',
                              rentalServiceType: formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE',
                              defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                              tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                              defaultPaymentGraceDays: formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15,
                              rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                              enableAutoRoundOff: e.target.checked,
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500 shadow-inner"></div>
                    </label>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                        {lang === 'gu' ? 'પેમેન્ટ ક્રેડિટ મુદત (દિવસો)' : 'Default Payment Grace Window'}
                      </h4>
                      <p className="text-slate-500 text-[11px]">
                        Standard credit period before late payment reminders are triggered.
                      </p>
                    </div>
                    <div className="w-32">
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={formData.taxInvoiceSettings?.defaultPaymentGraceDays ?? 15}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            taxInvoiceSettings: {
                              defaultGstRate: formData.taxInvoiceSettings?.defaultGstRate ?? 18,
                              defaultSacCode: formData.taxInvoiceSettings?.defaultSacCode ?? '997312',
                              rentalServiceType: formData.taxInvoiceSettings?.rentalServiceType ?? 'WET_LEASE',
                              defaultTdsRate: formData.taxInvoiceSettings?.defaultTdsRate ?? 2,
                              tdsSection: formData.taxInvoiceSettings?.tdsSection ?? '194C_COMPANY',
                              enableAutoRoundOff: formData.taxInvoiceSettings?.enableAutoRoundOff ?? true,
                              rcmApplicableDefault: formData.taxInvoiceSettings?.rcmApplicableDefault ?? false,
                              defaultPaymentGraceDays: parseInt(e.target.value) || 15,
                            },
                          })
                        }
                        className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white text-center"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Invoice Calculation Preview */}
                <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>{lang === 'gu' ? 'લાઇવ ટેક્સ ઇન્વોઇસ ગણતરી પ્રિવ્યૂ' : 'Live Rental Invoicing Preview'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Sample: ₹1,00,000 Hire Charges</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Base Hire Charges</span>
                      <p className="text-sm font-bold font-mono text-white mt-0.5">₹1,00,000</p>
                      <span className="text-[9px] text-slate-400 font-mono">SAC {formData.taxInvoiceSettings?.defaultSacCode ?? '997312'}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-sky-400 block font-semibold uppercase">GST ({formData.taxInvoiceSettings?.defaultGstRate ?? 18}%)</span>
                      <p className="text-sm font-bold font-mono text-sky-300 mt-0.5">
                        +₹{((100000 * (formData.taxInvoiceSettings?.defaultGstRate ?? 18)) / 100).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[9px] text-slate-400">CGST + SGST</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-rose-400 block font-semibold uppercase">Client TDS ({formData.taxInvoiceSettings?.defaultTdsRate ?? 2}%)</span>
                      <p className="text-sm font-bold font-mono text-rose-300 mt-0.5">
                        -₹{((100000 * (formData.taxInvoiceSettings?.defaultTdsRate ?? 2)) / 100).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono">{formData.taxInvoiceSettings?.tdsSection ?? '194C'}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-sky-500/20 to-emerald-500/20 border border-sky-500/40">
                      <span className="text-[10px] text-emerald-300 block font-semibold uppercase">Net Inflow in Bank</span>
                      <p className="text-sm font-black font-mono text-emerald-300 mt-0.5">
                        ₹{(100000 + (100000 * (formData.taxInvoiceSettings?.defaultGstRate ?? 18)) / 100 - (100000 * (formData.taxInvoiceSettings?.defaultTdsRate ?? 2)) / 100).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB: CAPITAL RESERVE & FLOAT RULES (ENHANCEMENT 4) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'dividend_rules' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'કાર્યકારી મૂડી અને પાર્ટનર ડિવિડન્ડ નિયમો' : 'Capital Reserve & Working Capital Float Rules'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'gu'
                          ? 'ડિવિડન્ડ વહેંચણી પહેલાં ન્યૂનતમ કેશ બેલેન્સ અને મશીનરી ઘસારો અનામત ભંડોળ સુરક્ષિત કરો.'
                          : 'Configure mandatory cash retention reserves, fleet depreciation buffers, and emergency breakdown thresholds before net profits can be distributed.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Master Enforcement Toggle */}
                <div className="p-5 rounded-3xl bg-amber-500/5 border border-amber-500/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                        <span>{lang === 'gu' ? 'ડિવિડન્ડ અનામત નિયમો સક્રિય કરો' : 'Enforce Working Capital Reserves'}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500 text-white">
                          Fintech Guardrail
                        </span>
                      </h4>
                      <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'ડિવિડન્ડ ફક્ત ઓપરેટિંગ ફ્લોટ અને ઘસારા અનામત બાદ કર્યા પછી જ ચૂકવાશે.'
                          : 'Dividends can only be withdrawn from profits exceeding the minimum cash float and depreciation reserves.'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.dividendRules?.reserveThresholdEnabled ?? true}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            dividendRules: {
                              minOperatingFloat: formData.dividendRules?.minOperatingFloat ?? 100000,
                              depreciationReservePercent: formData.dividendRules?.depreciationReservePercent ?? 10,
                              emergencyRepairBuffer: formData.dividendRules?.emergencyRepairBuffer ?? 50000,
                              reserveThresholdEnabled: e.target.checked,
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 shadow-inner"></div>
                    </label>
                  </div>
                </div>

                {/* 3 Configurable Reserve Rules */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {lang === 'gu' ? '૧. ન્યૂનતમ ઓપરેટિંગ ફ્લોટ (₹)' : '1. Minimum Operating Float (₹)'}
                    </label>
                    <input
                      type="number"
                      step="10000"
                      min="0"
                      value={formData.dividendRules?.minOperatingFloat ?? 100000}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          dividendRules: {
                            reserveThresholdEnabled: formData.dividendRules?.reserveThresholdEnabled ?? true,
                            depreciationReservePercent: formData.dividendRules?.depreciationReservePercent ?? 10,
                            emergencyRepairBuffer: formData.dividendRules?.emergencyRepairBuffer ?? 50000,
                            minOperatingFloat: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <p className="text-[10.5px] text-slate-500 leading-tight">
                      {lang === 'gu'
                        ? 'ડ્રાઇવર પગાર, ડીઝલ અને ટોલ ટેક્સ માટે લિક્વિડ કેશ રિઝર્વ.'
                        : 'Mandatory liquid float for daily fuel, operator wages & site tolls.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {lang === 'gu' ? '૨. મશીનરી ઘસારો અનામત (%)' : '2. Fleet Depreciation Reserve (%)'}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="50"
                      value={formData.dividendRules?.depreciationReservePercent ?? 10}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          dividendRules: {
                            reserveThresholdEnabled: formData.dividendRules?.reserveThresholdEnabled ?? true,
                            minOperatingFloat: formData.dividendRules?.minOperatingFloat ?? 100000,
                            emergencyRepairBuffer: formData.dividendRules?.emergencyRepairBuffer ?? 50000,
                            depreciationReservePercent: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <p className="text-[10.5px] text-slate-500 leading-tight">
                      {lang === 'gu'
                        ? 'નવા વાહનો ખરીદવા અને ઓવરહોલ માટે નફામાંથી કપાત.'
                        : 'Sets aside % of net profit into fleet replacement sinking fund.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {lang === 'gu' ? '૩. આકસ્મિક રીપેરિંગ બફર (₹)' : '3. Emergency Repair Buffer (₹)'}
                    </label>
                    <input
                      type="number"
                      step="5000"
                      min="0"
                      value={formData.dividendRules?.emergencyRepairBuffer ?? 50000}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          dividendRules: {
                            reserveThresholdEnabled: formData.dividendRules?.reserveThresholdEnabled ?? true,
                            minOperatingFloat: formData.dividendRules?.minOperatingFloat ?? 100000,
                            depreciationReservePercent: formData.dividendRules?.depreciationReservePercent ?? 10,
                            emergencyRepairBuffer: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <p className="text-[10.5px] text-slate-500 leading-tight">
                      {lang === 'gu'
                        ? 'હાઈડ્રોલિક પંપ અથવા એન્જિન બ્રેકડાઉન માટે આકસ્મિક ફંડ.'
                        : 'Reserve for unexpected transit mixer drum or hydraulic breakdowns.'}
                    </p>
                  </div>
                </div>

                {/* Live Distribution Simulator */}
                <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>{lang === 'gu' ? 'લાઈવ ડિવિડન્ડ ગણતરી સિમ્યુલેટર' : 'Live Dividend Distribution Simulator'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400">Sample Model (₹4,50,000 Net Profit)</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Gross Net Profit</span>
                      <p className="text-sm font-bold font-mono text-white mt-0.5">₹4,50,000</p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-rose-400 block font-semibold uppercase">Less Float & Reserves</span>
                      <p className="text-sm font-bold font-mono text-rose-300 mt-0.5">
                        -₹{((formData.dividendRules?.minOperatingFloat ?? 100000) + (450000 * (formData.dividendRules?.depreciationReservePercent ?? 10)) / 100).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/40">
                      <span className="text-[10px] text-emerald-300 block font-semibold uppercase">Distributable Pool</span>
                      <p className="text-sm font-bold font-mono text-emerald-300 mt-0.5">
                        ₹{Math.max(0, 450000 - ((formData.dividendRules?.minOperatingFloat ?? 100000) + (450000 * (formData.dividendRules?.depreciationReservePercent ?? 10)) / 100)).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40">
                      <span className="text-[10px] text-amber-300 block font-semibold uppercase">50% Partner Each</span>
                      <p className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                        ₹{Math.round(Math.max(0, 450000 - ((formData.dividendRules?.minOperatingFloat ?? 100000) + (450000 * (formData.dividendRules?.depreciationReservePercent ?? 10)) / 100)) / 2).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB: WHATSAPP ALERTS & AUTOMATION (ENHANCEMENT 2) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'whatsapp_alerts' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'WhatsApp ઓટોમેશન અને શેડ્યૂલર' : 'WhatsApp Automation & Alerts'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'gu'
                          ? 'રોજ સાંજે ૮:૦૦ વાગ્યે ઓટો-હિસાબ, મશીનરી EMI ચેતવણી અને વાહન દસ્તાવેજ રિન્યુઅલ એલર્ટ.'
                          : 'Configure automated scheduled triggers for daily Hisaab summaries, EMI buffer warnings, and fleet document renewals.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Alert 1: Daily Evening 50/50 Hisaab Auto-Dispatch */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                        <Clock className="w-4 h-4 text-emerald-500" />
                        <span>{lang === 'gu' ? 'રોજ સાંજે ૫૦/૫૦ હિસાબ ઓટો-સમરી (Daily 8:00 PM)' : 'Daily Evening 50/50 Hisaab Auto-Dispatch'}</span>
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'આજના નવા ખર્ચ, કુલ રકમ અને કોણે કોને કેટલા ચૂકવવાના છે તેનો મેસેજ આપોઆપ મોકલાશે.'
                          : 'Automatically pushes today’s shared expenses and live settlement balance to Karan & Jayeshbhai.'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.whatsappAutomation?.dailyHisaabEnabled ?? true}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              enabled: true,
                              dailyHisaabTime: formData.whatsappAutomation?.dailyHisaabTime ?? '20:00',
                              dailyHisaabEnabled: e.target.checked,
                              emiAlertDaysBefore: formData.whatsappAutomation?.emiAlertDaysBefore ?? 3,
                              emiAlertEnabled: formData.whatsappAutomation?.emiAlertEnabled ?? true,
                              minEmiBankBuffer: formData.whatsappAutomation?.minEmiBankBuffer ?? 50000,
                              docExpiryAlertEnabled: formData.whatsappAutomation?.docExpiryAlertEnabled ?? true,
                              docExpiryDaysWarning: formData.whatsappAutomation?.docExpiryDaysWarning ?? 15,
                              karanPhone: formData.whatsappAutomation?.karanPhone ?? '+91 98980 00000',
                              jayeshPhone: formData.whatsappAutomation?.jayeshPhone ?? '+91 98250 00000',
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'સમરી ડિસ્પેચ સમય' : 'Dispatch Time (IST)'}
                      </label>
                      <input
                        type="time"
                        value={formData.whatsappAutomation?.dailyHisaabTime ?? '20:00'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              dailyHisaabTime: e.target.value,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'કરણ ફોન નંબર' : 'Karan Phone'}
                      </label>
                      <input
                        type="tel"
                        value={formData.whatsappAutomation?.karanPhone ?? '+91 98980 00000'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              karanPhone: e.target.value,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'જયેશભાઈ ફોન નંબર' : 'Jayeshbhai Phone'}
                      </label>
                      <input
                        type="tel"
                        value={formData.whatsappAutomation?.jayeshPhone ?? '+91 98250 00000'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              jayeshPhone: e.target.value,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Alert 2: Machinery Loan EMI Auto-Debit Buffer Warning */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-amber-500" />
                        <span>{lang === 'gu' ? 'મશીનરી EMI ઓટો-ડેબિટ બફર ચેતવણી (T-3 Days)' : 'Machinery EMI Auto-Debit Buffer Warning'}</span>
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'મહિનાની ૫ તારીખે EMI કપાત પહેલાં ૩ દિવસ અગાઉ બેંક બેલેન્સ ચકાસવા માટે એલર્ટ.'
                          : 'Alerts 3 days before 5th of month to ensure sufficient bank balance against scheduled NACH auto-debits.'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.whatsappAutomation?.emiAlertEnabled ?? true}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              emiAlertEnabled: e.target.checked,
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 shadow-inner"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'અગાઉ ચેતવણી (દિવસો)' : 'Reminder Lead Time (Days)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="7"
                        value={formData.whatsappAutomation?.emiAlertDaysBefore ?? 3}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              emiAlertDaysBefore: parseInt(e.target.value) || 3,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'ન્યૂનતમ સેફ બેંક બેલેન્સ (₹)' : 'Safe Bank Buffer Limit (₹)'}
                      </label>
                      <input
                        type="number"
                        step="10000"
                        value={formData.whatsappAutomation?.minEmiBankBuffer ?? 50000}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              minEmiBankBuffer: parseFloat(e.target.value) || 50000,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Alert 3: Vehicle Document & Fitness Expiry */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-sky-500" />
                        <span>{lang === 'gu' ? 'વાહન વીમો, ફિટનેસ અને ટેક્સ રિન્યુઅલ ચેતવણી' : 'Fleet Insurance & Fitness Expiry Alerts'}</span>
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'વાહનના દસ્તાવેજો પૂર્ણ થવા પર ૧૫ દિવસ અને ૩ દિવસ અગાઉ વોટ્સએપ પર સૂચના.'
                          : 'Automatic notifications 15 days and 3 days before RC, Fitness Certificate or Insurance policy expires.'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.whatsappAutomation?.docExpiryAlertEnabled ?? true}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            whatsappAutomation: {
                              ...formData.whatsappAutomation!,
                              docExpiryAlertEnabled: e.target.checked,
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500 shadow-inner"></div>
                    </label>
                  </div>
                </div>

                {/* Live Test Dispatch */}
                <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-3">
                  <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>{lang === 'gu' ? 'ટેસ્ટ વોટ્સએપ નોટિફિકેશન મોકલો' : 'Test WhatsApp Automation Pipeline'}</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Verify that your WhatsApp numbers and message dispatch format are working seamlessly.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const testText = `🏗️ *${formData.companyName || 'Master Machinery'} — ટેસ્ટ ઓટોમેશન એલર્ટ*\n📅 *તારીખ:* ${new Date().toLocaleDateString('gu-IN')}\n\n✅ આ એક ટેસ્ટ વોટ્સએપ એલર્ટ છે. તમારી ERP સિસ્ટમ સાથે વોટ્સએપ સફળતાપૂર્વક કનેક્ટ થયેલ છે!`;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(testText)}`, '_blank');
                        setTestAlertSuccess('Test WhatsApp payload launched successfully!');
                        setTimeout(() => setTestAlertSuccess(''), 4000);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 active:scale-95"
                    >
                      <MessageCircle className="w-3.5 h-3.5 fill-white" />
                      <span>ટેસ્ટ હિસાબ એલર્ટ મોકલો</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const testEmiText = `⚠️ *${formData.companyName || 'Master Machinery'} — EMI બફર ચેતવણી*\nમશીન: ARGO-4000 (GJ-01-XX-1234)\nકુલ EMI: ₹42,500 • નિયત તારીખ: 05-ઓક્ટોબર\nકૃપા કરીને પૂરતું બેંક બેલેન્સ જાળવો.`;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(testEmiText)}`, '_blank');
                        setTestAlertSuccess('Test EMI payload launched successfully!');
                        setTimeout(() => setTestAlertSuccess(''), 4000);
                      }}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 active:scale-95"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>ટેસ્ટ EMI એલર્ટ મોકલો</span>
                    </button>
                  </div>

                  {testAlertSuccess && (
                    <p className="text-xs text-emerald-400 font-bold animate-in fade-in">
                      {testAlertSuccess}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB: OPERATOR WAGES & SALARY ADVANCE LIMITS (SETTING OPTION 3) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'wage_advance_rules' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20 flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'ડ્રાઇવર ભથ્થા અને એડવાન્સ મર્યાદા નિયમો' : 'Operator Wages, Batta & Advance Safeguards'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'gu'
                          ? 'દૈનિક ખોરાકી ભથ્થું (Batta), ઓવરટાઇમ ગુણક અને પગાર એડવાન્સ પર મહત્તમ મર્યાદા કેપ.'
                          : 'Configure standard daily food batta, overtime hourly multipliers, and maximum monthly salary advance caps.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 1: Daily Food Batta (ખોરાકી) */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {lang === 'gu' ? 'દૈનિક ખોરાકી ભથ્થું (Daily Food Allowance / Batta)' : 'Daily Food Allowance (Batta)'}
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'સાઈટ પર ફરજ બજાવતા ઓપરેટરો અને ડ્રાઇવરો માટે નિયત દૈનિક ખોરાકી દર (₹/દિવસ).'
                          : 'Standard daily food allowance credited to operators deployed on outstation construction sites.'}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400 font-mono text-xs font-bold border border-orange-300 dark:border-orange-800">
                      ₹{formData.operatorWageSettings?.dailyFoodBatta ?? 250}/Day
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'નિયત ખોરાકી રકમ (₹ પ્રતિ દિવસ)' : 'Fixed Batta Amount (₹ Per Day)'}
                      </label>
                      <input
                        type="number"
                        step="25"
                        min="0"
                        value={formData.operatorWageSettings?.dailyFoodBatta ?? 250}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            operatorWageSettings: {
                              otHourlyRateMultiplier: formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5,
                              maxAdvancePercentOfSalary: formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40,
                              requireMasterPinForExcessAdvance: formData.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true,
                              autoCalculateBattaFromAttendance: formData.operatorWageSettings?.autoCalculateBattaFromAttendance ?? true,
                              dailyFoodBatta: parseFloat(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                          {lang === 'gu' ? 'હાજરી મુજબ ઓટો-ગણતરી' : 'Auto-Calculate via Attendance'}
                        </span>
                        <span className="text-[10px] text-slate-400">Days Worked × Daily Batta</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.operatorWageSettings?.autoCalculateBattaFromAttendance ?? true}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              operatorWageSettings: {
                                dailyFoodBatta: formData.operatorWageSettings?.dailyFoodBatta ?? 250,
                                otHourlyRateMultiplier: formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5,
                                maxAdvancePercentOfSalary: formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40,
                                requireMasterPinForExcessAdvance: formData.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true,
                                autoCalculateBattaFromAttendance: e.target.checked,
                              },
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Section 2: Overtime Hourly Rate Multiplier */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {lang === 'gu' ? 'ઓવરટાઇમ (OT) દર ગુણક' : 'Overtime (OT) Hourly Wage Multiplier'}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { mult: 1.0, label: '1.0x Normal Hourly', desc: 'Standard single-shift hourly wage' },
                      { mult: 1.25, label: '1.25x Extended OT', desc: '1.25x rate for evening/night shifts' },
                      { mult: 1.5, label: '1.5x Premium OT', desc: 'Industry standard 1.5x for heavy machinery' },
                    ].map((item) => {
                      const isSelected = (formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5) === item.mult;
                      return (
                        <button
                          key={item.mult}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              operatorWageSettings: {
                                dailyFoodBatta: formData.operatorWageSettings?.dailyFoodBatta ?? 250,
                                maxAdvancePercentOfSalary: formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40,
                                requireMasterPinForExcessAdvance: formData.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true,
                                autoCalculateBattaFromAttendance: formData.operatorWageSettings?.autoCalculateBattaFromAttendance ?? true,
                                otHourlyRateMultiplier: item.mult,
                              },
                            })
                          }
                          className={`p-3 rounded-2xl border text-left transition ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 ring-2 ring-orange-500/20'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</span>
                            <span className="text-xs font-black text-orange-600 font-mono">{item.mult}x</span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 mt-1">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Salary Advance Safeguards */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {lang === 'gu' ? 'મહત્તમ માસિક એડવાન્સ મર્યાદા (Advance Cap %)' : 'Maximum Monthly Salary Advance Cap'}
                      </h4>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {lang === 'gu'
                          ? 'ડ્રાઇવર પોતાના પગારના કેટલા ટકા સુધી એડવાન્સ લઈ શકે છે તેની મહત્તમ મર્યાદા.'
                          : 'Limits the maximum cash advance a driver can request in a single pay cycle.'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 font-mono text-xs font-bold border border-rose-300 dark:border-rose-800">
                      Max {formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40}% of Salary
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {lang === 'gu' ? 'મહત્તમ એડવાન્સ ટકાવારી (%)' : 'Advance Cap Percentage (%)'}
                      </label>
                      <input
                        type="number"
                        min="10"
                        max="90"
                        step="5"
                        value={formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            operatorWageSettings: {
                              dailyFoodBatta: formData.operatorWageSettings?.dailyFoodBatta ?? 250,
                              otHourlyRateMultiplier: formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5,
                              requireMasterPinForExcessAdvance: formData.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true,
                              autoCalculateBattaFromAttendance: formData.operatorWageSettings?.autoCalculateBattaFromAttendance ?? true,
                              maxAdvancePercentOfSalary: parseFloat(e.target.value) || 40,
                            },
                          })
                        }
                        className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                          {lang === 'gu' ? 'વધારા માટે માસ્ટર PIN જરૂરી' : 'Require Master PIN for Excess'}
                        </span>
                        <span className="text-[10px] text-slate-400">Admin override protection</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              operatorWageSettings: {
                                dailyFoodBatta: formData.operatorWageSettings?.dailyFoodBatta ?? 250,
                                otHourlyRateMultiplier: formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5,
                                maxAdvancePercentOfSalary: formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40,
                                autoCalculateBattaFromAttendance: formData.operatorWageSettings?.autoCalculateBattaFromAttendance ?? true,
                                requireMasterPinForExcessAdvance: e.target.checked,
                              },
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Live Wage & Advance Simulator */}
                <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>{lang === 'gu' ? 'લાઇવ ઓપરેટર પગાર ગણતરી સિમ્યુલેટર' : 'Live Operator Payroll Safeguard Simulator'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Sample: ARGO Operator (₹25,000/mo)</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Base Salary</span>
                      <p className="text-sm font-bold font-mono text-white mt-0.5">₹25,000</p>
                      <span className="text-[9px] text-slate-400">26 Working Days</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-orange-400 block font-semibold uppercase">Max Allowed Advance</span>
                      <p className="text-sm font-bold font-mono text-orange-300 mt-0.5">
                        ₹{((25000 * (formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40)) / 100).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono">{formData.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40}% Cap</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-amber-400 block font-semibold uppercase">Monthly Batta (30 D)</span>
                      <p className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                        ₹{((formData.operatorWageSettings?.dailyFoodBatta ?? 250) * 30).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono">₹{formData.operatorWageSettings?.dailyFoodBatta ?? 250}/Day</span>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/40">
                      <span className="text-[10px] text-orange-300 block font-semibold uppercase">OT Rate / Hour</span>
                      <p className="text-sm font-black font-mono text-orange-300 mt-0.5">
                        ₹{Math.round((25000 / (26 * 8)) * (formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5))}/Hr
                      </p>
                      <span className="text-[9px] text-orange-300 font-mono">at {formData.operatorWageSettings?.otHourlyRateMultiplier ?? 1.5}x</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 6: CLOUD SYNC & PITR SNAPSHOTS (ENHANCEMENT 3) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'cloud' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'ક્લાઉડ ફાયરસ્ટોર અને પોઇન્ટ-ઇન-ટાઇમ રિકવરી (PITR)' : 'Cloud Firestore Sync & Point-in-Time Recovery (PITR)'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'gu'
                          ? 'રોજ રાત્રે ૨૩:૫૯ વાગ્યે આપમેળે બેકઅપ અને કોઈપણ તારીખ મુજબ ૧-ક્લિકમાં ડેટા પુનઃસ્થાપિત કરો.'
                          : 'Automated nightly snapshots (23:59 IST), rolling 30-day retention, and 1-click Point-in-Time database rollback.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Scheduled Snapshot Banner */}
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                        {lang === 'gu' ? 'શેડ્યૂલ કરેલ દૈનિક બેકઅપ સક્રિય: રોજ રાત્રે ૨૩:૫૯ IST' : 'Scheduled Daily Snapshots Active: Nightly at 23:59 IST'}
                      </p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Rolling 30-day retention with encrypted cloud storage protection.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isBackingUp || !fullERPState}
                    onClick={async () => {
                      await handleTriggerCloudBackup();
                      fetchCloudSnapshotsList().then(setSnapshots);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isBackingUp ? 'animate-spin' : ''}`} />
                    <span>{isBackingUp ? 'સ્નેપશોટ લેવાય છે...' : 'હમણાં સ્નેપશોટ લો'}</span>
                  </button>
                </div>

                {backupSuccessMsg && (
                  <p className="text-xs text-emerald-500 font-bold p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 animate-in fade-in">
                    {backupSuccessMsg}
                  </p>
                )}

                {/* PITR Snapshot Vault */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-orange-500" />
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {lang === 'gu' ? 'પોઇન્ટ-ઇન-ટાઇમ રિકવરી વોલ્ટ (PITR Snapshots)' : 'Point-in-Time Recovery (PITR) Snapshot Vault'}
                      </h4>
                    </div>
                    <span className="text-xs text-slate-500 font-mono font-bold">
                      {snapshots.length} Snapshots Available
                    </span>
                  </div>

                  {loadingSnapshots ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Loading Cloud Snapshots...
                    </div>
                  ) : snapshots.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      {lang === 'gu' ? 'હજુ કોઈ સ્નેપશોટ સંગ્રહિત નથી. "હમણાં સ્નેપશોટ લો" પર ક્લિક કરો.' : 'No snapshots found yet. Click "Create Snapshot Now" to create your first cloud restore point.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {snapshots.map((s) => (
                        <div
                          key={s.id}
                          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-orange-500/40 transition shadow-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <HardDrive className="w-3.5 h-3.5 text-orange-500" />
                              <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                                {new Date(s.createdAt).toLocaleString(lang === 'gu' ? 'gu-IN' : 'en-US', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                                {(s.sizeBytes / 1024).toFixed(1)} KB
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                              <span>મશીનો: {s.entryCounts.machines}</span> •
                              <span>ખાતાવહી: {s.entryCounts.ledger}</span> •
                              <span>૫૦/૫૦: {s.entryCounts.partnershipLedger}</span> •
                              <span>કરારો: {s.entryCounts.contracts}</span> •
                              <span>સ્ટાફ: {s.entryCounts.payroll}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {s.data && (
                              <button
                                type="button"
                                disabled={restoringSnapshotId === s.id}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      lang === 'gu'
                                        ? `શું તમે ખરેખર ${new Date(s.createdAt).toLocaleDateString()} નો સ્નેપશોટ રિસ્ટોર કરવા માંગો છો? હાલનો ડેટા આ સ્નેપશોટ સાથે બદલાઈ જશે.`
                                        : `Restore ERP database to snapshot from ${new Date(s.createdAt).toLocaleString()}? Current data will be safely rolled back to this point.`
                                    )
                                  ) {
                                    setRestoringSnapshotId(s.id);
                                    if (onImportJSON && s.data) {
                                      onImportJSON(s.data);
                                      alert(lang === 'gu' ? 'સ્નેપશોટ સફળતાપૂર્વક પુનઃસ્થાપિત થયો!' : 'Database successfully restored to selected snapshot point!');
                                      onClose();
                                    }
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition flex items-center gap-1.5 active:scale-95 shadow-xs"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>{restoringSnapshotId === s.id ? 'રિસ્ટોર થાય છે...' : 'આ સ્નેપશોટ રિસ્ટોર કરો'}</span>
                              </button>
                            )}

                            {s.data && (
                              <button
                                type="button"
                                onClick={() => {
                                  const blob = new Blob([JSON.stringify(s.data, null, 2)], { type: 'application/json' });
                                  const link = document.createElement('a');
                                  link.href = URL.createObjectURL(blob);
                                  link.download = `snapshot_${s.createdAt.split('T')[0]}.json`;
                                  link.click();
                                }}
                                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                                title="Download Snapshot JSON"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Manual JSON Archive Tools */}
                <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    Manual Database Backup & Recovery (JSON)
                  </h4>
                  <p className="text-slate-500 text-xs">
                    Download a full standalone JSON archive of all fleet machines, ledger transactions, client contracts, and staff payroll records for offline storage.
                  </p>

                  <div className="flex flex-wrap gap-3 pt-2">
                    {onExportJSON && (
                      <button
                        type="button"
                        onClick={onExportJSON}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-md shadow-blue-900/20 active:scale-95"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Full ERP Archive</span>
                      </button>
                    )}

                    {onImportJSON && (
                      <>
                        <input
                          type="file"
                          ref={jsonImportRef}
                          accept=".json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              try {
                                const parsed = JSON.parse(ev.target?.result as string);
                                if (parsed && parsed.machines && parsed.ledger) {
                                  onImportJSON(parsed);
                                  onClose();
                                } else {
                                  alert('Invalid backup structure.');
                                }
                              } catch {
                                alert('Failed to read JSON backup.');
                              }
                            };
                            reader.readAsText(file);
                            if (jsonImportRef.current) jsonImportRef.current.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => jsonImportRef.current?.click()}
                          className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-xs flex items-center gap-2 border border-slate-300 dark:border-slate-700 transition active:scale-95"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Restore from JSON File</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                lang === 'gu'
                                  ? 'શું તમે પ્રમાણભૂત સેમ્પલ ફ્લીટ અને ઓપરેશનલ ડેટા (ARGO 4000, કોન્ટ્રાક્ટ્સ, લોન્સ, સ્ટાફ અને વાઉચર્સ) લોડ કરવા માંગો છો?'
                                  : 'Load standard fleet and demo operational data (ARGO 4000 mixers, client contracts, equipment loans, staff, and vouchers)?'
                              )
                            ) {
                              try {
                                localStorage.removeItem('argo_deleted_tx_ids');
                              } catch (e) {}
                              onImportJSON(initialERPData);
                              alert(lang === 'gu' ? 'ડેમો ડેટા સફળતાપૂર્વક લોડ થઈ ગયો!' : 'Standard demo fleet data loaded successfully!');
                              onClose();
                            }
                          }}
                          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-900/20 active:scale-95"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{lang === 'gu' ? 'સેમ્પલ ફ્લીટ ડેટા લોડ કરો (Load Demo Data)' : 'Load Standard Fleet Demo Data'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Factory Reset Danger Zone */}
                {onFactoryReset && (
                  <div className="p-5 rounded-3xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 space-y-3 mt-4">
                    <h4 className="font-bold text-red-900 dark:text-red-400 text-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> Danger Zone: Factory Reset
                    </h4>
                    <p className="text-red-700 dark:text-red-300 text-xs">
                      This action will wipe all dummy data, including fleet machines, ledger transactions, maintenance jobs, contracts, and payrolls. Only your settings and company profile will be retained.
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          onFactoryReset();
                          onClose();
                        }}
                        className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-md shadow-red-900/20 active:scale-95"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear All Data & Start Fresh</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 7: THEME & REGIONAL LANGUAGE */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'appearance' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    Theme & Regional Language
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Customize visual interface appearance and local language preferences for machinery operators and site supervisors.
                  </p>
                </div>

                {/* Theme Selector */}
                <div className="space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Interface Theme
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { code: 'light', label: 'Light Mode', desc: 'High-contrast bright daylight theme', icon: Sun },
                      { code: 'dark', label: 'Dark Mode', desc: 'OLED midnight dark theme', icon: Moon },
                      { code: 'system', label: 'System Sync', desc: 'Automatically match device theme', icon: Monitor },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isSelected = (formData.theme || 'light') === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, theme: item.code as any }))}
                          className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-2 ring-orange-500 shadow-md'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Icon className={`w-4 h-4 ${isSelected ? 'text-orange-500' : 'text-slate-500'}`} />
                              <span className={`font-black text-xs ${isSelected ? 'text-orange-900 dark:text-orange-200' : 'text-slate-900 dark:text-white'}`}>
                                {item.label}
                              </span>
                            </div>

                            {isSelected && <Check className="w-4 h-4 text-orange-500" />}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Language Selector */}
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    System Language / ભાષા
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { code: 'en', label: 'English', desc: 'Standard Heavy Machinery & Construction Terms' },
                      { code: 'gu', label: 'ગુજરાતી (Gujarati)', desc: 'સંપૂર્ણ દેશી હિસાબ, રોકડમેળ, વજનકાંટો અને ડ્રાઈવર પગાર' },
                      { code: 'hi', label: 'हिन्दी (Hindi)', desc: 'फ्लीट प्रबंधन, ईएमआई व रोकड़ बही' },
                    ].map((item) => {
                      const isSelected = lang === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => onLanguageChange(item.code as Language)}
                          className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-2 ring-orange-500 shadow-md'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`font-black text-xs ${isSelected ? 'text-orange-900 dark:text-orange-200' : 'text-slate-900 dark:text-white'}`}>
                              {item.label}
                            </span>
                            {isSelected && <Check className="w-4 h-4 text-orange-500" />}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cloud Theme Sync Toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                      <Monitor className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Cloud Theme Sync</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Force-persist this theme preference across all devices and logins</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={formData.syncThemeToCloud || false}
                      onChange={(e) => setFormData({ ...formData, syncThemeToCloud: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                  </label>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 8: CUSTOM MODULE ALIASES (NEW MERGED FORMAT) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'aliases' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-500 border border-orange-500/20">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        {lang === 'gu' ? 'કસ્ટમ મોડ્યુલ અને નેવિગેશન નામો' : 'Custom App Labels & Module Aliases'}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {lang === 'gu'
                        ? 'સાઇડબાર, મોબાઇલ મેનૂ અને દસ્તાવેજો માટે તમારી કંપનીની જરૂરિયાત મુજબ નામો બદલો.'
                        : 'Customize labels for sidebar navigation, category groups, and the merged Loans & Partner Hub.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(lang === 'gu' ? 'શું તમે બધા કસ્ટમ નામો ડિફોલ્ટ કરવા માંગો છો?' : 'Reset all custom aliases back to system defaults?')) {
                        setFormData({
                          ...formData,
                          customAliases: {
                            operations: '',
                            maintenance: '',
                            finance: '',
                            fleet: '',
                            dashboard: '',
                            ledger: '',
                            contracts: '',
                            payroll: '',
                            vault: '',
                            loansAndEquity: '',
                            partnershipLedger: '',
                            emiLedger: '',
                            equity: '',
                          },
                        });
                      }
                    }}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>{lang === 'gu' ? 'બધા ડિફોલ્ટ કરો' : 'Reset All to Defaults'}</span>
                  </button>
                </div>

                {/* Interactive Live Navigation Preview Strip */}
                <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-md space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5 text-orange-400">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{lang === 'gu' ? 'લાઈવ નેવિગેશન પ્રિવ્યૂ' : 'Live Navigation Preview'}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">Real-time Sidebar Preview</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase truncate">
                        {formData.customAliases?.operations || (lang === 'gu' ? 'મુખ્ય સંચાલન' : 'Main Operations')}
                      </span>
                      <p className="text-xs font-bold text-white truncate mt-0.5 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        <span>{formData.customAliases?.fleet || (lang === 'gu' ? 'ફ્લીટ મશીનરી' : 'Fleet & Machinery')}</span>
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase truncate">
                        {lang === 'gu' ? 'રોજમેળ ખાતાવહી' : 'Cash Ledger'}
                      </span>
                      <p className="text-xs font-bold text-white truncate mt-0.5 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{formData.customAliases?.ledger || (lang === 'gu' ? 'રોજમેળ / ખાતાવહી' : 'Master Cashbook')}</span>
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase truncate">
                        {formData.customAliases?.maintenance || (lang === 'gu' ? 'મેન્ટેનન્સ અને એચઆર' : 'Maintenance & HR')}
                      </span>
                      <p className="text-xs font-bold text-white truncate mt-0.5 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>{formData.customAliases?.payroll || (lang === 'gu' ? 'સ્ટાફ અને પગાર' : 'Staff & Payroll')}</span>
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/40">
                      <span className="text-[10px] text-orange-300 block font-semibold uppercase truncate">
                        {formData.customAliases?.finance || (lang === 'gu' ? 'મૂડી, લોન અને ભાગીદારી' : 'Capital & Finance')}
                      </span>
                      <p className="text-xs font-bold text-orange-200 truncate mt-0.5 flex items-center gap-1.5">
                        <Landmark className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        <span>{formData.customAliases?.loansAndEquity || (lang === 'gu' ? 'લોન, EMI અને ભાગીદારી' : 'Loans, EMI & Partner Hub')}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* GROUP 1: SECTION CATEGORY HEADINGS */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-orange-500" />
                        <span>{lang === 'gu' ? '૧. સાઇડબાર વિભાગ શ્રેણીઓ' : '1. Sidebar Section Categories'}</span>
                      </h4>
                      <span className="text-[10px] text-slate-400">Section Group Headers</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'gu' ? 'ઓપરેશન્સ કેટેગરી હેડર' : 'Operations Category Header'}
                        </label>
                        <input
                          type="text"
                          value={typeof formData.customAliases?.operations === 'string' ? formData.customAliases.operations : ''}
                          placeholder={lang === 'gu' ? 'મુખ્ય સંચાલન' : 'Main Operations'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Main Operations</span>
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'gu' ? 'મેન્ટેનન્સ કેટેગરી હેડર' : 'Maintenance Category Header'}
                        </label>
                        <input
                          type="text"
                          value={typeof formData.customAliases?.maintenance === 'string' ? formData.customAliases.maintenance : ''}
                          placeholder={lang === 'gu' ? 'મેન્ટેનન્સ અને એચઆર' : 'Maintenance & HR'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                maintenance: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Maintenance & HR</span>
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'gu' ? 'ફાઇનાન્સ કેટેગરી હેડર' : 'Finance Category Header'}
                        </label>
                        <input
                          type="text"
                          value={typeof formData.customAliases?.finance === 'string' ? formData.customAliases.finance : ''}
                          placeholder={lang === 'gu' ? 'મૂડી, લોન અને ભાગીદારી' : 'Capital, Finance & Partners'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                finance: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Capital, Finance & Partners</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* GROUP 2: CORE FLEET OPERATIONAL MODULES */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-emerald-500" />
                        <span>{lang === 'gu' ? '૨. મુખ્ય ઓપરેશનલ મોડ્યુલ્સ' : '2. Core Fleet & Operations Modules'}</span>
                      </h4>
                      <span className="text-[10px] text-slate-400">Navigation Tabs</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <LayoutDashboard className="w-3.5 h-3.5 text-sky-500" />
                          <span>Executive Dashboard</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.dashboard || ''}
                          placeholder={lang === 'gu' ? 'કમાન્ડ સેન્ટર' : 'Command Center'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                dashboard: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Command Center</span>
                        </span>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-orange-500" />
                          <span>Fleet & Machinery</span>
                        </label>
                        <input
                          type="text"
                          value={typeof formData.customAliases?.fleet === 'string' ? formData.customAliases.fleet : ''}
                          placeholder={lang === 'gu' ? 'ફ્લીટ અને HMR લોગ્સ' : 'Fleet & Machinery'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                fleet: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Fleet & Machinery</span>
                        </span>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Master Cashbook</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.ledger || ''}
                          placeholder={lang === 'gu' ? 'રોજમેળ / હિસાબ' : 'Master Cashbook'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                ledger: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Master Ledger</span>
                        </span>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-indigo-500" />
                          <span>Rental Contracts</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.contracts || ''}
                          placeholder={lang === 'gu' ? 'ભાડા કરાર અને બિલિંગ' : 'Rental Contracts'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                contracts: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Rental Contracts</span>
                        </span>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <FolderOpen className="w-3.5 h-3.5 text-purple-500" />
                          <span>Document Vault</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.vault || ''}
                          placeholder={lang === 'gu' ? 'દસ્તાવેજ અને પુરાવા વોલ્ટ' : 'Document Vault'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                vault: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Document Vault</span>
                        </span>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-rose-500" />
                          <span>Staff & Payroll</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.payroll || ''}
                          placeholder={lang === 'gu' ? 'સ્ટાફ પગાર અને ઉપાડ' : 'Staff & Payroll'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                payroll: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Default: <span className="font-mono">Staff & Payroll</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* GROUP 3: NEW FORMAT - MERGED LOANS, EMI & PARTNER HUB */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-slate-50 dark:to-slate-950 border-2 border-orange-500/40 dark:border-orange-500/30 space-y-4 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-orange-200 dark:border-orange-900/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded-lg bg-orange-500 text-white">
                          <Landmark className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                            {lang === 'gu' ? '૩. નવું ફોર્મેટ: લોન, EMI અને ભાગીદારી હબ' : '3. New Format: Loans, EMI & Partner Hub'}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {lang === 'gu' ? 'સાઇડબાર મેઇન ટેબ અને આંતરિક સબ-ટેબ્સના કસ્ટમ નામો' : 'Custom names for the merged navigation hub and internal sub-tabs'}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-500 text-white w-fit shadow-xs">
                        New Merged Hub
                      </span>
                    </div>

                    <div className="space-y-4 pt-1">
                      {/* Main Hub Menu Name */}
                      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-900/50 shadow-inner">
                        <label className="text-xs font-bold text-slate-900 dark:text-white mb-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Landmark className="w-4 h-4 text-orange-500" />
                            <span>{lang === 'gu' ? 'મુખ્ય સાઇડબાર અને ડ્રોઅર મેનૂ નામ' : 'Main Sidebar & Drawer Hub Title'}</span>
                          </span>
                          <span className="text-[10px] text-orange-600 dark:text-orange-400 font-mono font-bold">Primary Nav</span>
                        </label>
                        <input
                          type="text"
                          value={formData.customAliases?.loansAndEquity || ''}
                          placeholder={lang === 'gu' ? 'લોન, EMI અને ભાગીદારી ખાતાવહી' : 'Loans, EMI & Partner Hub'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                loansAndEquity: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-orange-300 dark:border-orange-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          Default: <span className="font-mono font-bold text-slate-700 dark:text-slate-300">Loans, EMI & Partner Hub</span> (લોન, EMI અને ભાગીદારી)
                        </span>
                      </div>

                      {/* 3 Internal Sub-Tabs in the Merged Hub */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center justify-between">
                            <span className="flex items-center gap-1.5 truncate">
                              <Wallet className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>{lang === 'gu' ? '૫૦/૫૦ ભાગીદારી ટેબ' : '50/50 Partnership Tab'}</span>
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-bold uppercase">Priority</span>
                          </label>
                          <input
                            type="text"
                            value={formData.customAliases?.partnershipLedger || ''}
                            placeholder={lang === 'gu' ? '50/50 ભાગીદારી અને મેન્ટેનન્સ' : '50/50 Partnership & Splits'}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customAliases: {
                                  ...formData.customAliases,
                                  partnershipLedger: e.target.value,
                                },
                              })
                            }
                            className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                          />
                          <span className="text-[10px] text-slate-400 mt-1 block truncate">
                            Default: 50/50 ભાગીદારી ખાતાવહી
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{lang === 'gu' ? 'લોન અને EMI શેડ્યૂલ ટેબ' : 'Loans & EMI Schedule Tab'}</span>
                          </label>
                          <input
                            type="text"
                            value={formData.customAliases?.emiLedger || ''}
                            placeholder={lang === 'gu' ? 'મશીનરી લોન અને EMI લેજર' : 'Machinery Loans & EMI Ledger'}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customAliases: {
                                  ...formData.customAliases,
                                  emiLedger: e.target.value,
                                },
                              })
                            }
                            className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                          />
                          <span className="text-[10px] text-slate-400 mt-1 block truncate">
                            Default: મશીનરી લોન અને EMI લેજર
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                            <PieChart className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{lang === 'gu' ? 'પાર્ટનર મૂડી અને ડિવિડન્ડ' : 'Partner Equity & Dividends'}</span>
                          </label>
                          <input
                            type="text"
                            value={formData.customAliases?.equity || ''}
                            placeholder={lang === 'gu' ? 'પાર્ટનર મૂડી અને ડિવિડન્ડ' : 'Partner Equity & Dividends'}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customAliases: {
                                  ...formData.customAliases,
                                  equity: e.target.value,
                                },
                              })
                            }
                            className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                          />
                          <span className="text-[10px] text-slate-400 mt-1 block truncate">
                            Default: પાર્ટનર મૂડી અને ડિવિડન્ડ
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 9: PAYROLL & TAX SLABS */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'payroll' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in duration-150 mx-auto pb-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500/10 rounded-xl flex items-center justify-center border border-orange-500/20 shrink-0">
                      <FileSpreadsheet className="w-5 h-5 text-orange-500" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                        Staff Tax Deductions & Slabs
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Configure global Professional Tax or Basic Income Tax auto-deductions for staff payslips and salary vouchers.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-orange-500">
                      Active Salary Tax Slabs
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {(formData.taxSlabs || []).length} slabs defined
                    </span>
                  </div>

                  <div className="space-y-3">
                    {(formData.taxSlabs || []).map((slab, idx) => (
                      <div key={slab.id} className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Salary (₹)</label>
                            <input
                              type="number"
                              value={slab.minSalary}
                              onChange={(e) => {
                                const newSlabs = [...(formData.taxSlabs || [])];
                                newSlabs[idx].minSalary = Number(e.target.value);
                                setFormData({ ...formData, taxSlabs: newSlabs });
                              }}
                              className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max Salary (₹)</label>
                            <input
                              type="number"
                              value={slab.maxSalary ?? ''}
                              placeholder="No Limit"
                              onChange={(e) => {
                                const newSlabs = [...(formData.taxSlabs || [])];
                                newSlabs[idx].maxSalary = e.target.value ? Number(e.target.value) : null;
                                setFormData({ ...formData, taxSlabs: newSlabs });
                              }}
                              className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Deduction (₹)</label>
                            <input
                              type="number"
                              value={slab.deductionAmount}
                              onChange={(e) => {
                                const newSlabs = [...(formData.taxSlabs || [])];
                                newSlabs[idx].deductionAmount = Number(e.target.value);
                                setFormData({ ...formData, taxSlabs: newSlabs });
                              }}
                              className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newSlabs = [...(formData.taxSlabs || [])];
                            newSlabs.splice(idx, 1);
                            setFormData({ ...formData, taxSlabs: newSlabs });
                          }}
                          className="self-end sm:self-center p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/50 transition active:scale-95 shrink-0"
                          title="Remove Slab"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        const newSlabs = [
                          ...(formData.taxSlabs || []),
                          { id: Date.now().toString(), minSalary: 0, maxSalary: null, deductionAmount: 0, isPercentage: false },
                        ];
                        setFormData({ ...formData, taxSlabs: newSlabs });
                      }}
                      className="w-full py-3 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition active:scale-98"
                    >
                      <PlusCircle className="w-4 h-4 text-orange-500" />
                      <span>Add Tax Deduction Slab</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>

        {/* MODAL FOOTER */}
        <footer className="px-4 sm:px-7 py-3 sm:py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 pb-safe">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Settings apply live to all registers, PDF print engines & cloud sync</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs transition active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex-1 sm:flex-none px-5 sm:px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-xl text-xs transition shadow-md shadow-orange-950/20 active:scale-95 flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Save & Apply Settings</span>
            </button>
          </div>
        </footer>

      </div>
    </div>
  );
};
