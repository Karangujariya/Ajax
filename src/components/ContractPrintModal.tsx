import React, { useRef, useState, useEffect } from 'react';
import { RentalContract, CompanySettings, MachineAsset, Language } from '../types/erp';
import {
  formatDate,
  getActiveLanguage,
  toLocalizedDigits,
  toGujaratiDigits,
  GUJARATI_MONTHS_FULL,
  HINDI_MONTHS_FULL,
  amountToWordsGujaratiPlain,
  numberToWordsIndian
} from '../utils/formatters';
import {
  Printer,
  Share2,
  X,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  Download,
  Loader2,
  FileText,
  ShieldCheck,
  Stamp,
  Sliders,
  QrCode,
  Layers,
  Sparkles,
  Calendar,
  Building,
  UserCheck,
  MapPin,
  Truck,
  Fuel,
  CreditCard
} from 'lucide-react';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { exportElementToPdf } from '../utils/pdfExport';
import { smartPrintDocument } from '../utils/printHelper';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';

export type AgreementPreset =
  | 'GENERAL_MACHINERY'
  | 'CONCRETE_MIXER'
  | 'EARTHMOVING_EXCAVATOR'
  | 'COMMERCIAL_VEHICLE';

interface Props {
  contract: RentalContract | null;
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  machines: MachineAsset[];
  lang?: Language;
}

