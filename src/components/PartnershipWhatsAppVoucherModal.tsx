import React, { useState, useRef } from 'react';
import { 
  PartnershipLedgerEntry, 
  Language, 
  CompanySettings, 
  PartnerEquity 
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { 
  X, 
  Copy, 
  Check, 
  Printer, 
  Share2, 
  MessageCircle, 
  FileText, 
  ShieldCheck, 
  QrCode, 
  Calendar, 
  Wallet, 
  ArrowRight, 
  Sparkles,
  Download,
  Building2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  entries: PartnershipLedgerEntry[];
  stats: {
    totalJoint: number;
    target50: number;
    runningKaran: number;
    runningJayesh: number;
    karanCount: number;
    jayeshCount: number;
  };
  settlementStatus: {
    diff: number;
    settlementDue: number;
    isEqual: boolean;
    payer: 'Karan' | 'Jayeshbhai';
    receiver: 'Karan' | 'Jayeshbhai';
  };
  settings?: CompanySettings;
  lang?: Language;
  partners?: PartnerEquity[];
}

export const PartnershipWhatsAppVoucherModal: React.FC<Props> = ({
  isOpen,
  onClose,
  entries = [],
  stats,
  settlementStatus,
  settings,
  lang = 'gu',
  partners = [],
}) => {
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'voucher'>('whatsapp');
  const [copied, setCopied] = useState(false);
  const [customNote, setCustomNote] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const voucherRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const companyName = settings?.companyName || 'Adrino / Master Machinery';
  const currentDate = new Date().toISOString().split('T')[0];
  const formattedDate = formatDate(currentDate, 'gu');

  // Format currency in Indian Rupees
  const formatINR = (amt: number) => {
    return '₹' + Math.round(amt).toLocaleString('en-IN');
  };

  const payerNameGujarati = settlementStatus.payer === 'Jayeshbhai' ? 'જયેશભાઈ' : 'કરણ';
  const receiverNameGujarati = settlementStatus.receiver === 'Karan' ? 'કરણ' : 'જયેશભાઈ';

  // Last 4-5 major entries for the summary
  const recentEntries = [...entries]
    .filter(e => e.type !== 'Settlement')
    .slice(-4)
    .reverse();

  // Craft WhatsApp formatted summary text
  const generateWhatsAppMessage = () => {
    const divider = '━━━━━━━━━━━━━━━━━━';
    const lines = [
      `🏗️ *${companyName} — 50/50 હિસાબ સમરી*`,
      `📅 *તારીખ:* ${formattedDate}`,
      divider,
      `💰 *કુલ ખર્ચ:* ${formatINR(stats.totalJoint)}`,
      `⚖️ *૫૦% સરભર ભાગ:* ${formatINR(stats.target50)}`,
      '',
      `👤 *કરણ દ્વારા ચૂકવેલ:* ${formatINR(stats.runningKaran)} (${stats.karanCount} વ્યવહાર)`,
      `👤 *જયેશભાઈ દ્વારા ચૂકવેલ:* ${formatINR(stats.runningJayesh)} (${stats.jayeshCount} વ્યવહાર)`,
      divider,
      `🔔 *હિસાબ પતાવટ સ્ટેટસ:*`,
    ];

    if (settlementStatus.isEqual) {
      lines.push(`✅ *હિસાબ સંપૂર્ણ સરભર છે (૫૦/૫૦ સમાન).*`);
    } else {
      lines.push(`👉 *ચૂકવનાર:* ${payerNameGujarati} → ${receiverNameGujarati}: *${formatINR(settlementStatus.settlementDue)}*`);
      lines.push(`💵 *બાકી પતાવટ રકમ:* ${formatINR(settlementStatus.settlementDue)}`);
    }

    if (recentEntries.length > 0) {
      lines.push(divider);
      lines.push(`📋 *તાજેતરના મુખ્ય ખર્ચ:*`);
      recentEntries.forEach((item) => {
        const who = item.payee === 'Karan' ? 'કરણ' : 'જયેશભાઈ';
        lines.push(`• ${item.description}: ${formatINR(item.amount)} (${who})`);
      });
    }

    if (customNote.trim()) {
      lines.push(divider);
      lines.push(`📝 *નોંધ:* ${customNote.trim()}`);
    }

    lines.push(divider);
    lines.push(`✅ _માસ્ટર મશીનરી એન્ટરપ્રાઇઝ ERP સિસ્ટમ_`);
    lines.push(`🌐 mastermachinery.ai.studio`);

    return lines.join('\n');
  };

  const whatsappMessage = generateWhatsAppMessage();

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendWhatsApp = () => {
    let cleanPhone = recipientPhone.replace(/\D/g, '');
    let url = '';
    if (cleanPhone) {
      if (!cleanPhone.startsWith('91') && cleanPhone.length === 10) {
        cleanPhone = '91' + cleanPhone;
      }
      url = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(whatsappMessage)}`;
    } else {
      url = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappMessage)}`;
    }
    window.open(url, '_blank');
  };

  const handlePrintVoucher = () => {
    window.print();
  };

  // UPI payment QR code string for settlement
  const upiId = settings?.upiId || 'karan@okhdfcbank';
  const upiAmount = settlementStatus.settlementDue.toFixed(2);
  const upiString = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(settlementStatus.receiver)}&am=${upiAmount}&cu=INR&tn=${encodeURIComponent('50/50 Hisaab Settlement')}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiString)}`;

  // Find partner phone if available
  const karanPartner = partners.find(p => p.partnerName?.toLowerCase().includes('karan') || p.name?.toLowerCase().includes('karan'));
  const jayeshPartner = partners.find(p => p.partnerName?.toLowerCase().includes('jayesh') || p.name?.toLowerCase().includes('jayesh'));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>WhatsApp હિસાબ સમરી અને વાઉચર</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                  1-Tap Share
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                50/50 ભાગીદારી પતાવટ • કરણ અને જયેશભાઈ
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle: WhatsApp Text vs. Digital Voucher */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'whatsapp'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp હિસાબ મેસેજ</span>
            </button>

            <button
              onClick={() => setActiveTab('voucher')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'voucher'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>ડિજિટલ હિસાબ વાઉચર રસીદ</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {activeTab === 'whatsapp' ? (
            /* ============================================================ */
            /* TAB 1: WHATSAPP FORMATTED SUMMARY SHARE                      */
            /* ============================================================ */
            <div className="space-y-4">
              
              {/* Quick Partner Target Chips */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  કોને મોકલવું છે? (Select Recipient Phone)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRecipientPhone('')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      recipientPhone === ''
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    💬 કોઈપણ ચેટમાં મોકલો (Chat Picker)
                  </button>

                  <button
                    type="button"
                    onClick={() => setRecipientPhone(jayeshPartner?.phone || '9825000000')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      recipientPhone.includes(jayeshPartner?.phone || '98250')
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    👤 જયેશભાઈ {jayeshPartner?.phone ? `(${jayeshPartner.phone})` : ''}
                  </button>

                  <button
                    type="button"
                    onClick={() => setRecipientPhone(karanPartner?.phone || '9898000000')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      recipientPhone.includes(karanPartner?.phone || '98980')
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    👤 કરણ {karanPartner?.phone ? `(${karanPartner.phone})` : ''}
                  </button>
                </div>
              </div>

              {/* Optional Custom Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  વધારાની નોંધ ઉમેરો (Optional Message / Payment Note)
                </label>
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="દા.ત. ગુગલ પે કરી દીધા છે / સાંજે બેસીને હિસાબ કરી લઈએ..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* WhatsApp Message Bubble Live Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>WhatsApp મેસેજ પ્રિવ્યૂ (Formatted Text)</span>
                  </span>
                  <span className="text-[10px] text-slate-400">તૈયાર ફોર્મેટ</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#efeae2] dark:bg-slate-950 border border-[#d1d7db] dark:border-slate-800 shadow-inner font-sans text-slate-900 dark:text-slate-100 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed select-text">
                  <div className="bg-white dark:bg-[#1f2c34] p-4 rounded-xl shadow-xs border border-black/5 max-w-xl">
                    {whatsappMessage}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 active:scale-98"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>WhatsApp પર હિસાબ મોકલો</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-sm transition flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 active:scale-98"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-600">કોપી થઈ ગયું!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      <span>મેસેજ કોપી કરો</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          ) : (
            /* ============================================================ */
            /* TAB 2: PRINTABLE DIGITAL VOUCHER RECEIPT                     */
            /* ============================================================ */
            <div className="space-y-4">
              
              {/* Voucher Action Bar */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  અધિકૃત ડિજિટલ વાઉચર (Printable Digital Voucher)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintVoucher}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 active:scale-95"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>પ્રિન્ટ / PDF ડાઉનલોડ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendWhatsApp}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 active:scale-95"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp શેર</span>
                  </button>
                </div>
              </div>

              {/* Graphical Printable Voucher Card */}
              <div 
                ref={voucherRef}
                className="bg-white text-slate-900 border-2 border-slate-900 rounded-2xl p-6 sm:p-8 shadow-md relative overflow-hidden font-sans print:border-none print:shadow-none print:p-0"
              >
                {/* Official Voucher Watermark */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] select-none">
                  <span className="text-8xl font-black uppercase transform -rotate-12">
                    MASTER MACHINERY
                  </span>
                </div>

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xl">
                      MM
                    </div>
                    <div>
                      <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                        {companyName}
                      </h1>
                      <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mt-0.5">
                        ૫૦/૫૦ ભાગીદારી હિસાબ અને પતાવટ વાઉચર
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        પાર્ટનર્સ: કરણ (Karan) & જયેશભાઈ (Jayeshbhai)
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right font-mono text-xs space-y-1">
                    <div className="inline-block px-2.5 py-1 rounded bg-slate-100 font-bold text-slate-800 border border-slate-300">
                      REF: MM-5050-{Date.now().toString().slice(-6)}
                    </div>
                    <p className="text-slate-600 font-medium">તારીખ: {formattedDate}</p>
                    <p className="text-[10px] text-slate-400">Generated: {new Date().toLocaleTimeString('gu-IN')}</p>
                  </div>
                </div>

                {/* KPI Breakdown Table */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">કુલ સંયુક્ત ખર્ચ</span>
                    <p className="text-base sm:text-lg font-black font-mono text-slate-900 mt-1">
                      {formatINR(stats.totalJoint)}
                    </p>
                    <span className="text-[10px] text-slate-400">{entries.length} એન્ટ્રીઓ</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">૫૦% સરભર ભાગ</span>
                    <p className="text-base sm:text-lg font-black font-mono text-indigo-700 mt-1">
                      {formatINR(stats.target50)}
                    </p>
                    <span className="text-[10px] text-slate-400">પ્રત્યેક પાર્ટનર ભાગ</span>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                    <span className="text-[10px] uppercase font-bold text-sky-700 block">કરણ દ્વારા ચૂકવેલ</span>
                    <p className="text-base sm:text-lg font-black font-mono text-sky-900 mt-1">
                      {formatINR(stats.runningKaran)}
                    </p>
                    <span className="text-[10px] text-sky-700 font-medium">{stats.karanCount} વ્યવહારો</span>
                  </div>

                  <div className="p-3 rounded-xl bg-teal-50 border border-teal-200">
                    <span className="text-[10px] uppercase font-bold text-teal-700 block">જયેશભાઈ દ્વારા ચૂકવેલ</span>
                    <p className="text-base sm:text-lg font-black font-mono text-teal-900 mt-1">
                      {formatINR(stats.runningJayesh)}
                    </p>
                    <span className="text-[10px] text-teal-700 font-medium">{stats.jayeshCount} વ્યવહારો</span>
                  </div>
                </div>

                {/* Outstanding Settlement Banner */}
                <div className="my-6 p-4 rounded-xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <span className="text-[11px] font-black uppercase text-amber-800 tracking-wider block">
                      સરભર પતાવટ સ્થિતિ (Final Balance Settlement)
                    </span>
                    <p className="text-lg sm:text-xl font-black text-amber-950">
                      {settlementStatus.isEqual ? (
                        <span className="text-emerald-800">બંનેનો હિસાબ સંપૂર્ણ સરભર છે (૫૦/૫૦).</span>
                      ) : (
                        <span>
                          {payerNameGujarati} <ArrowRight className="w-4 h-4 inline text-amber-700 mx-1" /> {receiverNameGujarati}: <strong className="font-mono text-2xl text-amber-900">{formatINR(settlementStatus.settlementDue)}</strong>
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-amber-800">
                      {settlementStatus.isEqual
                        ? 'કોઈપણ બાકી પતાવટ રહેતી નથી.'
                        : `સરભર કરવા માટે ${payerNameGujarati}એ ${receiverNameGujarati}ને ચૂકવવાપાત્ર.`}
                    </p>
                  </div>

                  {!settlementStatus.isEqual && (
                    <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-amber-200 shadow-xs shrink-0">
                      <img 
                        src={qrCodeUrl} 
                        alt="UPI Payment QR" 
                        className="w-16 h-16 rounded" 
                      />
                      <div className="text-[10px] font-mono text-slate-700 text-left">
                        <span className="font-bold text-slate-900 block uppercase">ઝડપી UPI સ્કેન</span>
                        <span>{upiId}</span>
                        <span className="text-emerald-700 font-bold block mt-0.5">{formatINR(settlementStatus.settlementDue)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Itemized Table of Entries */}
                <div className="my-4">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                    મુખ્ય ખર્ચ અને વ્યવહારો વિગત
                  </span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="py-2 px-3">તારીખ</th>
                          <th className="py-2 px-3">વિગત</th>
                          <th className="py-2 px-3">કોણે ચૂકવ્યા</th>
                          <th className="py-2 px-3 text-right">રકમ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {entries.slice(-6).map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-mono text-slate-600">{formatDate(item.date, 'gu')}</td>
                            <td className="py-2 px-3 font-medium text-slate-900">{item.description}</td>
                            <td className="py-2 px-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                item.payee === 'Karan' 
                                  ? 'bg-sky-100 text-sky-800' 
                                  : 'bg-teal-100 text-teal-800'
                              }`}>
                                {item.payee === 'Karan' ? 'કરણ' : 'જયેશભાઈ'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                              {formatINR(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Dual Signatures */}
                <div className="grid grid-cols-2 gap-8 pt-8 mt-6 border-t-2 border-slate-900 text-center">
                  <div>
                    <div className="h-10 border-b border-dashed border-slate-400 mb-1" />
                    <p className="text-xs font-bold text-slate-900">કરણ (Karan)</p>
                    <p className="text-[10px] text-slate-500 font-medium">સહભાગીદાર સહી</p>
                  </div>

                  <div>
                    <div className="h-10 border-b border-dashed border-slate-400 mb-1" />
                    <p className="text-xs font-bold text-slate-900">જયેશભાઈ (Jayeshbhai)</p>
                    <p className="text-[10px] text-slate-500 font-medium">સહભાગીદાર સહી</p>
                  </div>
                </div>

                {/* Footer Declaration */}
                <div className="mt-6 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-400">
                  આ વાઉચર માસ્ટર મશીનરી એન્ટરપ્રાઇઝ ERP સિસ્ટમ દ્વારા પ્રમાણિત 50/50 ભાગીદારી રેકોર્ડ છે. • mastermachinery.ai.studio
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>50/50 પારદર્શક ઓડિટ ટ્રેકિંગ</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition"
          >
            બંધ કરો (Close)
          </button>
        </div>

      </div>
    </div>
  );
};
