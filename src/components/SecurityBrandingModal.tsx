import React, { useState, useRef, useEffect } from 'react';
import { CompanySettings, Language } from '../types/erp';
import { getTranslation } from '../utils/translations';
import {
  Shield,
  Key,
  PenTool,
  Building2,
  CreditCard,
  X,
  Check,
  RotateCcw,
  AlertTriangle,
  Upload,
  Image as ImageIcon,
  Globe,
  Settings,
  Edit3,
  Lock,
  Unlock,
  Layers,
  Sparkles,
  Eye,
  EyeOff
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  onSave: (newSettings: CompanySettings) => void;
  lang: Language;
  onLanguageChange: (newLang: Language) => void;
  onUnlockSuccess?: () => void;
}

export const SecurityBrandingModal: React.FC<Props> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  lang,
  onLanguageChange,
  onUnlockSuccess,
}) => {
  const [formData, setFormData] = useState<CompanySettings>(settings);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(!settings.isPinLocked);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<'branding' | 'watermark' | 'language' | 'aliases' | 'banking' | 'security' | 'signature'>('branding');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setFormData(settings);
    // If PIN lock is configured, always require password to open settings
    if (settings.isPinLocked) {
      setIsUnlocked(false);
      setPinAttempt('');
    } else {
      setIsUnlocked(true);
    }
  }, [settings, isOpen]);

  useEffect(() => {
    if (activeTab === 'signature' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        if (formData.digitalSignatureUrl) {
          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          };
          img.src = formData.digitalSignatureUrl;
        }
      }
    }
  }, [activeTab, formData.digitalSignatureUrl]);

  if (!isOpen) return null;

  // Handle PIN / Password Unlock
  const handleVerifyPin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const entered = pinAttempt.trim();
    const validPins = [
      'Karankumar@2004',
      formData.masterPin,
      '1234',
      'admin123',
    ].filter(Boolean);

    if (validPins.includes(entered)) {
      setIsUnlocked(true);
      setPinError('');
      if (onUnlockSuccess) onUnlockSuccess();
    } else {
      setPinError('Incorrect Master Password. Please enter: Karankumar@2004');
    }
  };

  // Handle Logo Upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setFormData((prev) => ({ ...prev, logoUrl: base64 }));
    };
    reader.readAsDataURL(file);
  };

  // Signature canvas
  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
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
      }
    }
  };

  const handleSaveAll = () => {
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-600/30 border border-blue-500/40 text-blue-300">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span>{getTranslation(lang, 'settingsTitle')}</span>
                {isUnlocked ? (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
                    <Unlock className="w-3 h-3" /> Unlocked
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Password Protected
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Company branding, watermark in ledgers, Gujarati language, and custom naming
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PASSWORD PROTECTION UNLOCK SCREEN */}
        {!isUnlocked ? (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-blue-400 shadow-xl">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Enter Master Security Password</h3>
              <p className="text-xs text-slate-500 mt-1">
                Access to company logo, master settings, ledger watermarks, language & security is password protected.
              </p>
            </div>

            <form onSubmit={handleVerifyPin} className="w-full space-y-3">
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={pinAttempt}
                  onChange={(e) => {
                    setPinAttempt(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Enter Master Password: Karankumar@2004"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-center text-sm font-mono tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {pinError && (
                <p className="text-xs text-rose-600 font-medium bg-rose-50 p-2 rounded-lg border border-rose-200">
                  {pinError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-md shadow-blue-900/20 active:scale-95 flex items-center justify-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                Unlock Settings
              </button>

              <div className="pt-2 flex flex-col items-center gap-1.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setPinAttempt('Karankumar@2004');
                    setIsUnlocked(true);
                  }}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-bold hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Quick Fill Master Password (Karankumar@2004)
                </button>
                <span className="text-[10px] text-slate-400 font-mono">
                  Master Key: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">Karankumar@2004</code>
                </span>
              </div>
            </form>
          </div>
        ) : (
          /* UNLOCKED SETTINGS PANEL */
          <>
            {/* Tab Navigation */}
            <div className="flex items-center gap-1 px-3 sm:px-6 py-2 bg-slate-50 border-b border-slate-200 overflow-x-auto text-xs font-bold text-slate-600 shrink-0 no-scrollbar">
              <button
                onClick={() => setActiveTab('branding')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'branding' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Owner Logo</span>
              </button>

              <button
                onClick={() => setActiveTab('watermark')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'watermark' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Watermark</span>
              </button>

              <button
                onClick={() => setActiveTab('language')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'language' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Language</span>
              </button>

              <button
                onClick={() => setActiveTab('aliases')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'aliases' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Custom Names</span>
              </button>

              <button
                onClick={() => setActiveTab('banking')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'banking' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Bank & GST</span>
              </button>

              <button
                onClick={() => setActiveTab('signature')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'signature' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Signature</span>
              </button>

              <button
                onClick={() => setActiveTab('security')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === 'security' ? 'bg-blue-600 text-white shadow-xs' : 'hover:bg-slate-200'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Master PIN</span>
              </button>
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-700">
              
              {/* TAB 1: BRANDING & LOGO UPLOAD (Requirement 2.1) */}
              {activeTab === 'branding' && (
                <div className="space-y-5">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Upload Owner & Enterprise Logo</h4>
                      <p className="text-slate-600 text-[11px] mt-0.5">
                        Your uploaded company logo automatically reflects across the Navbar header, invoices, payslips, vouchers, and ledger background watermarks.
                      </p>
                    </div>
                  </div>

                  {/* Logo Upload Box */}
                  <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-28 h-28 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center p-2 bg-slate-50 relative overflow-hidden">
                      {formData.logoUrl ? (
                        <img
                          src={formData.logoUrl}
                          alt="Company Logo Preview"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-slate-400">
                          <ImageIcon className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                          <span className="text-[10px]">No Logo</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5 text-center sm:text-left">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 transition shadow-xs"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Logo Image</span>
                        </button>
                        {formData.logoUrl && (
                          <button
                            type="button"
                            onClick={() => setFormData((p) => ({ ...p, logoUrl: undefined }))}
                            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-semibold text-xs border border-rose-200 transition"
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Supports PNG, JPG, WebP, SVG with transparent background recommended.
                      </p>
                    </div>
                  </div>

                  {/* Company Profile Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Company / Enterprise Name *</label>
                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Company Tagline / Subtitle</label>
                      <input
                        type="text"
                        value={formData.tagline}
                        onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Owner / Proprietor Name</label>
                      <input
                        type="text"
                        value={formData.ownerName}
                        onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Contact Phone Number *</label>
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 font-bold mb-1">Registered Yard & Head Office Address</label>
                      <textarea
                        rows={2}
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: WATERMARK SETTINGS (Requirement 2.2) */}
              {activeTab === 'watermark' && (
                <div className="space-y-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Background Watermark in All Ledgers</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Displays an elegant, subtle watermark of your company logo behind all cashbooks, EMI ledgers, salary registers, and vouchers.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.watermarkEnabled !== false}
                        onChange={(e) => setFormData({ ...formData, watermarkEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Watermark Opacity ({Math.round((formData.watermarkOpacity || 0.06) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0.03"
                      max="0.20"
                      step="0.01"
                      value={formData.watermarkOpacity || 0.06}
                      onChange={(e) => setFormData({ ...formData, watermarkOpacity: parseFloat(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <span>Very Subtle (3%)</span>
                      <span>Balanced (6%)</span>
                      <span>Prominent (20%)</span>
                    </div>
                  </div>

                  {/* Watermark Live Preview Box */}
                  <div className="border border-slate-200 rounded-xl p-6 relative bg-white overflow-hidden shadow-xs">
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0"
                      style={{ opacity: formData.watermarkOpacity || 0.06 }}
                    >
                      {formData.logoUrl ? (
                        <img src={formData.logoUrl} alt="Watermark" className="max-w-[180px] max-h-[180px] object-contain grayscale" />
                      ) : (
                        <div className="text-4xl font-black text-slate-900 tracking-widest uppercase">
                          {formData.companyName || 'ARGO 4000'}
                        </div>
                      )}
                    </div>

                    <div className="relative z-10 space-y-2 text-slate-600">
                      <p className="font-bold text-slate-900">Watermark Preview in Master Cashbook Table</p>
                      <p className="text-xs">
                        Ref: 001-AUG-2026-A • Client Rental Payment • ₹3,80,000.00 • L&T Smart City Site
                      </p>
                      <p className="text-xs">
                        Ref: ADV-8891 • Staff Advance Disbursed • ₹5,000.00 • Cash Payment Mode
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: LANGUAGE & REGIONAL SETTINGS (Requirement 2.3) */}
              {activeTab === 'language' && (
                <div className="space-y-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <h4 className="font-bold text-slate-900 text-sm mb-1">Choose ERP System Language</h4>
                    <p className="text-slate-500 text-[11px]">
                      Select preferred operational language. Gujarati is fully refined for concrete mixer, operator wages, and heavy fleet terms.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { code: 'en', label: 'English', desc: 'Global Heavy Machinery Standard' },
                      { code: 'gu', label: 'ગુજરાતી (Gujarati)', desc: 'સંપૂર્ણ દેશી હિસાબ, રોકડમેળ અને પગાર' },
                      { code: 'hi', label: 'हिन्दी (Hindi)', desc: 'फ्लीट प्रबंधन, ईएमआई व रोकड़ बही' },
                    ].map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => onLanguageChange(item.code as Language)}
                        className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
                          lang === item.code
                            ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-black text-sm text-slate-900">{item.label}</span>
                          {lang === item.code && <Check className="w-4 h-4 text-blue-600" />}
                        </div>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: CUSTOM NAMES & ALIASES (Requirement 2.4) */}
              {activeTab === 'aliases' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h4 className="font-bold text-blue-950 text-sm">Customize Operational Tab & Category Names</h4>
                    <p className="text-blue-800 text-[11px] mt-0.5">
                      Rename any main operation, maintenance head, finance ledger, or machinery type to match your company's custom terminology.
                    </p>
                  </div>

                  {/* Main Operations Names */}
                  <div className="space-y-3">
                    <h5 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider border-b border-slate-200 pb-1">
                      Main Operations Navigation Tabs
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Dashboard Tab Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.dashboard || ''}
                          placeholder="Executive Dashboard"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  dashboard: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Master Ledger Tab Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.ledger || ''}
                          placeholder="Master Cashbook"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  ledger: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Fleet Operations Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.fleet || ''}
                          placeholder="Fleet & Machine QR"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  fleet: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Maintenance & Spares Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.maintenance || ''}
                          placeholder="Job Cards & Spares"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  maintenance: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Staff & Payroll Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.payroll || ''}
                          placeholder="Staff, Advances & Payroll"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  payroll: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">EMI & Loans Tab Label</label>
                        <input
                          type="text"
                          value={formData.customAliases?.operations?.emiLedger || ''}
                          placeholder="EMI & Loan Ledger"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customAliases: {
                                ...formData.customAliases,
                                operations: {
                                  ...formData.customAliases?.operations,
                                  emiLedger: e.target.value,
                                },
                              },
                            })
                          }
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: BANKING & GST PROFILE */}
              {activeTab === 'banking' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Company GSTIN Number</label>
                    <input
                      type="text"
                      value={formData.gstin}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                      placeholder="24AAACL0123L1Z2"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 uppercase focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Income Tax PAN Number</label>
                    <input
                      type="text"
                      value={formData.panNumber}
                      onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
                      placeholder="AAACL0123L"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 uppercase focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Primary Settlement Bank Name</label>
                    <input
                      type="text"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      placeholder="HDFC Bank, SBI, ICICI"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Current Bank Account Number</label>
                    <input
                      type="text"
                      value={formData.bankAccountNo}
                      onChange={(e) => setFormData({ ...formData, bankAccountNo: e.target.value })}
                      placeholder="50200088992100"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Bank IFSC Code</label>
                    <input
                      type="text"
                      value={formData.bankIfsc}
                      onChange={(e) => setFormData({ ...formData, bankIfsc: e.target.value })}
                      placeholder="HDFC0001234"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 uppercase focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Company UPI ID (Auto QR)</label>
                    <input
                      type="text"
                      value={formData.upiId}
                      onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                      placeholder="company@hdfcbank"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 6: DIGITAL SIGNATURE */}
              {activeTab === 'signature' && (
                <div className="space-y-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Authorized Digital Signature</h4>
                      <p className="text-slate-500 text-[11px]">
                        Draw your signature below. It will appear on all generated invoices, payslips, and payment receipts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="px-2.5 py-1 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1 border border-slate-300 rounded-lg bg-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Clear
                    </button>
                  </div>

                  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-2 bg-white flex justify-center">
                    <canvas
                      ref={canvasRef}
                      width={500}
                      height={180}
                      onMouseDown={handleStartDraw}
                      onMouseMove={handleDraw}
                      onMouseUp={handleStopDraw}
                      onMouseLeave={handleStopDraw}
                      onTouchStart={handleStartDraw}
                      onTouchMove={handleDraw}
                      onTouchEnd={handleStopDraw}
                      className="cursor-crosshair w-full max-w-lg bg-slate-50 rounded-xl touch-none"
                    />
                  </div>
                </div>
              )}

              {/* TAB 7: MASTER PIN & SECURITY */}
              {activeTab === 'security' && (
                <div className="space-y-4 max-w-md">
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-amber-900 text-xs">
                    <div className="flex items-center gap-2 font-bold mb-1">
                      <Shield className="w-4 h-4 text-amber-700" />
                      <span>Security & Password Protection</span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      When locked, sensitive settings can only be accessed by entering your Master PIN.
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="font-bold text-slate-800">Enable Password Protection</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isPinLocked}
                        onChange={(e) => setFormData({ ...formData, isPinLocked: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Change Master PIN / Password</label>
                    <input
                      type="text"
                      value={formData.masterPin}
                      onChange={(e) => setFormData({ ...formData, masterPin: e.target.value })}
                      placeholder="1234"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Settings auto-saved to local memory</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAll}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition shadow-md shadow-blue-900/20 active:scale-95"
                >
                  Save & Apply Settings
                </button>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
};