export const ContractPrintModal: React.FC<Props> = ({
  contract,
  isOpen,
  onClose,
  settings,
  machines,
  lang,
}) => {
  const initialLang = lang || getActiveLanguage() || 'gu';
  const [selectedLang, setSelectedLang] = useState<Language>(initialLang);
  const effectiveLang = selectedLang;

  // Universal Layout Options
  const [agreementFormat, setAgreementFormat] = useState<'comprehensive' | 'summary'>('comprehensive');
  const [stampPaperMargin, setStampPaperMargin] = useState<number>(0); // 0 = standard header, 85 = 85mm, 100 = 100mm, 120 = 120mm
  const [showOfficialSeal, setShowOfficialSeal] = useState<boolean>(true);
  const [showWitnesses, setShowWitnesses] = useState<boolean>(true);
  const [showControlsDrawer, setShowControlsDrawer] = useState<boolean>(false);

  // Sharing & Export States
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement | null>(null);

  // Sync incoming language
  useEffect(() => {
    if (lang) {
      setSelectedLang(lang);
    }
  }, [lang]);

  // Auto-fit scale on smaller mobile screens
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 640) {
        setZoomScale(0.72);
      } else {
        setZoomScale(1);
      }
    }
  }, [isOpen]);

  if (!isOpen || !contract) return null;

  const machine = machines.find((m) => m.id === contract.machineId);
  const advance = contract.advanceReceived || contract.advanceDeposit || contract.totalPaidAmount || 0;
  const agreed = contract.agreedRate || contract.totalBilledAmount || 0;
  const outstanding = contract.outstandingBalance ?? Math.max(0, agreed - advance);

  // Determine Agreement Category Preset dynamically based on machine type or fallback
  const detectedCategory = (): AgreementPreset => {
    const text = `${machine?.type || ''} ${machine?.name || ''}`.toLowerCase();
    if (text.includes('mixer') || text.includes('argo') || text.includes('batching') || text.includes('concrete')) {
      return 'CONCRETE_MIXER';
    }
    if (text.includes('jcb') || text.includes('excavator') || text.includes('loader') || text.includes('poclain') || text.includes('breaker')) {
      return 'EARTHMOVING_EXCAVATOR';
    }
    if (text.includes('dumper') || text.includes('tipper') || text.includes('truck') || text.includes('bowser') || text.includes('trailer')) {
      return 'COMMERCIAL_VEHICLE';
    }
    return 'GENERAL_MACHINERY';
  };

  const activeCategory = detectedCategory();

  // -------------------------------------------------------------
  // HELPER FORMATTERS FOR UNIVERSAL CONTRACT RENDERING
  // -------------------------------------------------------------

  function formatContractDate(dateStr?: string, l: Language = 'gu'): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = d.getDate().toString().padStart(2, '0');
    const monthIdx = d.getMonth();
    const year = d.getFullYear();
    if (l === 'gu') {
      return `${toGujaratiDigits(day)} ${GUJARATI_MONTHS_FULL[monthIdx]}, ${toGujaratiDigits(year)}`;
    }
    if (l === 'hi') {
      return `${toLocalizedDigits(day, 'hi')} ${HINDI_MONTHS_FULL[monthIdx]}, ${toLocalizedDigits(year, 'hi')}`;
    }
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function formatContractDateWithoutComma(dateStr?: string, l: Language = 'gu'): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = d.getDate().toString().padStart(2, '0');
    const monthIdx = d.getMonth();
    const year = d.getFullYear();
    if (l === 'gu') {
      return `${toGujaratiDigits(day)} ${GUJARATI_MONTHS_FULL[monthIdx]} ${toGujaratiDigits(year)}`;
    }
    if (l === 'hi') {
      return `${toLocalizedDigits(day, 'hi')} ${HINDI_MONTHS_FULL[monthIdx]} ${toLocalizedDigits(year, 'hi')}`;
    }
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function getContractDurationText(startDateStr?: string, endDateStr?: string, l: Language = 'gu'): string {
    if (!startDateStr || !endDateStr) return l === 'gu' ? '૧ માસ' : l === 'hi' ? '1 माह' : '1 Month';
    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return l === 'gu' ? '૧ માસ' : '1 Month';

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 27 && diffDays <= 32) {
      return l === 'gu' ? '૧ માસ (માસિક ફિક્સ)' : l === 'hi' ? '1 माह (मासिक फिक्स)' : '1 Month (Monthly Fixed)';
    }
    const months = Math.round(diffDays / 30);
    if (months > 1) {
      return l === 'gu' ? `${toGujaratiDigits(months)} માસ` : l === 'hi' ? `${toLocalizedDigits(months, 'hi')} माह` : `${months} Months`;
    }
    return l === 'gu' ? `${toGujaratiDigits(diffDays)} દિવસ` : l === 'hi' ? `${toLocalizedDigits(diffDays, 'hi')} दिन` : `${diffDays} Days`;
  }

  function formatCurrencyWithSlash(amount: number, l: Language = 'gu'): string {
    const formatted = Math.round(amount).toLocaleString('en-IN');
    const localized = toLocalizedDigits(formatted, l);
    return `₹${localized}/-`;
  }

  function getAgreedWords(amount: number, l: Language = 'gu'): string {
    if (l === 'gu') {
      return `અંકે રૂપિયા ${amountToWordsGujaratiPlain(amount)}`;
    }
    if (l === 'hi') {
      return `रुपये ${numberToWordsIndian(amount, 'hi')} मात्र`;
    }
    return `Rupees ${numberToWordsIndian(amount, 'en')} Only`;
  }

  function getAdvanceWords(amount: number, l: Language = 'gu'): string {
    if (l === 'gu') {
      return amountToWordsGujaratiPlain(amount);
    }
    if (l === 'hi') {
      return numberToWordsIndian(amount, 'hi');
    }
    return numberToWordsIndian(amount, 'en');
  }

  function getOutstandingWords(amount: number, l: Language = 'gu'): string {
    if (l === 'gu') {
      return amountToWordsGujaratiPlain(amount);
    }
    if (l === 'hi') {
      return numberToWordsIndian(amount, 'hi');
    }
    return numberToWordsIndian(amount, 'en');
  }

  function getBillingModelLabel(billingType: string, l: Language = 'gu'): string {
    switch (billingType) {
      case 'HOURLY_HMR':
      case 'Hourly Rate':
        return l === 'gu' ? 'પ્રતિ કલાક HMR બેઝ (Hourly Rate)' : l === 'hi' ? 'प्रति घंटा HMR दर' : 'Per Hour HMR Base';
      case 'CUBIC_METER_POURED':
      case 'Cubic Meter (m³)':
        return l === 'gu' ? 'પ્રતિ ઘનમીટર / બેચ આઉટપુટ (m³)' : l === 'hi' ? 'प्रति घनमीटर (m³)' : 'Per Cubic Meter (m³)';
      case 'Per Day Shift':
        return l === 'gu' ? 'દૈનિક શિફ્ટ બેઝ (Daily Shift)' : l === 'hi' ? 'दैनिक शिफ्ट दर' : 'Per Day Shift Base';
      case 'MONTHLY_FIXED':
      case 'Monthly Rental':
      default:
        return l === 'gu' ? 'માસિક ફિક્સ બેઝ (Monthly Rental)' : l === 'hi' ? 'मासिक निश्चित किराया' : 'Monthly Fixed Rental';
    }
  }

  function getFuelArrangementText(fuel?: string, l: Language = 'gu'): string {
    const isDry = !fuel || fuel === 'CLIENT_PROVIDED' || fuel.toLowerCase().includes('dry') || fuel.toLowerCase().includes('client');
    if (isDry) {
      if (l === 'gu') {
        return 'ડ્રાય હાયર (Dry Hire) — જરૂરી તમામ શુદ્ધ કોમર્શિયલ ડીઝલ ગ્રાહકે પોતાના ખર્ચે પૂરું પાડવાનું રહેશે.';
      }
      if (l === 'hi') {
        return 'ड्राई हायर (Dry Hire) — आवश्यक समस्त शुद्ध डीजल ग्राहक को अपने स्वयं के खर्च पर उपलब्ध कराना होगा।';
      }
      return 'Dry Hire — All required clean commercial diesel fuel to be arranged by Lessee at their own cost.';
    }
    if (l === 'gu') {
      return 'વેટ હાયર (Wet Hire) — જરૂરી ડીઝલ માલિક દ્વારા નક્કી કરેલ શરતો અને લિમિટ અનુસાર પૂરું પાડવામાં આવશે.';
    }
    if (l === 'hi') {
      return 'वेट हायर (Wet Hire) — आवश्यक डीजल मालिक द्वारा निर्धारित शर्तों एवं सीमा अनुसार प्रदान किया जाएगा।';
    }
    return 'Wet Hire — Diesel included as per agreed operational terms and consumption limits by Lessor.';
  }

  function getCategoryHeaderTitle(category: AgreementPreset, l: Language = 'gu'): string {
    if (l === 'gu') {
      switch (category) {
        case 'CONCRETE_MIXER':
          return 'કોંક્રિટ મિક્સર અને પ્લાન્ટ મશીનરી ભાડા કરારનામું';
        case 'EARTHMOVING_EXCAVATOR':
          return 'અર્થ મુવિંગ અને એક્સ્કેવેટર / જેસીબી હાયર કરારનામું';
        case 'COMMERCIAL_VEHICLE':
          return 'કોમર્શિયલ ટ્રાન્સપોર્ટ અને ફ્લીટ વાહન ભાડા કરારનામું';
        default:
          return 'યુનિવર્સલ મશીનરી ભાડા કરારનામું (UNIVERSAL MACHINERY HIRE AGREEMENT)';
      }
    }
    if (l === 'hi') {
      switch (category) {
        case 'CONCRETE_MIXER':
          return 'कंक्रीट मिक्सर एवं प्लांट मशीनरी किराया अनुबंध';
        case 'EARTHMOVING_EXCAVATOR':
          return 'अर्थ मूविंग एवं जेसीबी / पोकलेन किराया अनुबंध';
        case 'COMMERCIAL_VEHICLE':
          return 'कमर्शियल वाहन एवं भारी परिवहन किराया अनुबंध';
        default:
          return 'सार्वभौमिक मशीनरी किराया अनुबंध (UNIVERSAL MACHINERY HIRE AGREEMENT)';
      }
    }
    switch (category) {
      case 'CONCRETE_MIXER':
        return 'CONCRETE MIXER & PLANT FLEET HIRE SERVICE AGREEMENT';
      case 'EARTHMOVING_EXCAVATOR':
        return 'EARTHMOVING & EXCAVATOR MACHINERY HIRE AGREEMENT';
      case 'COMMERCIAL_VEHICLE':
        return 'COMMERCIAL FLEET & TRANSPORT LOGISTICS LEASE AGREEMENT';
      default:
        return 'UNIVERSAL HEAVY MACHINERY HIRE & RENTAL SERVICE AGREEMENT';
    }
  }

  const handlePrint = async () => {
    if (!printRef.current || !contract) return;
    await smartPrintDocument(printRef.current, {
      title: `Rental Agreement ${contract.contractNumber} - ${contract.clientCompany || contract.clientName}`,
      fileName: `RentalContract_${contract.contractNumber}.pdf`,
    });
  };

  const handleSavePdf = async () => {
    if (!printRef.current || !contract) return;
    setIsExportingPdf(true);
    try {
      await exportElementToPdf(printRef.current, {
        fileName: `RentalContract_${contract.contractNumber}.pdf`,
        documentTitle: `Rental Agreement ${contract.contractNumber} - ${contract.clientCompany || contract.clientName}`,
        orientation: 'portrait',
        format: 'a4',
        scale: 3.125,
      });
    } catch (err) {
      console.error('Contract PDF export error:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenShare = () => {
    const text = `*${settings.companyName || 'ADRINO'} - ${getCategoryHeaderTitle(activeCategory, 'en')}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
📑 *Contract No:* ${contract.contractNumber}
👤 *Lessee (Hirer):* ${contract.clientCompany || contract.clientName}
🏗️ *Equipment Asset:* ${machine ? `${machine.name} (${machine.code})` : 'Universal Heavy Equipment'}
📍 *Site Location:* ${contract.siteLocation || contract.siteAddress || 'Project Deployment Site'}
📅 *Period:* ${formatContractDate(contract.startDate, 'en')} to ${formatContractDate(contract.endDate, 'en')} (${getContractDurationText(contract.startDate, contract.endDate, 'en')})
━━━━━━━━━━━━━━━━━━━━━━━━━━
💰 *Hire Rate:* ${formatCurrencyWithSlash(agreed, 'en')} [${getBillingModelLabel(contract.billingType, 'en')}]
💵 *Security Advance Deposit:* ${formatCurrencyWithSlash(advance, 'en')}
📊 *Estimated Monthly Balance:* ${formatCurrencyWithSlash(outstanding, 'en')}
⛽ *Fuel Scope:* ${(contract.fuelArrangement || 'Dry Hire')}
━━━━━━━━━━━━━━━━━━━━━━━━━━
🏦 *Bank Remittance Coordinates:*
Bank: ${settings.bankName || 'HDFC Bank Ltd.'} | A/C: ${settings.bankAccountNo || '502000XXXX'} | IFSC: ${settings.bankIfsc || 'HDFC0001234'} | UPI: ${settings.upiId || 'adrino@upi'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino Heavy Machinery Fleet Logistics ERP System_`;

    setSharePayload({
      title: `Rental Agreement #${contract.contractNumber}`,
      subtitle: `${contract.clientCompany || contract.clientName} • ${formatCurrencyWithSlash(agreed, 'en')}`,
      category: 'CONTRACT',
      referenceNo: contract.contractNumber,
      amount: agreed,
      partyName: contract.clientCompany || contract.clientName,
      partyPhone: contract.clientPhone || '919879500112',
      date: formatDate(contract.startDate),
      formattedText: text,
      onPrint: handlePrint,
    });
    setIsShareModalOpen(true);
  };

  const handleQuickCopy = () => {
    const text = `Rental Agreement #${contract.contractNumber} | Client: ${contract.clientCompany || contract.clientName} | Asset: ${machine ? `${machine.code} - ${machine.name}` : 'Heavy Equipment'} | Rate: ${formatCurrencyWithSlash(agreed, effectiveLang)} | Site: ${contract.siteLocation || 'Site'}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Legal Clauses customized per language
  const renderLegalClauses = () => {
    if (effectiveLang === 'gu') {
      return (
        <div className="space-y-1.5 text-[9.5px] leading-relaxed text-slate-800">
          <p>
            <strong className="text-slate-950 font-bold">૧. ટ્રાન્સપોર્ટેશન, ટોલ અને સાઇટ શિફ્ટિંગ:</strong> મશીનને માલિકના યાર્ડમાંથી પ્રોજેક્ટ સાઇટ પર પહોંચાડવાનો તેમજ કરાર પૂર્ણ થયે પરત લાવવાનો સંપૂર્ણ લોડિંગ-અનલોડિંગ, ટ્રેલર ભાડું અને ટોલ ટેક્સ ગ્રાહકે ભોગવવાનો રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૨. શિફ્ટ કામના કલાકો અને દૈનિક લોગબુક:</strong> દૈનિક શિફ્ટ ૧૦ (દસ) કલાકની રહેશે. સાઇટ ઇજનેર અથવા સુપરવાઇઝરે દરરોજ કામગીરીના અંતે મશીનની લોગબુકમાં કલાક/બેચ નોંધીને અધિકૃત સહી-સિક્કો કરવાનો રહેશે, જે આખરી બિલિંગનો આધાર બનશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૩. દૈનિક નિભાવ અને મેન્ટેનન્સ બ્રેક:</strong> મશીનનું નિયમિત લુબ્રિકેશન, એન્જિન ઓઇલ, ફિલ્ટર્સ અને ગ્રીસિંગ માલિક દ્વારા કરવામાં આવશે. આ નિયમિત જાળવણી માટે ગ્રાહકે અઠવાડિયે ૨ (બે) કલાકનો સર્વિસ બ્રેક ફાળવવાનો રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૪. ડીઝલ શુદ્ધતા અને સલામતી ગેરંટી:</strong> ગ્રાહક દ્વારા મશીનમાં પૂરવામાં આવતું ડીઝલ સંપૂર્ણ શુદ્ધ, કચરા-પાણી વગરનું હોવું આવશ્યક છે. જો દૂષિત કે ભેળસેળવાળા ડીઝલને લીધે ફ્યુઅલ પંપ, નોઝલ કે એન્જિનને નુકસાન થશે તો તેનો સંપૂર્ણ ખર્ચ ગ્રાહકના જોખમે રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૫. સ્ટાફ રહેઠાણ અને પ્રાથમિક સુવિધાઓ:</strong> સાઇટ પર મશીન ઓપરેટર અને હેલ્પર માટે સુરક્ષિત રહેઠાણ, સ્વચ્છ પીવાનું પાણી અને યોગ્ય પ્રાથમિક સુવિધાઓ ગ્રાહકે વિનામૂલ્યે પૂરી પાડવાની રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૬. બ્રેકડાઉન અને સાઇટ ડેમરેજ નિયમ:</strong> જો ગ્રાહકની સાઇટ પર સામગ્રી અછત, પરમિટ, વીજળી, પાણી કે લેબરના અભાવે કામ બંધ રહે, તો પણ નક્કી કરેલ લઘુત્તમ ગેરંટી ભાડું ચૂકવવાપાત્ર રહેશે. મશીનમાં અણધાર્યું ટેકનિકલ બ્રેકડાઉન થાય તો તે સમય ભાડામાંથી બાદ મળશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૭. સાઇટ સલામતી, પર્યાવરણ અને વીમો:</strong> સાઇટ પર સેફ્ટીના તમામ સરકારી નિયમોનું પાલન ગ્રાહકે કરાવવાનું રહેશે. ગ્રાહકની બેદરકારીથી મશીનને થતા કોઈપણ આકસ્મિક નુકસાનની ભરપાઈ ગ્રાહકે કરવાની રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૮. બિલિંગ પેમેન્ટ શરતો અને મોડું વ્યાજ:</strong> બિલ મળ્યા તારીખથી ક્રેડિટ મુદત ({toLocalizedDigits(contract.paymentTermsDays || 30, 'gu')} દિવસ) વીતી ગયા બાદ બાકી નીકળતી રકમ પર વાર્ષિક ૧૮% લેખે વિલંબિત વ્યાજ આકારી શકાશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૯. કરાર સમાપ્તિ નોટિસ અને મશીન કબજો:</strong> કરાર સમય પહેલા સમાપ્ત કરવા માટે ૧૫ દિવસ અગાઉ લેખિત નોટિસ આપવી અનિવાર્ય રહેશે. સમયસર પેમેન્ટ ન થાય તો મશીનનું કામ અટકાવવાનો અને પરત બોલાવવાનો માલિકને પૂર્ણ અધિકાર રહેશે.
          </p>
          <p>
            <strong className="text-slate-950 font-bold">૧૦. કાનૂની ક્ષેત્રાધિકાર અને લવાદ:</strong> આ કરારના અર્થઘટન અંગે કોઈ વિવાદ ઉપસ્થિત થાય તો બંને પક્ષો પરસ્પર સમાધાનથી ઉકેલ લાવશે, અન્યથા ગુજરાત રાજ્યની સક્ષમ અદાલતનું કાર્યક્ષેત્ર આખરી ગણાશે.
          </p>
        </div>
      );
    }

    if (effectiveLang === 'hi') {
      return (
        <div className="space-y-1.5 text-[9.5px] leading-relaxed text-slate-800">
          <p>
            <strong className="text-slate-950 font-bold">१. परिवहन, टोल एवं साइट शिफ्टिंग:</strong> मशीन को मालिक के यार्ड से कार्यस्थल तक पहुंचाने तथा कार्य समाप्ति पर वापस लाने का परिवहन व्यय, लोडिंग-अनलोडिंग तथा टोल टैक्स ग्राहक द्वारा वहन किया जाएगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">२. शिफ्ट कार्य घंटे एवं दैनिक लॉगबुक:</strong> दैनिक कार्य शिफ्ट १० (दस) घंटे की रहेगी। साइट इंजीनियर या सुपरवाइजर द्वारा प्रतिदिन कार्य समाप्ति पर लॉगबुक में शिफ्ट घंटे दर्ज कर हस्ताक्षर व मुहर लगानी होगी।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">३. दैनिक रखरखाव एवं सर्विसिंग:</strong> मशीन का नियमित स्नेहन, इंजन ऑयल जांच, ग्रीसिंग एवं रूटीन सर्विस मालिक द्वारा की जाएगी। ग्राहक को प्रति सप्ताह २ (दो) घंटे का सर्विस ब्रेक उपलब्ध कराना होगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">४. डीजल गुणवत्ता एवं सुरक्षा:</strong> ग्राहक द्वारा उपलब्ध कराया जाने वाला डीजल पूर्णतः शुद्ध एवं कचरा-पानी रहित होना चाहिए। मिलावटी डीजल से पंप या इंजन क्षति पर सुधार व्यय ग्राहक का होगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">५. ऑपरेटर एवं सहायक सुविधाएं:</strong> साइट पर मशीन ऑपरेटर व हेल्पर हेतु सुरक्षित आवास, स्वच्छ पेयजल एवं प्राथमिक सुविधाएं ग्राहक द्वारा निःशुल्क प्रदान की जाएंगी।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">६. साइट ब्रेकडाउन एवं कार्य स्थगन:</strong> कच्ची सामग्री, बिजली अथवा पानी की कमी से कार्य रुकने पर भी न्यूनतम गारंटी भाड़ा देय होगा। तकनीकी ब्रेकडाउन का समय छूट योग्य होगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">७. साइट सुरक्षा एवं बीमा:</strong> साइट पर सुरक्षा नियमों का पालन ग्राहक कराएगा। कर्मचारी की लापरवाही से मशीन क्षति की भरपाई ग्राहक द्वारा की जाएगी।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">८. भुगतान शर्तें व ब्याज:</strong> क्रेडिट अवधि ({toLocalizedDigits(contract.paymentTermsDays || 30, 'hi')} दिन) बीतने के पश्चात बकाया राशि पर १८% वार्षिक दर से ब्याज लगाया जा सकेगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">९. अनुबंध समाप्ति सूचना:</strong> कार्य समाप्ति हेतु १५ दिन पूर्व लिखित नोटिस आवश्यक होगी। भुगतान न होने पर मशीन का कार्य रोकने का अधिकार मालिक को रहेगा।
          </p>
          <p>
            <strong className="text-slate-950 font-bold">१०. कानूनी क्षेत्राधिकार:</strong> किसी भी विवाद की स्थिति में आपसी वार्ता अथवा गुजरात राज्य के सक्षम न्यायालय का क्षेत्राधिकार मान्य होगा।
          </p>
        </div>
      );
    }

    // English Default
    return (
      <div className="space-y-1.5 text-[9.5px] leading-relaxed text-slate-800">
        <p>
          <strong className="text-slate-950 font-bold">1. Mobilization, Demobilization & Transit:</strong> The Hirer (Lessee) shall bear all transport, transit insurance, toll tax, and trailer loading/unloading charges from the Lessor's yard to the deployment site and return upon contract completion.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">2. Working Shift Hours & Logbook Signoff:</strong> Standard operating shift shall be 10 hours per day. Hirer's authorized site supervisor must verify and sign the daily machinery operating logbook at shift end, which constitutes conclusive proof for monthly billing.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">3. Routine Preventive Servicing:</strong> The Lessor shall carry out routine lubrication, engine oil checks, greasing, and periodic servicing. The Hirer agrees to allocate a 2-hour weekly maintenance window for scheduled checks.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">4. Diesel Quality & Adulteration Liability:</strong> High-grade, moisture-free commercial diesel must be provided by the Hirer. Any injection pump, nozzle, or engine damage arising from contaminated fuel shall be debited directly to the Hirer.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">5. Crew Accommodation & Site Amenities:</strong> The Hirer shall provide safe, weather-proof living accommodation, potable drinking water, and standard site amenities for the designated operator and helper free of cost.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">6. Site Demurrage & Idle Hours:</strong> Idle machine hours caused by material shortage, power/water outage, permits, or site labor disputes shall remain chargeable at the agreed minimum guarantee rate. Technical mechanical downtime shall be deducted.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">7. Site Safety & Transit Risk:</strong> The Hirer is responsible for ensuring strict compliance with all statutory safety guidelines on site. Any accidental equipment damage caused by site negligence shall be reimbursed by the Hirer.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">8. Payment Terms & Overdue Interest:</strong> Outstanding invoice balances unpaid past the agreed credit limit ({contract.paymentTermsDays || 30} days) shall attract penal interest at 18% per annum.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">9. Termination Notice & Equipment Repossession:</strong> A minimum 15 days written notice is required for early demobilization. In case of payment default, Lessor reserves absolute right to suspend operations and repossess equipment.
        </p>
        <p>
          <strong className="text-slate-950 font-bold">10. Legal Jurisdiction:</strong> Any dispute arising from this agreement shall be settled through mutual conciliation, failing which courts situated in Gujarat shall hold exclusive legal jurisdiction.
        </p>
      </div>
    );
  };

  return (
    <>
      <div
        id="a4-contract-modal"
        className="printable-modal-root fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/85 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static"
      >
        <div className="bg-slate-900 border-0 sm:border border-slate-800 rounded-none sm:rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col h-full sm:h-auto max-h-[100dvh] sm:max-h-[96vh] print:border-none print:shadow-none print:max-h-none print:w-full print:bg-white">
          
          {/* ========================================================================= */}
          {/* TOP CONTROLS & UNIVERSAL CONFIGURATION BAR (HIDDEN IN PRINT)             */}
          {/* ========================================================================= */}
          <div className="flex flex-col px-3 sm:px-6 py-2.5 bg-slate-900 border-b border-slate-800 print:hidden text-white gap-2.5 shrink-0 pt-safe">
            <div className="flex items-center justify-between w-full min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30 truncate">
                  {toLocalizedDigits(contract.contractNumber, effectiveLang)}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white truncate">
                  {effectiveLang === 'gu' ? 'મશીનરી ભાડા કરારનામું' : effectiveLang === 'hi' ? 'मशीनरी किराया अनुबंध' : 'Universal Rental Agreement'}
                </span>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {contract.status || 'ACTIVE'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Format Toggle Button: 2-Page Legal vs 1-Page Summary */}
                <div className="hidden sm:flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setAgreementFormat('comprehensive')}
                    className={`px-2 py-1 rounded-lg font-bold transition flex items-center gap-1 ${
                      agreementFormat === 'comprehensive'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="2-Page Comprehensive Legal Agreement"
                  >
                    <Layers className="w-3 h-3" />
                    <span>{effectiveLang === 'gu' ? '૨ પાનાનો કરાર' : '2-Page Legal'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgreementFormat('summary')}
                    className={`px-2 py-1 rounded-lg font-bold transition flex items-center gap-1 ${
                      agreementFormat === 'summary'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="1-Page Compact Executive Contract"
                  >
                    <FileText className="w-3 h-3" />
                    <span>{effectiveLang === 'gu' ? '૧ પાનું સારાંશ' : '1-Page Summary'}</span>
                  </button>
                </div>

                {/* Stamp Paper Spacing Toggle */}
                <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl px-2 py-1 text-xs">
                  <Stamp className="w-3.5 h-3.5 text-amber-400 mr-1.5 shrink-0" />
                  <span className="text-slate-400 text-[11px] mr-1 hidden md:inline">
                    {effectiveLang === 'gu' ? 'સ્ટેમ્પ પેપર:' : 'Stamp Paper:'}
                  </span>
                  <select
                    value={stampPaperMargin}
                    onChange={(e) => setStampPaperMargin(Number(e.target.value))}
                    className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                    title="Reserve blank space on Page 1 for Non-Judicial Stamp Paper / Franking"
                  >
                    <option value={0} className="bg-slate-900 text-white">
                      {effectiveLang === 'gu' ? 'લેટરહેડ (Standard)' : 'Letterhead (0mm)'}
                    </option>
                    <option value={85} className="bg-slate-900 text-white">
                      {effectiveLang === 'gu' ? 'ઇ-સ્ટેમ્પ (85mm)' : 'e-Stamp (85mm)'}
                    </option>
                    <option value={100} className="bg-slate-900 text-white">
                      {effectiveLang === 'gu' ? 'સ્ટેમ્પ પેપર (100mm)' : 'Stamp Paper (100mm)'}
                    </option>
                    <option value={120} className="bg-slate-900 text-white">
                      {effectiveLang === 'gu' ? 'મોટો સ્ટેમ્પ (120mm)' : 'Full Stamp (120mm)'}
                    </option>
                  </select>
                </div>

                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition ml-1"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Second Row: Language, Zoom, Print, PDF & Share Action Bar */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 sm:pb-0 text-xs">
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Language Switcher */}
                <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedLang('gu')}
                    className={`px-2 py-1 rounded-lg font-bold transition ${
                      selectedLang === 'gu'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ગુજરાતી
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLang('en')}
                    className={`px-2 py-1 rounded-lg font-bold transition ${
                      selectedLang === 'en'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLang('hi')}
                    className={`px-2 py-1 rounded-lg font-bold transition ${
                      selectedLang === 'hi'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>

                {/* Mobile Format Switcher */}
                <button
                  onClick={() => setAgreementFormat((f) => (f === 'comprehensive' ? 'summary' : 'comprehensive'))}
                  className="sm:hidden px-2 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold"
                >
                  {agreementFormat === 'comprehensive' ? '2-Page' : '1-Page'}
                </button>

                {/* Watermark & Seal Toggle */}
                <button
                  type="button"
                  onClick={() => setShowOfficialSeal(!showOfficialSeal)}
                  className={`hidden lg:flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold transition ${
                    showOfficialSeal
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                  title="Toggle Official Verification Stamp & Seal"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{showOfficialSeal ? 'Official Seal: ON' : 'Official Seal: OFF'}</span>
                </button>

                {/* Zoom Controls */}
                <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5">
                  <button
                    onClick={() => setZoomScale((prev) => Math.max(0.5, Number((prev - 0.1).toFixed(2))))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-slate-300">
                    {toLocalizedDigits(Math.round(zoomScale * 100), effectiveLang)}%
                  </span>
                  <button
                    onClick={() => setZoomScale((prev) => Math.min(1.3, Number((prev + 0.1).toFixed(2))))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setZoomScale(1)}
                    className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:text-slate-200 border-l border-slate-700 hidden sm:inline-block"
                  >
                    100%
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Quick Copy */}
                <button
                  onClick={handleQuickCopy}
                  className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition"
                  title="Copy Summary"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                {/* Share Button */}
                <button
                  onClick={handleOpenShare}
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition shadow-sm active:scale-95"
                  title="Share via WhatsApp, Email, SMS"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share</span>
                </button>

                {/* Save PDF Button */}
                <button
                  onClick={handleSavePdf}
                  disabled={isExportingPdf}
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold transition shadow-sm active:scale-95"
                  title="Download Crisp PDF File"
                >
                  {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{isExportingPdf ? (effectiveLang === 'gu' ? 'સેવિંગ...' : 'Saving...') : 'PDF'}</span>
                </button>

                {/* Print Button */}
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold transition shadow-md active:scale-95"
                  title="Print / Save as 100% Vector PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{effectiveLang === 'gu' ? 'પ્રિન્ટ / PDF' : 'Print'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* DOCUMENT CANVAS CONTAINER                                                 */}
          {/* ========================================================================= */}
          <div className="p-2 sm:p-6 md:p-8 overflow-x-auto overflow-y-auto bg-slate-950 print:bg-white print:p-0 print:overflow-visible flex flex-col items-center w-full min-h-[500px]">
            <div
              ref={printRef}
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: 'top center',
                transition: 'transform 0.2s ease',
              }}
              className="flex flex-col items-center gap-8 print:gap-0 print:block w-full max-w-[210mm] print:transform-none"
            >

              {/* ===================================================================== */}
              {/* PAGE 1: COMMERCIAL, ASSET & BILLING MATRIX (OR FULL 1-PAGE SUMMARY)   */}
              {/* ===================================================================== */}
              <div
                id="contract-sheet-1"
                data-print-sheet="true"
                className={`a4-paper-sheet bg-white text-slate-950 rounded-sm shadow-2xl w-full max-w-[210mm] print:shadow-none print:max-w-none relative font-sans min-h-[297mm] flex flex-col justify-between border border-slate-300 print:border-none shrink-0 box-border ${
                  agreementFormat === 'comprehensive' ? 'p-6 sm:p-8 print:p-6 print:break-after-page page-break-after' : 'p-5 sm:p-7 print:p-5'
                }`}
                style={{ backgroundColor: '#ffffff', color: '#020617' }}
              >
                <div className="flex-1 flex flex-col">
                  {/* STAMP PAPER MARGIN / E-STAMP SPACE GUIDELINE */}
                  {stampPaperMargin > 0 ? (
                    <div
                      style={{ height: `${stampPaperMargin}mm` }}
                      className="w-full border-2 border-dashed border-slate-300 print:border-none rounded-lg flex flex-col items-center justify-center p-4 mb-3 text-slate-400 bg-slate-50/50 print:bg-transparent"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-500 uppercase tracking-wider print:hidden">
                        <Stamp className="w-4 h-4 text-amber-500" />
                        <span>
                          {effectiveLang === 'gu'
                            ? `[ સરકારી ઇ-સ્ટેમ્પ પેપર જગ્યા (${stampPaperMargin}mm) — GOVERNMENT NON-JUDICIAL E-STAMP SPACE ]`
                            : `[ GOVERNMENT NON-JUDICIAL E-STAMP PAPER AREA (${stampPaperMargin}mm) ]`}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 print:hidden text-center mt-1">
                        {effectiveLang === 'gu'
                          ? 'આ જગ્યા પ્રિન્ટ કરતી વખતે આપોઆપ ખાલી રહેશે જેથી સ્ટેમ્પ પેપર પર બરાબર પ્રિન્ટ થાય.'
                          : 'This blank header space reserves area for legal e-stamp certificate printing.'}
                      </p>
                    </div>
                  ) : (
                    /* 1. TOP HEADER: COMPANY BRANDING & LOGISTICS PROFILE */
                    <div className="pb-2.5 mb-2.5 bg-white border-b-2 border-orange-500">
                      <div className="flex items-start justify-between gap-3.5">
                        <div className="flex items-start gap-3.5">
                          <PrintableCompanyLogo
                            logoUrl={settings.logoUrl}
                            alt="Company Logo"
                            className="w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-lg p-0.5 border border-slate-200 shrink-0 shadow-xs"
                            fallbackVariant="badge"
                          />

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight uppercase leading-none font-display">
                              {settings.companyName || 'ADRINO'}
                            </h1>
                            <p className="text-xs font-bold text-orange-600 uppercase tracking-wide">
                              {settings.tagline || (effectiveLang === 'gu' ? 'ભારે બાંધકામ મશીનરી હાયર અને ઈન્ફ્રા લોજિસ્ટિક્સ' : 'Heavy Construction Machinery Hire & Infra Logistics')}
                            </p>
                            <div className="text-[10px] text-slate-700 leading-snug font-medium pt-0.5">
                              <p>
                                <span className="text-slate-500">{effectiveLang === 'gu' ? 'મુખ્ય મથક: ' : 'HQ: '}</span>
                                <span className="text-slate-900 font-semibold">{settings.address || 'મહુવા, જિ. ભાવનગર, ગુજરાત'}</span>
                                <span className="text-slate-400 mx-1.5">|</span>
                                <span className="text-slate-500">{effectiveLang === 'gu' ? 'સંપર્ક: ' : 'Contact: '}</span>
                                <span className="text-slate-900 font-bold">{toLocalizedDigits(settings.phone || '+૯૧ ૯૪૨૮૨ ૭૦૬૬૯', effectiveLang)}</span>
                              </p>
                              <p className="flex flex-wrap items-center gap-x-2 pt-0.5 font-mono text-[9.5px]">
                                <span>
                                  <span className="text-slate-500 font-sans">{effectiveLang === 'gu' ? 'ઇમેઇલ: ' : 'Email: '}</span>
                                  <span className="text-slate-900 font-medium">{settings.email || 'operations@argoinfrafleet.com'}</span>
                                </span>
                                <span className="text-slate-400">|</span>
                                <span>
                                  <span className="text-slate-500 font-sans">GSTIN: </span>
                                  <span className="text-slate-950 font-bold">{toLocalizedDigits(settings.gstin || '24AAACR1234F1Z8', effectiveLang)}</span>
                                </span>
                                <span className="text-slate-400">|</span>
                                <span>
                                  <span className="text-slate-500 font-sans">PAN: </span>
                                  <span className="text-slate-950 font-bold">{settings.panNumber || 'AAACR1234F'}</span>
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* QR Verification Badge in Header */}
                        <div className="hidden sm:flex flex-col items-center justify-center p-1.5 bg-slate-50 border border-slate-200 rounded-lg shrink-0">
                          <svg className="w-11 h-11 text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                            <path d="M10 10h30v30h-30z M15 15h20v20h-20z M20 20h10v10h-10z M60 10h30v30h-30z M65 15h20v20h-20z M70 20h10v10h-10z M10 60h30v30h-30z M15 65h20v20h-20z M20 70h10v10h-10z M50 15h5v20h-5z M80 50h10v5h-10z M60 60h10v10h-10z M75 60h15v5h-15z M60 75h10v15h-10z M75 80h15v10h-15z M50 60h5v30h-5z M45 45h10v10h-10z" />
                          </svg>
                          <span className="text-[7.5px] font-mono font-bold text-slate-600 mt-0.5 uppercase tracking-tighter">
                            VERIFIED
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. DOCUMENT TITLE BANNER */}
                  <div className="bg-[#0f172a] text-white py-1.5 px-3 text-center rounded-sm font-bold text-xs sm:text-[12.5px] tracking-wide uppercase shadow-xs mb-2 flex items-center justify-between">
                    <span className="text-[10px] text-orange-400 font-mono hidden sm:inline">LEGAL CONTRACT</span>
                    <span className="flex-1 text-center font-black">
                      {getCategoryHeaderTitle(activeCategory, effectiveLang)}
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono hidden sm:inline">
                      REF: {toLocalizedDigits(contract.contractNumber, effectiveLang)}
                    </span>
                  </div>

                  {/* 3. REFERENCE STRIP BAR */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-[10px] font-bold text-slate-800 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-md mb-2.5 gap-1">
                    <div>
                      <span className="text-slate-600">{effectiveLang === 'gu' ? 'કરાર સંદર્ભ ક્રમાંક: ' : 'Agreement Ref No: '}</span>
                      <span className="font-mono font-black text-slate-950">{toLocalizedDigits(contract.contractNumber, effectiveLang)}</span>
                    </div>
                    <div>
                      <span className="text-slate-600">{effectiveLang === 'gu' ? 'કરાર અમલ તારીખ: ' : 'Effective Date: '}</span>
                      <span className="font-bold text-slate-950">{formatContractDate(contract.startDate, effectiveLang)}</span>
                    </div>
                    <div>
                      <span className="text-slate-600">{effectiveLang === 'gu' ? 'પ્રોજેક્ટ કાર્યસ્થળ: ' : 'Project Site: '}</span>
                      <span className="font-bold text-slate-950">{contract.siteLocation || contract.siteAddress || (effectiveLang === 'gu' ? 'નેહરૂ નગર સાઇટ, ગુજરાત' : 'Nehru Nagar Project Site')}</span>
                    </div>
                  </div>

                  {/* 4. PARTIES DETAILS: 2 BALANCED CARDS */}
                  <div className="grid grid-cols-2 gap-2.5 mb-2.5 text-xs">
                    {/* First Party (Lessor / Owner) */}
                    <div className="border border-slate-300 rounded-lg p-2.5 bg-white space-y-0.5">
                      <div className="font-black uppercase text-[10px] sm:text-[10.5px] text-slate-900 border-b border-slate-200 pb-1 mb-1 flex items-center justify-between">
                        <span>
                          {effectiveLang === 'gu'
                            ? '૧. પ્રથમ પક્ષ – સેવા પ્રદાતા / માલિક (LESSOR / OWNER)'
                            : '1. FIRST PARTY – LESSOR / OWNER'}
                        </span>
                        <span className="text-[8.5px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-mono font-normal">OWNER</span>
                      </div>
                      <div className="space-y-0.5 text-slate-800 text-[10px] leading-snug">
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'પેઢીનું નામ: ' : 'Firm Name: '}</span>
                          <span className="font-bold text-slate-950">{settings.companyName || 'ADRINO (એડ્રિનો)'}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'સરનામું: ' : 'Address: '}</span>
                          <span className="text-slate-900">{settings.address || 'મહુવા, જિ. ભાવનગર, ગુજરાત'}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'અધિકૃત સંચાલક: ' : 'Authorized Rep: '}</span>
                          <span className="font-bold text-slate-950">{settings.ownerName || 'કરણ કુમાર (Karan Kumar)'}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'સંપર્ક મો.: ' : 'Contact Mobile: '}</span>
                          <span className="font-bold text-slate-950">{toLocalizedDigits(settings.phone || '+૯૧ ૯૪૨૮૨ ૭૦૬૬૯', effectiveLang)}</span>
                        </p>
                        <p className="font-mono text-[9px] pt-0.5">
                          <span className="text-slate-500 font-sans">GSTIN: </span>
                          <span className="font-bold text-slate-900">{toLocalizedDigits(settings.gstin || '24AAACR1234F1Z8', effectiveLang)}</span>
                          <span className="text-slate-400 mx-1">|</span>
                          <span className="text-slate-500 font-sans">PAN: </span>
                          <span className="font-bold text-slate-900">{settings.panNumber || 'AAACR1234F'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Second Party (Lessee / Hirer) */}
                    <div className="border border-slate-300 rounded-lg p-2.5 bg-white space-y-0.5">
                      <div className="font-black uppercase text-[10px] sm:text-[10.5px] text-slate-900 border-b border-slate-200 pb-1 mb-1 flex items-center justify-between">
                        <span>
                          {effectiveLang === 'gu'
                            ? '૨. બીજો પક્ષ – ભાડે રાખનાર / ગ્રાહક (LESSEE / HIRER)'
                            : '2. SECOND PARTY – LESSEE / HIRER'}
                        </span>
                        <span className="text-[8.5px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-mono font-normal">HIRER</span>
                      </div>
                      <div className="space-y-0.5 text-slate-800 text-[10px] leading-snug">
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'પેઢીનું નામ: ' : 'Firm Name: '}</span>
                          <span className="font-bold text-slate-950 break-words">{contract.clientCompany || contract.clientName}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'સરનામું: ' : 'Address: '}</span>
                          <span className="text-slate-900 break-words">{contract.clientAddress || (effectiveLang === 'gu' ? 'અમદાવાદ, ગુજરાત' : 'Ahmedabad, Gujarat')}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'અધિકૃત વ્યક્તિ: ' : 'Authorized Person: '}</span>
                          <span className="font-bold text-slate-950">{contract.clientName || (effectiveLang === 'gu' ? 'અધિકૃત સંચાલક / પાર્ટનર' : 'Authorized Signatory')}</span>
                        </p>
                        <p>
                          <span className="text-slate-500 font-medium">{effectiveLang === 'gu' ? 'સંપર્ક મો.: ' : 'Contact Mobile: '}</span>
                          <span className="font-bold text-slate-950">{toLocalizedDigits(contract.clientPhone || '+૯૧ ૯૮૭૯૫ ૦૦૧૧૨', effectiveLang)}</span>
                        </p>
                        <p className="font-mono text-[9px] pt-0.5">
                          <span className="text-slate-500 font-sans">GSTIN: </span>
                          <span className="font-bold text-slate-900">
                            {contract.clientGstin ? toLocalizedDigits(contract.clientGstin, effectiveLang) : (effectiveLang === 'gu' ? 'લાગુ પડતું નથી (N/A)' : 'Not Applicable (N/A)')}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 5. SECTION A: MACHINERY SPECIFICATIONS & DEPLOYMENT SCOPE */}
                  <div className="mb-2.5">
                    <div className="bg-slate-100 text-slate-900 px-3 py-1 font-black text-[10.5px] uppercase tracking-wide border-t border-x border-slate-300 rounded-t-md flex items-center justify-between">
                      <span>
                        {effectiveLang === 'gu'
                          ? 'વિભાગ A: મશીનરી સ્પેસિફિકેશન, સાઇટ કાર્યસ્થળ અને શિફ્ટ નિયમો'
                          : 'SECTION A: MACHINERY SPECIFICATIONS, DEPLOYMENT SITE & SHIFT TERMS'}
                      </span>
                      <span className="text-[9px] text-slate-600 font-mono lowercase">schedule-a</span>
                    </div>
                    <div className="border border-slate-300 bg-white overflow-hidden rounded-b-md">
                      <table className="w-full text-xs border-collapse">
                        <tbody className="text-[10px]">
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 w-[22%] text-slate-900">
                              {effectiveLang === 'gu' ? 'મશીનરી સાધન / નામ' : 'Machinery Asset / Model'}
                            </td>
                            <td className="p-2 font-bold text-slate-950 border-r border-slate-200 w-[28%] bg-white">
                              {machine?.name || 'Heavy Construction Equipment'}
                            </td>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 w-[22%] text-slate-900">
                              {effectiveLang === 'gu' ? 'શ્રેણી / સાધન પ્રકાર' : 'Equipment Category / Type'}
                            </td>
                            <td className="p-2 text-slate-950 w-[28%] bg-white font-medium">
                              {machine?.type || 'Construction Plant Equipment'}
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'આંતરિક એસેટ કોડ' : 'Asset Fleet Code'}
                            </td>
                            <td className="p-2 font-mono font-bold text-orange-600 border-r border-slate-200 bg-white">
                              {toLocalizedDigits(machine?.code || 'ASSET-REQ', effectiveLang)}
                            </td>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'RTO રજીસ્ટ્રેશન નંબર' : 'RTO Registration No.'}
                            </td>
                            <td className="p-2 font-mono font-bold text-slate-950 bg-white">
                              {toLocalizedDigits(machine?.registrationNumber || 'GJ-RTO-FLEET', effectiveLang)}
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'કાર્યસ્થળ / પ્રોજેક્ટ સાઇટ' : 'Project Deployment Site'}
                            </td>
                            <td className="p-2 text-slate-950 border-r border-slate-200 bg-white break-words font-medium">
                              {contract.siteLocation || contract.siteAddress || (effectiveLang === 'gu' ? 'નેહરૂ નગર પ્રોજેક્ટ સાઇટ' : 'Project Deployment Site')}
                            </td>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'ભાડાની અવધિ / મુદત' : 'Rental Duration / Period'}
                            </td>
                            <td className="p-2 font-bold text-slate-950 bg-white">
                              {formatContractDateWithoutComma(contract.startDate, effectiveLang)} {effectiveLang === 'gu' ? 'થી' : 'to'} {formatContractDateWithoutComma(contract.endDate || contract.startDate, effectiveLang)} ({getContractDurationText(contract.startDate, contract.endDate, effectiveLang)})
                            </td>
                          </tr>
                          <tr>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'દૈનિક શિફ્ટ અને ગેરંટી' : 'Shift Timing & Minimum Guarantee'}
                            </td>
                            <td className="p-2 text-slate-900 border-r border-slate-200 bg-white">
                              {effectiveLang === 'gu'
                                ? `૧૦ કલાક પ્રતિ દિવસ (માસિક ૨૬ દિવસ / ${toLocalizedDigits(contract.minimumGuaranteedHours || 260, 'gu')} કલાક મિનિમમ ગેરંટી)`
                                : `10 Hours / Shift (26 days / month; min ${contract.minimumGuaranteedHours || 260} HMR guarantee)`}
                            </td>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'ઓવરટાઇમ દર (OT Rate)' : 'Overtime Rate (Per Hour)'}
                            </td>
                            <td className="p-2 text-slate-950 bg-white font-medium">
                              {effectiveLang === 'gu' ? 'પ્રમાણસર પ્રો-રેટા કલાક દીઠ દર' : 'Pro-rata per hour calculated base'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 6. SECTION B: COMMERCIAL TERMS, ADVANCE & BILLING RULES */}
                  <div className="mb-2">
                    <div className="bg-slate-100 text-slate-900 px-3 py-1 font-black text-[10.5px] uppercase tracking-wide border-t border-x border-slate-300 rounded-t-md flex items-center justify-between">
                      <span>
                        {effectiveLang === 'gu'
                          ? 'વિભાગ B: ભાડાનો દર, સિક્યોરિટી ડિપોઝિટ અને બિલિંગ નિયમો'
                          : 'SECTION B: RENTAL RATE, ADVANCE DEPOSIT & BILLING MATRIX'}
                      </span>
                      <span className="text-[9px] text-slate-600 font-mono lowercase">schedule-b</span>
                    </div>
                    <div className="border border-slate-300 bg-white overflow-hidden rounded-b-md">
                      <table className="w-full text-xs border-collapse">
                        <tbody className="text-[10px]">
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 w-[26%] text-slate-900">
                              {effectiveLang === 'gu' ? 'નક્કી કરેલ ભાડું દર' : 'Agreed Rental Rate'}
                            </td>
                            <td className="p-2 font-bold text-slate-950 bg-white">
                              <span className="font-mono text-sm font-black text-slate-950">{formatCurrencyWithSlash(agreed, effectiveLang)}</span>
                              <span className="text-slate-700 ml-1.5 font-normal">
                                ({getAgreedWords(agreed, effectiveLang)}) — <strong className="text-slate-900">{getBillingModelLabel(contract.billingType, effectiveLang)}</strong>
                              </span>
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'ડીઝલ / બળતણ વ્યવસ્થા' : 'Fuel / Diesel Policy'}
                            </td>
                            <td className="p-2 text-slate-900 bg-white font-medium">
                              {getFuelArrangementText(contract.fuelArrangement, effectiveLang)}
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'સિક્યોરિટી એડવાન્સ ડિપોઝિટ' : 'Security Advance Deposit'}
                            </td>
                            <td className="p-2 text-slate-950 bg-white">
                              <span className="font-mono font-bold text-slate-950">{formatCurrencyWithSlash(advance, effectiveLang)}</span>
                              <span className="text-slate-700 ml-1.5 font-normal">
                                ({getAdvanceWords(advance, effectiveLang)}) — {effectiveLang === 'gu' ? 'કરાર હસ્તાક્ષર વેળાએ જમા (આખરી બિલ સેટલમેન્ટમાં એડજસ્ટ થશે).' : 'Remitted at signing (Adjustable against final settlement).'}
                              </span>
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'અંદાજિત માસિક બાકી રકમ' : 'Estimated Monthly Balance'}
                            </td>
                            <td className="p-2 text-slate-950 bg-white">
                              <span className="font-mono font-bold text-slate-950">{formatCurrencyWithSlash(outstanding, effectiveLang)}</span>
                              <span className="text-slate-700 ml-1.5 font-normal">
                                ({getOutstandingWords(outstanding, effectiveLang)}) — {effectiveLang === 'gu' ? 'માસિક કામગીરી પૂર્ણ થયે બિલ મુજબ ચૂકવવાપાત્ર.' : 'Payable upon monthly completion of deployment.'}
                              </span>
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200">
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'બિલિંગ અને ક્રેડિટ મર્યાદા' : 'Billing & Credit Period'}
                            </td>
                            <td className="p-2 text-slate-900 bg-white font-medium">
                              {effectiveLang === 'gu'
                                ? `માસિક બિલ રજૂ કર્યા તારીખથી વધુમાં વધુ ${toLocalizedDigits(contract.paymentTermsDays || 30, effectiveLang)} દિવસની ક્રેડિટ મુદત મળવાપાત્ર રહેશે.`
                                : `Credit cycle limit of up to ${contract.paymentTermsDays || 30} calendar days from date of monthly invoice presentation.`}
                            </td>
                          </tr>
                          <tr>
                            <td className="p-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                              {effectiveLang === 'gu' ? 'લાગુ ટેક્સ / જીએસટી (GST)' : 'Applicable GST Tax'}
                            </td>
                            <td className="p-2 text-slate-900 bg-white font-medium">
                              {effectiveLang === 'gu'
                                ? 'સરકારી નિયમ મુજબ ૧૮% GST (SAC 997312) બિલ રકમ પર અલગથી ઉમેરવામાં આવશે.'
                                : 'Statutory 18% GST (SAC Code 997312 - Machinery Hire) will be billed additionally.'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* IF 1-PAGE SUMMARY MODE: RENDER CONDENSED OPERATIONAL TERMS, BANK DETAILS & SIGNATURES RIGHT HERE! */}
                  {agreementFormat === 'summary' && (
                    <div className="mt-1 space-y-2">
                      {/* Condensed Key Terms */}
                      <div className="border border-slate-300 rounded-md p-2 bg-slate-50/50 text-[8.5px] leading-tight text-slate-800 space-y-1">
                        <div className="font-bold text-slate-950 uppercase border-b border-slate-200 pb-0.5 mb-1 flex items-center justify-between">
                          <span>
                            {effectiveLang === 'gu' ? 'મહત્વની કરાર શરતો અને સંચાલન નિયમો (SUMMARY COVENANTS)' : 'KEY OPERATIONAL COVENANTS (SUMMARY)'}
                          </span>
                        </div>
                        <p>• <strong>1. Transit & Mob/Demob:</strong> Trailer transport, site loading/unloading & transit toll charges to be borne by Lessee.</p>
                        <p>• <strong>2. Maintenance Break:</strong> Routine greasing and preventive service by Lessor; 2 hours weekly maintenance break granted.</p>
                        <p>• <strong>3. Fuel Guarantee:</strong> Lessee must provide clean commercial diesel; fuel contamination pump damage shall be debited to Lessee.</p>
                        <p>• <strong>4. Logbook & Demurrage:</strong> Daily supervisor logbook signoff is billing proof. Idle time due to client material shortage remains chargeable.</p>
                        <p>• <strong>5. Crew Accommodation:</strong> Safe lodging and drinking water for designated operator/helper provided by Lessee free of cost.</p>
                        <p>• <strong>6. Late Interest & Jurisdiction:</strong> 18% p.a. interest applicable past credit limit. Jurisdiction: Courts of Gujarat.</p>
                      </div>

                      {/* Bank Coordinates */}
                      <div className="bg-[#fef9f2] border border-amber-200/80 rounded-md p-2 text-[9.5px]">
                        <div className="font-bold text-[#7c2d12] mb-0.5 text-[10px]">
                          {effectiveLang === 'gu' ? 'બેંક ખાતાની સત્તાવાર વિગતો (બિલિંગ અને ડિપોઝિટ ચુકવણી હેતુ):' : 'OFFICIAL BANK ACCOUNT DETAILS (FOR REMITTANCE):'}
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 text-slate-800 font-medium">
                          <div>
                            <span className="text-slate-600">{effectiveLang === 'gu' ? 'બેંક: ' : 'Bank: '}</span>
                            <span className="font-bold text-slate-950">{settings.bankName || 'HDFC Bank Ltd.'}</span>
                          </div>
                          <div>
                            <span className="text-slate-600">{effectiveLang === 'gu' ? 'ખાતા નંબર: ' : 'A/C No: '}</span>
                            <span className="font-mono font-bold text-slate-950">{toLocalizedDigits(settings.bankAccountNo || '50200088991122', effectiveLang)}</span>
                          </div>
                          <div>
                            <span className="text-slate-600">{effectiveLang === 'gu' ? 'IFSC: ' : 'IFSC: '}</span>
                            <span className="font-mono font-bold text-slate-950">{settings.bankIfsc || 'HDFC0001234'}</span>
                          </div>
                          <div>
                            <span className="text-slate-600">{effectiveLang === 'gu' ? 'UPI ID: ' : 'UPI ID: '}</span>
                            <span className="font-mono font-bold text-orange-700">{settings.upiId || 'argo.heavyfleet@okhdfcbank'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Bilateral Signatures Card for 1-Page Summary */}
                      <div className="grid grid-cols-2 gap-3 pt-1 text-[9.5px]">
                        <div className="border border-slate-300 rounded p-2 bg-white flex flex-col justify-between min-h-[90px]">
                          <div>
                            <p className="font-bold text-slate-950 uppercase">{effectiveLang === 'gu' ? 'પ્રથમ પક્ષ (માલિક / LESSOR)' : 'FIRST PARTY (LESSOR / OWNER)'}</p>
                            <p className="text-[9px] text-slate-600">{settings.companyName || 'ADRINO'}</p>
                          </div>
                          <div className="h-6 flex items-center">
                            {settings.digitalSignatureUrl ? (
                              <img src={settings.digitalSignatureUrl} alt="Signature" className="max-h-6 object-contain" />
                            ) : (
                              <span className="text-slate-400 italic text-[8.5px]">[Authorized Signatory]</span>
                            )}
                          </div>
                          <div className="border-t border-slate-200 pt-0.5 text-[8.5px]">
                            <p className="font-bold text-slate-900">{settings.ownerName || 'Karan Kumar'}</p>
                          </div>
                        </div>

                        <div className="border border-slate-300 rounded p-2 bg-white flex flex-col justify-between min-h-[90px]">
                          <div>
                            <p className="font-bold text-slate-950 uppercase">{effectiveLang === 'gu' ? 'બીજો પક્ષ (ગ્રાહક / LESSEE)' : 'SECOND PARTY (LESSEE / HIRER)'}</p>
                            <p className="text-[9px] text-slate-600">{contract.clientCompany || contract.clientName}</p>
                          </div>
                          <div className="h-6 flex items-end">
                            <div className="w-full border-b border-dashed border-slate-400" />
                          </div>
                          <div className="border-t border-slate-200 pt-0.5 text-[8.5px]">
                            <p className="text-slate-600">{effectiveLang === 'gu' ? 'અધિકૃત સહી કરનાર અને સિક્કો' : 'Authorized Signatory & Seal'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* PAGE 1 FOOTER */}
                <div className="pt-2 border-t border-slate-300 bg-white flex justify-between items-center text-[9px] text-slate-500 font-medium">
                  <span>
                    {settings.companyName || 'ADRINO'} | {settings.tagline || (effectiveLang === 'gu' ? 'ભારે બાંધકામ મશીનરી હાયર અને ઈન્ફ્રા લોજિસ્ટિક્સ' : 'Heavy Construction Machinery Hire & Infra Logistics')}
                  </span>
                  <span>
                    {effectiveLang === 'gu' ? 'સંદર્ભ: ' : 'Ref: '}{toLocalizedDigits(contract.contractNumber, effectiveLang)} | {agreementFormat === 'comprehensive' ? (effectiveLang === 'gu' ? 'પાનું 1 / 2' : 'Page 1 / 2') : (effectiveLang === 'gu' ? 'સંપૂર્ણ સારાંશ કરાર' : 'Executive Contract Sheet')}
                  </span>
                </div>
              </div>

              {/* ===================================================================== */}
              {/* PAGE 2: LEGAL CLAUSES, BANK REMITTANCE & BILATERAL EXECUTION          */}
              {/* (ONLY RENDERED IN 2-PAGE COMPREHENSIVE LEGAL AGREEMENT MODE)           */}
              {/* ===================================================================== */}
              {agreementFormat === 'comprehensive' && (
                <div
                  id="contract-sheet-2"
                  data-print-sheet="true"
                  className="a4-paper-sheet bg-white text-slate-950 rounded-sm p-6 sm:p-8 print:p-6 shadow-2xl w-full max-w-[210mm] print:shadow-none print:max-w-none relative font-sans min-h-[297mm] flex flex-col justify-between border border-slate-300 print:border-none shrink-0 box-border"
                  style={{ backgroundColor: '#ffffff', color: '#020617' }}
                >
                  <div className="flex-1 flex flex-col">
                    {/* PAGE 2 HEADER */}
                    <div className="pb-2 mb-2 bg-white">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <PrintableCompanyLogo
                            logoUrl={settings.logoUrl}
                            alt="Logo"
                            className="w-7 h-7 object-contain rounded p-0.5 border border-slate-200"
                            fallbackVariant="badge"
                          />
                          <span className="font-black text-sm text-slate-950 tracking-tight uppercase">
                            {settings.companyName || 'ADRINO'} — {getCategoryHeaderTitle(activeCategory, effectiveLang)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-600 font-medium">
                          <span>{effectiveLang === 'gu' ? 'કરાર સંદર્ભ: ' : 'Ref: '}</span>
                          <span className="font-mono font-bold text-slate-900">{toLocalizedDigits(contract.contractNumber, effectiveLang)}</span>
                          <span className="mx-1.5 text-slate-400">|</span>
                          <span className="font-bold text-slate-900">{settings.companyName || 'ADRINO'}</span>
                          <span className="text-slate-500 mx-1">{effectiveLang === 'gu' ? 'અને' : '&'}</span>
                          <span className="font-bold text-slate-900">{contract.clientCompany || contract.clientName}</span>
                        </div>
                      </div>
                      <div className="w-full h-0.5 bg-orange-500 mt-1.5" />
                    </div>

                    {/* SECTION C: GENERAL CONDITIONS, OPERATION RULES & LEGAL LIABILITIES */}
                    <div className="mb-2.5">
                      <div className="bg-slate-100 text-slate-900 px-3 py-1 font-black text-[10.5px] uppercase tracking-wide border-t border-x border-slate-300 rounded-t-md flex items-center justify-between">
                        <span>
                          {effectiveLang === 'gu'
                            ? 'વિભાગ C: સામાન્ય શરતો, સંચાલન નિયમો અને કાનૂની જવાબદારીઓ'
                            : effectiveLang === 'hi'
                            ? 'विभाग C: सामान्य शर्तें, संचालन नियम एवं वैधानिक उत्तरदायित्व'
                            : 'SECTION C: GENERAL TERMS, OPERATIONAL REGULATIONS & STATUTORY LIABILITIES'}
                        </span>
                        <span className="text-[9px] text-slate-600 font-mono lowercase">schedule-c</span>
                      </div>
                      <div className="border border-slate-300 bg-white p-3 rounded-b-md">
                        {renderLegalClauses()}
                      </div>
                    </div>

                    {/* SECTION D: OFFICIAL BANK REMITTANCE COORDINATES BOX */}
                    <div className="bg-[#fef9f2] border border-amber-200/80 rounded-md p-2.5 my-1.5 text-[10px]">
                      <div className="font-bold text-[#7c2d12] mb-1 text-[10.5px]">
                        {effectiveLang === 'gu'
                          ? 'ઓફિશિયલ બેંક ખાતાની વિગતો (બિલિંગ અને ડિપોઝિટ ચુકવણી હેતુ):'
                          : effectiveLang === 'hi'
                          ? 'आधिकारिक बैंक खाता विवरण (बिलिंग एवं जमा भुगतान हेतु):'
                          : 'OFFICIAL BANK ACCOUNT DETAILS (FOR BILLING & DEPOSIT REMITTANCE):'}
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-800">
                        <div>
                          <span className="text-slate-600 font-medium">{effectiveLang === 'gu' ? 'બેંકનું નામ: ' : 'Bank Name: '}</span>
                          <span className="font-bold text-slate-950">{settings.bankName || 'HDFC Bank Ltd.'}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 font-medium">{effectiveLang === 'gu' ? 'ખાતાધારક: ' : 'A/C Holder: '}</span>
                          <span className="font-bold text-slate-950">{settings.companyName || 'ADRINO'}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 font-medium">{effectiveLang === 'gu' ? 'ખાતા નંબર: ' : 'A/C Number: '}</span>
                          <span className="font-mono font-bold text-slate-950">{toLocalizedDigits(settings.bankAccountNo || '50200088991122', effectiveLang)}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 font-medium">{effectiveLang === 'gu' ? 'IFSC કોડ: ' : 'IFSC Code: '}</span>
                          <span className="font-mono font-bold text-slate-950">{settings.bankIfsc || 'HDFC0001234'}</span>
                        </div>
                        <div className="col-span-2 pt-0.5">
                          <span className="text-slate-600 font-medium">{effectiveLang === 'gu' ? 'સત્તાવાર UPI ID: ' : 'Official UPI ID: '}</span>
                          <span className="font-mono font-bold text-orange-700">{settings.upiId || 'argo.heavyfleet@okhdfcbank'}</span>
                        </div>
                      </div>
                    </div>

                    {/* SECTION E: BILATERAL EXECUTION SIGNATURES */}
                    <div className="grid grid-cols-2 gap-3.5 my-2 text-[10px]">
                      {/* First Party (Lessor / Owner) */}
                      <div className="border border-slate-300 rounded-md p-3 bg-white flex flex-col justify-between min-h-[115px] relative overflow-hidden">
                        <div>
                          <p className="font-black text-slate-950 uppercase text-[10.5px]">
                            {effectiveLang === 'gu' ? 'પ્રથમ પક્ષ (માલિક / સેવા પ્રદાતા)' : 'FIRST PARTY (LESSOR / OWNER)'}
                          </p>
                          <p className="text-slate-600 text-[10px]">
                            {settings.companyName || 'ADRINO (એડ્રિનો)'} {effectiveLang === 'gu' ? 'વતી' : 'for and on behalf'}
                          </p>
                        </div>

                        {/* Signature Display with Official Watermark */}
                        <div className="h-9 flex items-center justify-between my-1 relative">
                          {settings.digitalSignatureUrl ? (
                            <img src={settings.digitalSignatureUrl} alt="Signature" className="max-h-9 object-contain" />
                          ) : (
                            <span className="text-slate-400 italic text-[9px]">
                              {effectiveLang === 'gu' ? '[અધિકૃત ડિજિટલ સહી]' : '[Authorized Signatory]'}
                            </span>
                          )}

                          {showOfficialSeal && (
                            <div className="w-14 h-14 border-2 border-red-700/60 rounded-full flex flex-col items-center justify-center text-center p-0.5 rotate-[-12deg] text-red-700 select-none">
                              <span className="text-[6px] font-black uppercase tracking-tighter leading-none">ADRINO FLEET</span>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span className="text-[5.5px] font-bold uppercase tracking-tightest leading-none">VERIFIED SEAL</span>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-slate-200 pt-1 text-[9.5px] leading-tight space-y-0.5">
                          <p className="font-bold text-slate-900">
                            {effectiveLang === 'gu' ? 'અધિકૃત પ્રતિનિધિ: ' : 'Authorized Rep: '}
                            <span className="font-black text-slate-950">{settings.ownerName || 'કરણ કુમાર (Karan Kumar)'}</span>
                          </p>
                          <p className="text-slate-600">
                            {effectiveLang === 'gu' ? 'તારીખ: ' : 'Date: '}
                            <span className="font-medium text-slate-900">{formatContractDate(contract.startDate, effectiveLang)}</span>
                          </p>
                        </div>
                      </div>

                      {/* Second Party (Lessee / Hirer) */}
                      <div className="border border-slate-300 rounded-md p-3 bg-white flex flex-col justify-between min-h-[115px]">
                        <div>
                          <p className="font-black text-slate-950 uppercase text-[10.5px]">
                            {effectiveLang === 'gu' ? 'બીજો પક્ષ (ભાડે રાખનાર / ગ્રાહક)' : 'SECOND PARTY (LESSEE / HIRER)'}
                          </p>
                          <p className="text-slate-600 text-[10px]">
                            {contract.clientCompany || contract.clientName} {effectiveLang === 'gu' ? 'વતી' : 'for and on behalf'}
                          </p>
                        </div>

                        {/* Physical signing line */}
                        <div className="h-9 flex items-end justify-start my-1">
                          <div className="w-full border-b border-dashed border-slate-400" />
                        </div>

                        <div className="border-t border-slate-200 pt-1 text-[9.5px] leading-tight space-y-0.5">
                          <p className="font-bold text-slate-900">
                            {effectiveLang === 'gu' ? 'અધિકૃત સહી કરનાર અને સિક્કો: ____________________' : 'Authorized Signatory & Seal: ____________________'}
                          </p>
                          <p className="text-slate-600">
                            {effectiveLang === 'gu' ? 'તારીખ: ____________________' : 'Date: ____________________'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* OPTIONAL WITNESSES SECTION */}
                    {showWitnesses && (
                      <div className="border border-slate-200 rounded p-2 bg-slate-50/60 mb-2 text-[9px] text-slate-700">
                        <div className="font-bold text-slate-900 uppercase text-[9.5px] mb-1">
                          {effectiveLang === 'gu' ? 'સાક્ષીઓની સહી (WITNESSES OF BILATERAL EXECUTION):' : 'WITNESSES OF BILATERAL EXECUTION:'}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p>૧. સાક્ષીનું નામ: _______________________</p>
                            <p className="mt-1">સહી: __________________ મો.: _______________</p>
                          </div>
                          <div>
                            <p>૨. સાક્ષીનું નામ: _______________________</p>
                            <p className="mt-1">સહી: __________________ મો.: _______________</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Legal Notice Note */}
                    <div className="text-center text-[8.5px] text-slate-500 italic mt-0.5">
                      * {effectiveLang === 'gu'
                        ? 'આ દસ્તાવેજ ADRINO ERP સિસ્ટમ દ્વારા અધિકૃત રીતે જનરેટ કરેલ કાનૂની ભાડા કરારનામું છે.'
                        : effectiveLang === 'hi'
                        ? 'यह दस्तावेज़ ADRINO ERP सिस्टम द्वारा अधिकृत रूप से जनरेट किया गया वैधानिक किराया अनुबंध है।'
                        : 'This document is an authenticated legally binding rental agreement generated via Adrino ERP System.'}
                    </div>
                  </div>

                  {/* PAGE 2 FOOTER */}
                  <div className="pt-2 border-t border-slate-300 bg-white flex justify-between items-center text-[9px] text-slate-500 font-medium">
                    <span>
                      {settings.companyName || 'ADRINO'} | {settings.tagline || (effectiveLang === 'gu' ? 'ભારે બાંધકામ મશીનરી હાયર અને ઈન્ફ્રા લોજિસ્ટિક્સ' : 'Heavy Construction Machinery Hire & Infra Logistics')}
                    </span>
                    <span>
                      {effectiveLang === 'gu' ? 'સંદર્ભ: ' : 'Ref: '}{toLocalizedDigits(contract.contractNumber, effectiveLang)} | {effectiveLang === 'gu' ? 'પાનું 2 / 2' : 'Page 2 / 2'}
                    </span>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>

      {/* Universal Multi-Channel Share Modal */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
    </>
  );
};
