import React, { useRef, useState, useEffect } from 'react';
import { MaintenanceJobCard, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate, getActiveLanguage, toLocalizedDigits } from '../utils/formatters';
import { t } from '../utils/translations';
import { Printer, X, Wrench, Share2, ZoomIn, ZoomOut, Download, Camera, Sparkles } from 'lucide-react';
import { smartPrintDocument } from '../utils/printHelper';
import { exportElementToPdf } from '../utils/pdfExport';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';

interface Props {
  jobCard: MaintenanceJobCard | null;
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  lang?: Language;
  autoPrint?: boolean;
}

export const JobCardPrintModal: React.FC<Props> = ({
  jobCard,
  isOpen,
  onClose,
  settings,
  lang,
  autoPrint = false,
}) => {
  const effectiveLang = lang || getActiveLanguage();
  const printContentRef = useRef<HTMLDivElement>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isExporting, setIsExporting] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const [autoPrintEnabled, setAutoPrintEnabled] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('argo_auto_print_enabled');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });

  const handlePrint = async () => {
    if (!printContentRef.current || !jobCard) return;
    await smartPrintDocument(printContentRef.current, {
      title: `Maintenance Job Card ${jobCard.jobCardNumber}`,
      fileName: `JobCard_${jobCard.jobCardNumber}.pdf`,
    });
  };

  // Auto-print effect when modal opens
  useEffect(() => {
    if (isOpen && jobCard && (autoPrint || autoPrintEnabled)) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isOpen, jobCard]);

  if (!isOpen || !jobCard) return null;

  const handleSavePdf = async () => {
    if (!printContentRef.current) return;
    try {
      setIsExporting(true);
      const filename = `JobCard_${jobCard.jobCardNumber}.pdf`;
      await exportElementToPdf(printContentRef.current, filename);
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!printContentRef.current) return;
    try {
      setSharePayload({
        title: `Job Card - ${jobCard.jobCardNumber}`,
        subtitle: `Maintenance Job Card for ${jobCard.jobCardNumber}`,
        category: 'RECEIPT',
        referenceNo: jobCard.jobCardNumber,
        amount: jobCard.totalCost,
        partyName: jobCard.vendorName || jobCard.garageName || jobCard.technicianName,
        partyPhone: jobCard.vendorMobileNumber,
        date: formatDate(jobCard.date),
        formattedText: `Job Card #${jobCard.jobCardNumber}\nTotal Cost: ${formatCurrency(jobCard.totalCost)}`,
        onPrint: handlePrint
      });
      setIsShareModalOpen(true);
    } catch (error) {
      console.error('Failed to prepare share', error);
    }
  };

  return (
    <>
      <div className="printable-modal-root fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 backdrop-blur-sm p-1 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
        <div className="bg-white/5 border border-white/10 rounded-2xl w-full max-w-[220mm] overflow-hidden shadow-2xl flex flex-col print:border-none print:shadow-none print:bg-white print:overflow-visible print:block my-2 sm:my-auto">
          {/* Top Actions Bar - Hidden during print */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 bg-slate-900 border-b border-slate-800 print:hidden text-white gap-3 shrink-0">
            <div className="flex items-center justify-between w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <Wrench className="w-5 h-5 text-blue-400 shrink-0" />
                <h2 className="text-white font-bold text-sm sm:text-base truncate">
                  {effectiveLang === 'gu' ? 'રિપેર રસીદ / જોબ કાર્ડ' : t(effectiveLang, 'Repair & Maintenance Receipt')}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="sm:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition ml-2 shrink-0"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
                
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {/* Auto-Print Toggle */}
              <button
                onClick={() => {
                  const nextVal = !autoPrintEnabled;
                  setAutoPrintEnabled(nextVal);
                  try { localStorage.setItem('argo_auto_print_enabled', String(nextVal)); } catch {}
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                  autoPrintEnabled
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
                title="Auto show print dialog when receipt opens"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{effectiveLang === 'gu' ? `ઓટો પ્રિન્ટ: ${autoPrintEnabled ? 'ચાલુ' : 'બંધ'}` : `Auto-Print: ${autoPrintEnabled ? 'ON' : 'OFF'}`}</span>
              </button>

              <div className="hidden sm:flex items-center gap-1 bg-slate-800 rounded-lg p-1 mr-1">
                <button onClick={() => setZoomLevel(Math.max(50, zoomLevel - 10))} className="p-1.5 text-slate-400 hover:text-white rounded-md">
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-300 font-mono w-10 text-center">{toLocalizedDigits(zoomLevel, effectiveLang)}%</span>
                <button onClick={() => setZoomLevel(Math.min(150, zoomLevel + 10))} className="p-1.5 text-slate-400 hover:text-white rounded-md">
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold rounded-xl transition shadow-md active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>{effectiveLang === 'gu' ? 'પ્રિન્ટ / PDF' : 'Print Receipt'}</span>
              </button>
              <button
                onClick={handleSavePdf}
                disabled={isExporting}
                className="flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl transition active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{isExporting ? (effectiveLang === 'gu' ? 'જનરેટ...' : 'Generating...') : (effectiveLang === 'gu' ? 'PDF સેવ કરો' : 'Save PDF')}</span>
              </button>
              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold rounded-xl transition active:scale-95"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-slate-700 mx-1 hidden sm:block"></div>
              <button
                onClick={onClose}
                className="hidden sm:block p-1.5 sm:p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
          </div>

          <div className="bg-slate-800 p-2 sm:p-6 overflow-y-auto print:p-0 print:overflow-visible custom-scrollbar">
            <div 
              style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
              className="transition-transform duration-200 ease-out print:!transform-none"
            >
              {/* Actual Printable A4 Page */}
              <div
                ref={printContentRef}
                id="jobcard-sheet"
                data-print-sheet="true"
                className="a4-paper-sheet bg-white text-slate-950 rounded-sm shadow-2xl max-w-[210mm] w-full print:shadow-none print:max-w-none relative font-sans min-h-[297mm] flex flex-col border border-slate-300 print:border-none shrink-0 p-4 sm:p-7 md:p-8 box-border mx-auto"
              >
                <div className="flex-1 flex flex-col bg-white">
                  {/* Header: Responsive layout so left & right don't overlap on mobile */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-slate-900 pb-4 mb-6 bg-white w-full min-w-0">
                    <div className="flex items-start gap-3 sm:gap-4 bg-white min-w-0">
                      <PrintableCompanyLogo
                        logoUrl={settings?.logoUrl}
                        alt={settings?.companyName}
                        className="w-14 h-14 sm:w-18 sm:h-18 rounded-lg border border-slate-300 p-1 bg-white shrink-0"
                      />
                      <div className="bg-white min-w-0">
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase leading-snug">
                          {settings?.companyName || 'ADRINO CONSTRUCTIONS'}
                        </h1>
                        <p className="text-xs sm:text-sm font-medium text-slate-600 whitespace-pre-wrap max-w-sm mt-0.5 leading-snug">
                          {settings?.address}
                        </p>
                        <p className="text-xs font-medium text-slate-600 mt-1">
                          GSTIN: <span className="font-mono font-bold text-slate-900">{toLocalizedDigits(settings?.gstin, effectiveLang)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto text-left sm:text-right shrink-0 bg-white min-w-0">
                      <h2 className="text-lg sm:text-xl font-black text-blue-900 tracking-wide uppercase break-words">
                        {effectiveLang === 'gu' ? 'રિપેર રસીદ / જોબ કાર્ડ' : 'REPAIR RECEIPT / JOB CARD'}
                      </h2>
                      <div className="mt-2 bg-slate-50 border border-slate-300 p-2.5 rounded-xl w-full sm:w-auto inline-block text-left shadow-2xs">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          {effectiveLang === 'gu' ? 'જોબ કાર્ડ નંબર' : 'Job Card Number'}
                        </p>
                        <p className="font-mono text-base sm:text-lg font-black text-slate-950">
                          {toLocalizedDigits(jobCard.jobCardNumber, effectiveLang)}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-700 mt-2">
                        {effectiveLang === 'gu' ? 'તારીખ: ' : 'Date: '}<span className="text-slate-950 font-mono">{formatDate(jobCard.date, effectiveLang)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Machine & Vendor Details Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6">
                    <div className="border border-slate-300 rounded-xl p-3.5 sm:p-4 bg-slate-50/50">
                      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest border-b border-slate-200 pb-2 mb-2.5 flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-blue-600" />
                        <span>{effectiveLang === 'gu' ? 'મશીન વિગતો' : 'Machine Details'}</span>
                      </h3>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'મશીન આઈડી:' : 'Machine ID:'}</span>
                          <span className="font-mono font-bold text-slate-900">{toLocalizedDigits(jobCard.machineId, effectiveLang)}</span>
                        </p>
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'સમસ્યા/ખામી:' : 'Issue:'}</span>
                          <span className="font-semibold text-slate-900 break-words">{jobCard.reportedIssue}</span>
                        </p>
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'વર્તમાન HMR:' : 'Current HMR:'}</span>
                          <span className="font-mono font-bold text-slate-900">{toLocalizedDigits(jobCard.currentHMR, effectiveLang)} {effectiveLang === 'gu' ? 'કલાક' : 'Hrs'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="border border-slate-300 rounded-xl p-3.5 sm:p-4 bg-slate-50/50">
                      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest border-b border-slate-200 pb-2 mb-2.5">
                        {effectiveLang === 'gu' ? 'વેન્ડર / ગેરેજ વિગતો' : 'Vendor Details'}
                      </h3>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'વેન્ડર નામ:' : 'Vendor Name:'}</span>
                          <span className="font-semibold text-slate-900">{jobCard.vendorName || jobCard.garageName || 'N/A'}</span>
                        </p>
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'મોબાઇલ:' : 'Mobile:'}</span>
                          <span className="font-mono font-bold text-slate-900">{toLocalizedDigits(jobCard.vendorMobileNumber || jobCard.technicianName || 'N/A', effectiveLang)}</span>
                        </p>
                        <p className="flex justify-between sm:justify-start gap-2">
                          <span className="font-semibold text-slate-600 min-w-[90px]">{effectiveLang === 'gu' ? 'સર્વિસ પ્રકાર:' : 'Service Type:'}</span>
                          <span className="font-semibold text-slate-900">{t(effectiveLang, jobCard.serviceType)}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Parts List */}
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-widest border-b-2 border-slate-900 pb-2 mb-3">
                    {effectiveLang === 'gu' ? 'બદલેલા સ્પેરપાર્ટ્સ અને પાર્ટ્સ' : 'Replaced Parts & Spares'}
                  </h3>
                  <div className="mb-6 overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm mb-4 border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-y-2 border-slate-300">
                          <th className="py-2.5 px-3 text-left font-bold text-slate-700">#</th>
                          <th className="py-2.5 px-3 text-left font-bold text-slate-700">{effectiveLang === 'gu' ? 'પાર્ટ્સનું વર્ણન' : 'Part Description'}</th>
                          <th className="py-2.5 px-3 text-left font-bold text-slate-700">{effectiveLang === 'gu' ? 'ફિટ કરેલ જગ્યા' : 'Attached Location'}</th>
                          <th className="py-2.5 px-3 text-center font-bold text-slate-700">{effectiveLang === 'gu' ? 'જથ્થો' : 'Qty'}</th>
                          <th className="py-2.5 px-3 text-right font-bold text-slate-700">{effectiveLang === 'gu' ? 'એકમ કિંમત' : 'Unit Cost'}</th>
                          <th className="py-2.5 px-3 text-right font-bold text-slate-900">{effectiveLang === 'gu' ? 'કુલ' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="border-b-2 border-slate-300">
                        {jobCard.partsUsed.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-slate-500 font-medium italic">
                              {effectiveLang === 'gu' ? 'કોઈ પાર્ટ્સ ઉમેરેલ નથી' : 'No parts added'}
                            </td>
                          </tr>
                        ) : (
                          jobCard.partsUsed.map((part, index) => (
                            <tr key={index} className="border-b border-slate-200 hover:bg-slate-50/60">
                              <td className="py-2 px-3 font-mono text-slate-500">{toLocalizedDigits(index + 1, effectiveLang)}</td>
                              <td className="py-2 px-3 font-semibold text-slate-900">{part.partName}</td>
                              <td className="py-2 px-3 text-slate-600">{part.attachedLocation || '-'}</td>
                              <td className="py-2 px-3 text-center font-mono font-medium">{toLocalizedDigits(part.quantity, effectiveLang)}</td>
                              <td className="py-2 px-3 text-right font-mono text-slate-600">{formatCurrency(part.unitPrice || 0, '₹', effectiveLang)}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">{formatCurrency(part.total, '₹', effectiveLang)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary & Cost */}
                  <div className="flex justify-end mb-8">
                    <div className="w-full sm:w-72 bg-slate-50 border border-slate-300 p-3.5 rounded-xl space-y-1.5">
                      <div className="flex justify-between py-1 text-xs sm:text-sm font-semibold text-slate-600">
                        <span>{effectiveLang === 'gu' ? 'કુલ સ્પેરપાર્ટ્સ ખર્ચ:' : 'Total Parts Cost:'}</span>
                        <span className="font-mono font-bold text-slate-900">{formatCurrency(jobCard.partsUsed.reduce((sum, p) => sum + p.total, 0), '₹', effectiveLang)}</span>
                      </div>
                      <div className="flex justify-between py-1 text-xs sm:text-sm font-semibold text-slate-600 border-b border-slate-300">
                        <span>{effectiveLang === 'gu' ? 'મજૂરી / સર્વિસ ચાર્જ:' : 'Vendor (Labor) Cost:'}</span>
                        <span className="font-mono font-bold text-slate-900">{formatCurrency(jobCard.laborCost, '₹', effectiveLang)}</span>
                      </div>
                      <div className="flex justify-between pt-2 text-sm sm:text-base font-black text-slate-950">
                        <span>{effectiveLang === 'gu' ? 'કુલ રકમ:' : 'Grand Total:'}</span>
                        <span className="font-mono text-blue-900">{formatCurrency(jobCard.totalCost || (jobCard.laborCost + jobCard.partsUsed.reduce((sum, p) => sum + p.total, 0)), '₹', effectiveLang)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Photos Section */}
                  {(jobCard.partsUsed.some(p => p.partPhotoUrl) || jobCard.voucherUrl) && (
                    <div className="mt-auto pt-4 border-t border-slate-200">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-widest border-b-2 border-slate-900 pb-2 mb-3 flex items-center gap-2">
                        <Camera className="w-4 h-4" /> {effectiveLang === 'gu' ? 'સ્પેરપાર્ટ અને રસીદના ફોટા' : 'Part & Receipt Photos'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {jobCard.partsUsed.filter(p => p.partPhotoUrl).map((part, index) => (
                          <div key={index} className="border border-slate-200 rounded-xl p-2 bg-slate-50">
                            <p className="text-xs font-bold text-slate-700 mb-2 truncate">{part.partName} - {part.attachedLocation}</p>
                            <img src={part.partPhotoUrl} alt="Part" className="w-full h-32 object-contain bg-white border border-slate-200 rounded-lg" />
                          </div>
                        ))}
                        {jobCard.voucherUrl && (
                          <div className="border border-slate-200 rounded-xl p-2 bg-slate-50">
                            <p className="text-xs font-bold text-slate-700 mb-2 truncate">{effectiveLang === 'gu' ? 'જોબ કાર્ડ / વેન્ડર બિલ એટેચમેન્ટ' : 'Job Card / Vendor Bill Attachment'}</p>
                            <img src={jobCard.voucherUrl} alt="Voucher" className="w-full h-32 object-contain bg-white border border-slate-200 rounded-lg" />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Signatures */}
                  <div className="mt-12 pt-8 flex justify-between gap-4">
                    <div className="text-center">
                      <div className="w-32 sm:w-40 border-b-2 border-slate-400 mb-2"></div>
                      <p className="text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider">{effectiveLang === 'gu' ? 'વેન્ડર / ટેકનિશિયન' : 'Vendor / Technician'}</p>
                    </div>
                    <div className="text-center">
                      <div className="w-32 sm:w-40 border-b-2 border-slate-400 mb-2"></div>
                      <p className="text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider">{effectiveLang === 'gu' ? 'અધિકૃત સુપરવાઇઝર' : 'Authorized Supervisor'}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200 text-center">
                  <p className="text-[11px] text-slate-500 font-medium">
                    {effectiveLang === 'gu' ? `કમ્પ્યુટર દ્વારા જનરેટ થયેલ રસીદ. ${settings?.companyName || 'ADRINO CONSTRUCTIONS'} દ્વારા આપેલ.` : `Computer generated receipt. Issued by ${settings?.companyName || 'ADRINO CONSTRUCTIONS'}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {sharePayload && (
        <UniversalShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          payload={sharePayload}
        />
      )}
    </>
  );
};

