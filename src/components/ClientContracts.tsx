import React, { useState, useMemo, useEffect } from 'react';
import {
  RentalContract,
  Invoice,
  MachineAsset,
  Language,
  CompanySettings,
  InvoiceItem,
  LedgerTransaction,
} from '../types/erp';
import {
  formatCurrency,
  formatDate,
} from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import { ContractPrintModal } from './ContractPrintModal';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import {
  FileText,
  Building,
  PlusCircle,
  Printer,
  Calendar,
  X,
  CreditCard,
  Search,
  Share2,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Truck,
  Download,
  Filter,
  ArrowUpRight,
  ShieldCheck,
  Trash2,
  Receipt,
  Sparkles,
  Check,
} from 'lucide-react';

interface Props {
  contracts: RentalContract[];
  invoices: Invoice[];
  machines: MachineAsset[];
  settings: CompanySettings;
  lang: Language;
  onAddContract: (contract: RentalContract) => void;
  onUpdateContract?: (contract: RentalContract) => void;
  onDeleteContract?: (id: string) => void;
  onAddInvoice: (invoice: Invoice) => void;
  onUpdateInvoice?: (invoice: Invoice) => void;
  onDeleteInvoice?: (id: string) => void;
  onToggleInvoiceStatus?: (id: string) => void;
  onSelectInvoiceForPrint: (invoice: Invoice) => void;
  onViewReceipt?: (tx: LedgerTransaction) => void;
  onAddTransaction?: (tx: LedgerTransaction) => void;
  globalSearch: string;
  pendingAction?: { action: string; timestamp: number } | null;
}

export const ClientContracts: React.FC<Props> = ({
  contracts = [],
  invoices = [],
  machines = [],
  settings,
  lang,
  onAddContract,
  onUpdateContract,
  onDeleteContract,
  onAddInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
  onToggleInvoiceStatus,
  onSelectInvoiceForPrint,
  onViewReceipt,
  onAddTransaction,
  globalSearch = '',
  pendingAction,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'contracts' | 'invoices'>('contracts');
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedContractForPayment, setSelectedContractForPayment] = useState<RentalContract | null>(null);
  const [selectedContractForPrint, setSelectedContractForPrint] = useState<RentalContract | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [deleteContractTarget, setDeleteContractTarget] = useState<RentalContract | null>(null);
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState<Invoice | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [machineFilter, setMachineFilter] = useState('ALL');

  const activeSearch = searchQuery || globalSearch;

  const handleShareContract = (cnt: RentalContract) => {
    const mach = machines.find((m) => m.id === cnt.machineId);
    const fuelArrangementText = (cnt.fuelArrangement || 'CLIENT_PROVIDED').replace(/_/g, ' ');
    const advance = cnt.advanceReceived || cnt.totalPaidAmount || 0;
    const agreed = cnt.agreedRate || cnt.totalBilledAmount || 0;
    const outstanding = cnt.outstandingBalance ?? Math.max(0, agreed - advance);

    const formattedText = `*${settings.companyName || 'ADRINO CONSTRUCTIONS'} - RENTAL CONTRACT SUMMARY*
━━━━━━━━━━━━━━━━━━━━━━━━━━
📑 *Contract No:* ${cnt.contractNumber}
👤 *Client:* ${cnt.clientCompany || cnt.clientName}
🏗️ *Equipment:* ${mach ? `${mach.code} (${mach.name})` : 'Heavy Equipment'}
📍 *Site Location:* ${cnt.siteLocation || 'Site'}
📅 *Period:* ${formatDate(cnt.startDate)} to ${formatDate(cnt.endDate)}
━━━━━━━━━━━━━━━━━━━━━━━━━━
💰 *Agreed Rate:* ${formatCurrency(agreed)}
💵 *Advance Paid:* ${formatCurrency(advance)}
📊 *Outstanding Balance:* ${formatCurrency(outstanding)}
⛽ *Fuel Arrangement:* ${fuelArrangementText}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino Heavy Machinery Rental Fleet_`;

    setSharePayload({
      title: `Rental Agreement #${cnt.contractNumber}`,
      subtitle: `${cnt.clientCompany || cnt.clientName} • ${formatCurrency(agreed)}`,
      category: 'CONTRACT',
      referenceNo: cnt.contractNumber,
      amount: agreed,
      partyName: cnt.clientCompany || cnt.clientName,
      partyPhone: cnt.clientPhone || '919879500112',
      date: formatDate(cnt.startDate),
      formattedText,
      onPrint: () => setSelectedContractForPrint(cnt),
    });
    setIsShareModalOpen(true);
  };

  const handleShareInvoice = (inv: Invoice) => {
    const totalTax = (inv.cgstAmount || 0) + (inv.sgstAmount || 0) + (inv.igstAmount || 0);
    const formattedText = `*TAX INVOICE - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
📄 *Invoice No:* ${inv.invoiceNumber}
📅 *Date:* ${formatDate(inv.date)}
👤 *Billed To:* ${inv.clientCompany || inv.clientName}
🏗️ *Equipment:* ${inv.machineName || inv.machineCode || 'Heavy Machinery'}
📍 *Site:* ${inv.siteLocation || 'Project Site'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
💵 *Subtotal:* ${formatCurrency(inv.subTotal)}
🧾 *GST (18%):* ${formatCurrency(totalTax)}
${inv.advanceAdjusted > 0 ? `📉 *Advance Adjusted:* -${formatCurrency(inv.advanceAdjusted)}\n` : ''}💰 *NET AMOUNT DUE:* *${formatCurrency(inv.netPayable || inv.totalAmount)}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
🏦 *Bank Coordinates:*
Bank: ${settings.bankName || 'HDFC Bank'} | A/C: ${settings.bankAccountNo || '502000XXXX'} | IFSC: ${settings.bankIfsc || 'HDFC0001234'} | UPI: ${settings.upiId || 'adrino@upi'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Thank you for your business!_`;

    setSharePayload({
      title: `Tax Invoice #${inv.invoiceNumber}`,
      subtitle: `${inv.clientCompany || inv.clientName} • ${formatCurrency(inv.netPayable || inv.totalAmount)}`,
      category: 'INVOICE',
      referenceNo: inv.invoiceNumber,
      amount: inv.netPayable || inv.totalAmount,
      partyName: inv.clientCompany || inv.clientName,
      partyPhone: '919879500112',
      date: formatDate(inv.date),
      formattedText,
      onPrint: () => onSelectInvoiceForPrint(inv),
    });
    setIsShareModalOpen(true);
  };

  // Contract form state
  const [contractForm, setContractForm] = useState<Partial<RentalContract>>({
    contractNumber: `ARGO-CNT-2026-0${contracts.length + 1}`,
    clientName: '',
    clientCompany: '',
    clientGstin: '',
    clientPhone: '',
    clientAddress: 'Ahmedabad, Gujarat',
    machineId: machines[0]?.id || '',
    siteLocation: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '2026-12-31',
    billingType: 'MONTHLY_FIXED',
    agreedRate: 185000,
    minimumGuaranteedHours: 240,
    fuelArrangement: 'CLIENT_PROVIDED',
    advanceReceived: 50000,
    totalBilledAmount: 185000,
    totalPaidAmount: 50000,
    outstandingBalance: 135000,
    status: 'ACTIVE',
  });

  // Direct Invoice form state
  const [invoiceForm, setInvoiceForm] = useState<{
    invoiceNumber: string;
    date: string;
    dueDate: string;
    contractId: string;
    clientName: string;
    clientCompany: string;
    clientGstin: string;
    clientAddress: string;
    machineId: string;
    siteLocation: string;
    description: string;
    quantity: number;
    unitRate: number;
    unit: string;
    amount: number;
    gstRate: number;
    advanceAdjusted: number;
    status: 'PAID' | 'UNPAID';
  }>({
    invoiceNumber: `INV-2026-0${invoices.length + 101}`,
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    contractId: '',
    clientName: '',
    clientCompany: '',
    clientGstin: '',
    clientAddress: 'Gujarat, India',
    machineId: machines[0]?.id || '',
    siteLocation: 'Main Site',
    description: 'Machinery Hire & Operation Charges',
    quantity: 1,
    unitRate: 185000,
    unit: 'Month',
    amount: 185000,
    gstRate: 18,
    advanceAdjusted: 0,
    status: 'UNPAID',
  });

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'new_invoice') {
      setActiveSubTab('invoices');
      setIsInvoiceModalOpen(true);
    } else if (pendingAction.action === 'new_contract') {
      setActiveSubTab('contracts');
      setIsContractModalOpen(true);
    }
  }, [pendingAction]);

  // Summary KPI Metrics
  const metrics = useMemo(() => {
    const activeContracts = contracts.filter((c) => c.status === 'ACTIVE');
    const monthlyRunRate = activeContracts.reduce((sum, c) => sum + (c.agreedRate || 0), 0);
    const totalContractOutstanding = contracts.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);
    const totalContractAdvances = contracts.reduce((sum, c) => sum + (c.advanceReceived || 0), 0);

    const totalInvoiced = invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
    const totalUnpaidInvoices = invoices
      .filter((inv) => (inv.status || '').toUpperCase() !== 'PAID')
      .reduce((sum, inv) => sum + (inv.netPayable || inv.totalAmount || 0), 0);
    const totalPaidInvoices = invoices
      .filter((inv) => (inv.status || '').toUpperCase() === 'PAID')
      .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);

    return {
      activeCount: activeContracts.length,
      monthlyRunRate,
      totalContractOutstanding,
      totalContractAdvances,
      totalInvoiced,
      totalUnpaidInvoices,
      totalPaidInvoices,
    };
  }, [contracts, invoices]);

  // Filtered Contracts
  const filteredContracts = useMemo(() => {
    return contracts.filter((cnt) => {
      if (statusFilter !== 'ALL' && cnt.status !== statusFilter) return false;
      if (machineFilter !== 'ALL' && cnt.machineId !== machineFilter) return false;

      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const num = (cnt.contractNumber || '').toLowerCase();
        const client = (cnt.clientName || '').toLowerCase();
        const comp = (cnt.clientCompany || '').toLowerCase();
        const site = (cnt.siteLocation || '').toLowerCase();
        const gstin = (cnt.clientGstin || '').toLowerCase();
        if (
          !num.includes(q) &&
          !client.includes(q) &&
          !comp.includes(q) &&
          !site.includes(q) &&
          !gstin.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [contracts, statusFilter, machineFilter, activeSearch]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const isPaid = (inv.status || '').toUpperCase() === 'PAID';
      if (statusFilter === 'PAID' && !isPaid) return false;
      if (statusFilter === 'UNPAID' && isPaid) return false;

      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const num = (inv.invoiceNumber || '').toLowerCase();
        const client = (inv.clientName || '').toLowerCase();
        const comp = (inv.clientCompany || '').toLowerCase();
        const mach = (inv.machineCode || '').toLowerCase();
        if (!num.includes(q) && !client.includes(q) && !comp.includes(q) && !mach.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [invoices, statusFilter, activeSearch]);

  const handleOpenNewContract = () => {
    setContractForm({
      contractNumber: `ARGO-CNT-2026-0${contracts.length + 1}`,
      clientName: '',
      clientCompany: '',
      clientGstin: '',
      clientPhone: '',
      clientAddress: 'Ahmedabad, Gujarat',
      machineId: machines[0]?.id || '',
      siteLocation: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '2026-12-31',
      billingType: 'MONTHLY_FIXED',
      agreedRate: 185000,
      minimumGuaranteedHours: 240,
      fuelArrangement: 'CLIENT_PROVIDED',
      advanceReceived: 50000,
      totalBilledAmount: 185000,
      totalPaidAmount: 50000,
      outstandingBalance: 135000,
      status: 'ACTIVE',
    });
    setIsContractModalOpen(true);
  };

  const handleSaveContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractForm.clientName && !contractForm.clientCompany) {
      alert('Please fill client name or company.');
      return;
    }

    const rate = Number(contractForm.agreedRate) || 0;
    const advance = Number(contractForm.advanceReceived) || 0;

    const newContract: RentalContract = {
      id: `cnt-${Date.now()}`,
      contractNumber: contractForm.contractNumber || `CNT-${Date.now()}`,
      clientName: contractForm.clientName || contractForm.clientCompany || 'Client',
      clientCompany: contractForm.clientCompany || contractForm.clientName || 'Client Company',
      clientGstin: contractForm.clientGstin || '',
      clientPhone: contractForm.clientPhone || '',
      clientAddress: contractForm.clientAddress || '',
      machineId: contractForm.machineId || machines[0]?.id,
      siteLocation: contractForm.siteLocation || 'Construction Site',
      startDate: contractForm.startDate || new Date().toISOString().split('T')[0],
      endDate: contractForm.endDate || '2026-12-31',
      billingType: contractForm.billingType || 'MONTHLY_FIXED',
      agreedRate: rate,
      minimumGuaranteedHours: Number(contractForm.minimumGuaranteedHours) || 240,
      fuelArrangement: contractForm.fuelArrangement || 'CLIENT_PROVIDED',
      paymentTermsDays: contractForm.paymentTermsDays || 0,
      paymentTermsType: contractForm.paymentTermsType || 'credit',
      advanceReceived: advance,
      totalBilledAmount: rate,
      totalPaidAmount: advance,
      outstandingBalance: Math.max(0, rate - advance),
      status: 'ACTIVE',
    };

    onAddContract(newContract);
    setIsContractModalOpen(false);
  };

  const handleOpenNewInvoice = () => {
    const firstContract = contracts[0];
    let qty = 1;
    let unit = 'Month';
    let rate = 185000;
    let desc = 'Machinery Hire Charges';
    let dueDays = 15;
    
    if (firstContract) {
      rate = firstContract.agreedRate || 185000;
      dueDays = firstContract.paymentTermsDays || 15;
      
      if (firstContract.billingType === 'HOURLY_HMR') {
        qty = firstContract.minimumGuaranteedHours || 240;
        unit = 'Hour';
        desc = `Machinery Hire Charges - Hourly Operation (Min ${qty} hrs)`;
      } else if (firstContract.billingType === 'MONTHLY_FIXED') {
        qty = 1;
        unit = 'Month';
        desc = 'Machinery Hire Charges - Monthly Fixed';
      } else if (firstContract.billingType === 'CUBIC_METER_POURED') {
        qty = 1;
        unit = 'Cubic Meter';
        desc = 'Machinery Hire Charges - Per Cubic Meter';
      }
    }

    setInvoiceForm({
      invoiceNumber: `INV-2026-0${invoices.length + 101}`,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + dueDays * 86400000).toISOString().split('T')[0],
      contractId: firstContract?.id || '',
      clientName: firstContract?.clientName || '',
      clientCompany: firstContract?.clientCompany || '',
      clientGstin: firstContract?.clientGstin || '',
      clientAddress: firstContract?.clientAddress || 'Gujarat, India',
      machineId: firstContract?.machineId || machines[0]?.id || '',
      siteLocation: firstContract?.siteLocation || 'Site',
      description: desc,
      quantity: qty,
      unitRate: rate,
      unit: unit,
      amount: qty * rate,
      gstRate: 18,
      advanceAdjusted: 0,
      status: 'UNPAID',
    });
    setIsInvoiceModalOpen(true);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.clientName && !invoiceForm.clientCompany) {
      alert('Please specify client name or company.');
      return;
    }

    const mach = machines.find((m) => m.id === invoiceForm.machineId);
    const sub = Number(invoiceForm.amount) || 0;
    const effectiveGstRate = invoiceForm.gstRate || settings?.taxInvoiceSettings?.defaultGstRate || 18;
    const gstHalfRate = effectiveGstRate / 2 / 100;
    const cgst = sub * gstHalfRate;
    const sgst = sub * gstHalfRate;
    const total = sub + cgst + sgst;
    const advance = Number(invoiceForm.advanceAdjusted) || 0;
    const rawNet = Math.max(0, total - advance);
    const net = settings?.taxInvoiceSettings?.enableAutoRoundOff !== false ? Math.round(rawNet) : rawNet;

    const upiPayString = `upi://pay?pa=${settings.upiId || 'payment@upi'}&pn=${encodeURIComponent(
      settings.companyName || 'Adrino Constructions'
    )}&am=${net}&cu=INR&tn=Inv-${invoiceForm.invoiceNumber}`;

    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceForm.invoiceNumber || `INV-${Date.now()}`,
      date: invoiceForm.date || new Date().toISOString().split('T')[0],
      dueDate: invoiceForm.dueDate,
      contractId: invoiceForm.contractId || undefined,
      clientName: invoiceForm.clientName || invoiceForm.clientCompany || 'Client Debtor',
      clientCompany: invoiceForm.clientCompany || invoiceForm.clientName,
      clientGstin: invoiceForm.clientGstin,
      clientAddress: invoiceForm.clientAddress,
      machineName: mach ? mach.name : 'Heavy Machinery Rental',
      machineCode: mach ? mach.code : 'ARGO-4000',
      siteLocation: invoiceForm.siteLocation,
      items: [
        {
          id: `item-${Date.now()}`,
          description: invoiceForm.description || 'Machinery Hire Charges',
          sacCode: settings?.taxInvoiceSettings?.defaultSacCode || '997312',
          quantity: Number(invoiceForm.quantity) || 1,
          unit: invoiceForm.unit || 'Month',
          unitRate: Number(invoiceForm.unitRate) || sub,
          amount: sub,
        },
      ],
      subTotal: sub,
      gstType: 'CGST_SGST',
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: 0,
      totalAmount: total,
      advanceAdjusted: advance,
      netPayable: net,
      status: invoiceForm.status || 'UNPAID',
      upiPaymentQrString: upiPayString,
    };

    onAddInvoice(newInv);
    setIsInvoiceModalOpen(false);
    setActiveSubTab('invoices');
    onSelectInvoiceForPrint(newInv);
  };

  const handleCreateInvoiceFromContract = (cnt: RentalContract) => {
    const mach = machines.find((m) => m.id === cnt.machineId);
    const sub = cnt.agreedRate || 0;
    const cgst = sub * 0.09;
    const sgst = sub * 0.09;
    const total = sub + cgst + sgst;
    const advance = cnt.advanceReceived || 0;
    const net = Math.max(0, total - advance);

    const upiPayString = `upi://pay?pa=${settings.upiId || 'payment@upi'}&pn=${encodeURIComponent(
      settings.companyName || 'Adrino Constructions'
    )}&am=${net}&cu=INR&tn=Inv-${cnt.contractNumber}`;

    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-0${invoices.length + 101}`,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      contractId: cnt.id,
      clientName: cnt.clientName || cnt.clientCompany || 'Client Debtor',
      clientCompany: cnt.clientCompany || cnt.clientName,
      clientGstin: cnt.clientGstin || '',
      clientAddress: cnt.clientAddress || '',
      machineName: mach ? mach.name : 'Heavy Machinery Rental',
      machineCode: mach ? mach.code : 'ARGO-4000',
      siteLocation: cnt.siteLocation || 'Site',
      items: [
        {
          id: `item-${Date.now()}`,
          description: `Machinery Hire Charges - ${cnt.billingType === 'MONTHLY_FIXED' ? 'Monthly Deployment' : 'Hourly Operation'}`,
          sacCode: settings?.taxInvoiceSettings?.defaultSacCode || '997312',
          quantity: 1,
          unit: 'Month',
          unitRate: sub,
          amount: sub,
        },
      ],
      subTotal: sub,
      gstType: 'CGST_SGST',
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: 0,
      totalAmount: total,
      advanceAdjusted: advance,
      netPayable: net,
      status: 'UNPAID',
      upiPaymentQrString: upiPayString,
    };

    onAddInvoice(newInv);
    setActiveSubTab('invoices');
    onSelectInvoiceForPrint(newInv);
  };

  const handleGenerateAllInvoices = () => {
    const eligibleContracts = contracts.filter((c) => c.status === 'ACTIVE' || c.status === 'COMPLETED');
    if (eligibleContracts.length === 0) {
      alert('No contracts available to generate invoices.');
      return;
    }

    let createdCount = 0;
    eligibleContracts.forEach((cnt, idx) => {
      const mach = machines.find((m) => m.id === cnt.machineId);
      const sub = cnt.agreedRate || 100000;
      const cgst = Math.round(sub * 0.09);
      const sgst = Math.round(sub * 0.09);
      const total = sub + cgst + sgst;
      const advance = cnt.advanceReceived || cnt.totalPaidAmount || 0;
      const net = Math.max(0, total - advance);

      const upiPayString = `upi://pay?pa=${settings.upiId || 'payment@upi'}&pn=${encodeURIComponent(
        settings.companyName || 'Adrino Constructions'
      )}&am=${net}&cu=INR&tn=Inv-${cnt.contractNumber}`;

      const newInv: Invoice = {
        id: `inv-${Date.now()}-${idx}`,
        invoiceNumber: `INV-2026-${String(invoices.length + 101 + idx).padStart(4, '0')}`,
        date: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        contractId: cnt.id,
        clientName: cnt.clientName || cnt.clientCompany || 'Client Debtor',
        clientCompany: cnt.clientCompany || cnt.clientName,
        clientGstin: cnt.clientGstin || '',
        clientAddress: cnt.clientAddress || '',
        machineName: mach ? mach.name : 'Heavy Machinery Rental',
        machineCode: mach ? mach.code : 'ARGO-4000',
        siteLocation: cnt.siteLocation || 'Site',
        items: [
          {
            id: `item-${Date.now()}-${idx}`,
            description: `Machinery Hire Charges - ${cnt.billingType === 'MONTHLY_FIXED' ? 'Monthly Deployment' : 'Hourly Operation'}`,
            sacCode: settings?.taxInvoiceSettings?.defaultSacCode || '997312',
            quantity: 1,
            unit: 'Month',
            unitRate: sub,
            amount: sub,
          },
        ],
        subTotal: sub,
        gstType: 'CGST_SGST',
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: 0,
        totalAmount: total,
        advanceAdjusted: advance,
        netPayable: net,
        status: net === 0 ? 'PAID' : 'UNPAID',
        upiPaymentQrString: upiPayString,
      };

      onAddInvoice(newInv);
      createdCount++;
    });

    setActiveSubTab('invoices');
  };

  const handleGenerateContractReceipt = (cnt: RentalContract) => {
    const mach = machines.find((m) => m.id === cnt.machineId);
    const paidAmt = cnt.totalPaidAmount || cnt.advanceReceived || cnt.agreedRate || 50000;
    const rcptTx: LedgerTransaction = {
      id: `tx-cnt-adv-${cnt.id}-${Date.now()}`,
      serialRef: `RCPT-${cnt.contractNumber.replace(/\D/g, '').slice(-4) || Date.now().toString().slice(-4)}`,
      date: cnt.startDate || new Date().toISOString().split('T')[0],
      type: 'INCOME',
      category: 'Client Rental Payment',
      partyName: cnt.clientCompany || cnt.clientName,
      partyType: 'client',
      partyId: cnt.id,
      contractId: cnt.id,
      machineId: cnt.machineId,
      amount: paidAmt,
      paymentMode: 'Bank Transfer (NEFT/RTGS)',
      referenceNo: `ADV-${cnt.contractNumber}`,
      narration: `Payment received for contract ${cnt.contractNumber} (${mach?.code || 'Equipment'} at ${cnt.siteLocation || 'Site'}).`,
      isVerified: true,
    };

    if (onViewReceipt) {
      onViewReceipt(rcptTx);
    }
  };

  const handleGenerateInvoiceReceipt = (inv: Invoice) => {
    const rcptTx: LedgerTransaction = {
      id: `tx-inv-rcpt-${inv.id}-${Date.now()}`,
      serialRef: `RCPT-${inv.invoiceNumber.replace(/\D/g, '').slice(-4) || Date.now().toString().slice(-4)}`,
      date: inv.date || new Date().toISOString().split('T')[0],
      type: 'INCOME',
      category: 'Client Rental Payment',
      partyName: inv.clientCompany || inv.clientName,
      partyType: 'client',
      partyId: inv.contractId,
      contractId: inv.contractId,
      amount: inv.totalAmount,
      paymentMode: 'Bank Transfer (NEFT/RTGS)',
      referenceNo: inv.invoiceNumber,
      narration: `Full settlement receipt for Tax Invoice #${inv.invoiceNumber} (${inv.clientCompany || inv.clientName}).`,
      isVerified: true,
    };

    if (onViewReceipt) {
      onViewReceipt(rcptTx);
    }
  };

  const handleRecordContractPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContractForPayment || !paymentAmount) return;

    const mach = machines.find((m) => m.id === selectedContractForPayment.machineId);
    const currentPaid = selectedContractForPayment.totalPaidAmount || selectedContractForPayment.advanceReceived || 0;
    const newPaid = currentPaid + paymentAmount;
    const newOutstanding = Math.max(0, (selectedContractForPayment.totalBilledAmount || selectedContractForPayment.agreedRate) - newPaid);

    if (onUpdateContract) {
      onUpdateContract({
        ...selectedContractForPayment,
        totalPaidAmount: newPaid,
        advanceReceived: newPaid,
        outstandingBalance: newOutstanding,
        status: newOutstanding === 0 ? 'COMPLETED' : selectedContractForPayment.status,
      });
    }

    const rcptTx: LedgerTransaction = {
      id: `tx-cnt-pay-${Date.now()}`,
      serialRef: `RCPT-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().split('T')[0],
      type: 'INCOME',
      category: 'Client Rental Payment',
      partyName: selectedContractForPayment.clientCompany || selectedContractForPayment.clientName,
      partyType: 'client',
      partyId: selectedContractForPayment.id,
      contractId: selectedContractForPayment.id,
      machineId: selectedContractForPayment.machineId,
      amount: paymentAmount,
      paymentMode: 'Bank Transfer (NEFT/RTGS)',
      narration: `Rental installment received for ${selectedContractForPayment.contractNumber} (${mach?.code || 'Equipment'}).`,
      isVerified: true,
    };

    if (onAddTransaction) {
      onAddTransaction(rcptTx);
    }

    if (onViewReceipt) {
      onViewReceipt(rcptTx);
    }

    setIsPaymentModalOpen(false);
    setSelectedContractForPayment(null);
    setPaymentAmount(0);
  };

  const handleExportCSV = () => {
    if (activeSubTab === 'contracts') {
      const headers = [
        'Contract Number',
        'Client / Company',
        'Machine Code',
        'Billing Type',
        'Agreed Rate',
        'Advance Paid',
        'Outstanding Balance',
        'Start Date',
        'End Date',
        'Site Location',
        'Fuel Arrangement',
        'Status',
      ];
      const rows = filteredContracts.map((c) => {
        const m = machines.find((mach) => mach.id === c.machineId);
        return [
          c.contractNumber,
          `"${(c.clientCompany || c.clientName).replace(/"/g, '""')}"`,
          m?.code || '',
          c.billingType,
          c.agreedRate,
          c.advanceReceived,
          c.outstandingBalance,
          c.startDate,
          c.endDate,
          `"${(c.siteLocation || '').replace(/"/g, '""')}"`,
          c.fuelArrangement,
          c.status,
        ];
      });
      const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const link = document.createElement('a');
      link.href = encodeURI(csv);
      link.download = `argo_contracts_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
    } else {
      const headers = [
        'Invoice Number',
        'Date',
        'Client',
        'Machine',
        'Subtotal',
        'CGST',
        'SGST',
        'Total Amount',
        'Advance Adjusted',
        'Net Payable',
        'Status',
      ];
      const rows = filteredInvoices.map((inv) => [
        inv.invoiceNumber,
        inv.date,
        `"${(inv.clientCompany || inv.clientName).replace(/"/g, '""')}"`,
        inv.machineCode || '',
        inv.subTotal,
        inv.cgstAmount || 0,
        inv.sgstAmount || 0,
        inv.totalAmount,
        inv.advanceAdjusted || 0,
        inv.netPayable,
        inv.status,
      ]);
      const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const link = document.createElement('a');
      link.href = encodeURI(csv);
      link.download = `argo_invoices_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
    }
  };

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: CLIENT CONTRACTS & RECEIVABLES (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-pink-500 via-rose-500 to-rose-600 p-6 sm:p-7 text-white shadow-xl shadow-rose-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Building className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-rose-100">
            {lang === 'gu' ? 'ક્લાયન્ટ કોન્ટ્રાક્ટ્સ અને રેવેન્યૂ ટેલિમેટ્રી' : lang === 'hi' ? 'क्लाइंट अनुबंध और राजस्व टेलीमेट्री' : 'Client Contracts & Revenue Telemetry'}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {formatCurrency(metrics.totalInvoiced)}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {metrics.activeCount} {lang === 'gu' ? 'સક્રિય કોન્ટ્રાક્ટ્સ' : lang === 'hi' ? 'सक्रिय अनुबंध' : 'Active Contracts'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-rose-100 uppercase font-black">{lang === 'gu' ? 'માસિક રન-રેટ' : lang === 'hi' ? 'मासिक रन-रेट' : 'Monthly Run-Rate'}</p>
              <p className="text-base font-bold font-mono text-white">{formatCurrency(metrics.monthlyRunRate)}</p>
            </div>
            <div>
              <p className="text-[10px] text-rose-100 uppercase font-black">{lang === 'gu' ? 'બાકી દેવાદારો' : lang === 'hi' ? 'लंबित देनदार' : 'Pending Debtors'}</p>
              <p className="text-base font-bold font-mono text-amber-200">{formatCurrency(metrics.totalContractOutstanding)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex flex-wrap items-center gap-2 justify-start sm:justify-end">
              <button
                onClick={handleGenerateAllInvoices}
                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold transition active:scale-95 shadow-md border border-purple-400/30"
                title="Auto-generate GST Invoices for all active contracts"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'gu' ? 'ઇન્વોઇસ બનાવો' : lang === 'hi' ? 'इनवॉइस बनाएं' : 'Generate Invoices'}</span>
              </button>
              <button
                onClick={handleOpenNewContract}
                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950/80 hover:bg-black text-white text-xs font-bold transition active:scale-95 border border-white/20 shadow-sm"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{lang === 'gu' ? '+ કોન્ટ્રાક્ટ' : lang === 'hi' ? '+ अनुबंध' : '+ Contract'}</span>
              </button>
              <button
                onClick={handleOpenNewInvoice}
                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition active:scale-95 shadow-md border border-orange-400/30"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{lang === 'gu' ? '+ ઇન્વોઇસ' : lang === 'hi' ? '+ इनवॉइस' : '+ Invoice'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB TABS & CONTROLS PILL BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
        {/* Sub Navigation */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveSubTab('contracts')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeSubTab === 'contracts'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'કોન્ટ્રાક્ટ્સ' : lang === 'hi' ? 'अनुबंध' : 'Contracts'} ({contracts.length})</span>
          </button>
          <button
            onClick={() => setActiveSubTab('invoices')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeSubTab === 'invoices'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'GST ઇન્વોઇસ' : lang === 'hi' ? 'GST इनवॉइस' : 'GST Invoices'} ({invoices.length})</span>
          </button>
          <button
            onClick={handleGenerateAllInvoices}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-purple-900/60 hover:bg-purple-900 text-purple-200 border border-purple-700/50 transition shrink-0"
            title="Batch generate invoices for all contracts"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'બધા ઇન્વોઇસ બનાવો' : lang === 'hi' ? 'सभी इनवॉइस बनाएं' : 'Batch All Invoices'}</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'gu' ? 'કોન્ટ્રાક્ટ્સ / ગ્રાહકો શોધો...' : lang === 'hi' ? 'अनुबंध / ग्राहक खोजें...' : 'Search contracts / clients...'}
              className="bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-500 w-36 sm:w-48"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500 font-medium"
          >
            <option value="ALL">{lang === 'gu' ? 'બધા સ્ટેટસ' : lang === 'hi' ? 'सभी स्थितियाँ' : 'All Statuses'}</option>
            {activeSubTab === 'contracts' ? (
              <>
                <option value="ACTIVE">{lang === 'gu' ? 'સક્રિય' : lang === 'hi' ? 'सक्रिय' : 'Active'}</option>
                <option value="COMPLETED">{lang === 'gu' ? 'પૂર્ણ' : lang === 'hi' ? 'पूर्ण' : 'Completed'}</option>
                <option value="TERMINATED">{lang === 'gu' ? 'રદ કરાયેલ' : lang === 'hi' ? 'रद्द' : 'Terminated'}</option>
              </>
            ) : (
              <>
                <option value="PAID">{lang === 'gu' ? 'ચૂકવેલ' : lang === 'hi' ? 'भुगतान किया गया' : 'Paid'}</option>
                <option value="UNPAID">{lang === 'gu' ? 'બાકી' : lang === 'hi' ? 'अदत्त' : 'Unpaid'}</option>
              </>
            )}
          </select>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
            title="Export CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition hidden sm:flex"
            title="Print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* 3. Contracts Sub-View */}
      {activeSubTab === 'contracts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredContracts.length === 0 ? (
            <div className="col-span-full rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400">
              <Building className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="font-semibold text-sm text-slate-600 dark:text-slate-300">{lang === 'gu' ? 'કોઈ ભાડા કરાર મળ્યા નથી' : lang === 'hi' ? 'कोई किराया अनुबंध नहीं मिला' : 'No rental contracts found'}</p>
              <p className="text-xs text-slate-400 mt-1">
                {lang === 'gu' ? 'નવો કરાર બનાવવા માટે "New Agreement" પર ક્લિક કરો.' : lang === 'hi' ? 'नया अनुबंध बनाने के लिए "New Agreement" पर क्लिक करें।' : 'Click "New Agreement" to register a machine deployment contract.'}
              </p>
            </div>
          ) : (
            filteredContracts.map((cnt) => {
              const mach = machines.find((m) => m.id === cnt.machineId);
              let rawFuel = (cnt.fuelArrangement || 'CLIENT_PROVIDED');
              const fuelArrangementText = lang === 'gu' 
                ? (rawFuel === 'CLIENT_PROVIDED' ? 'ગ્રાહક દ્વારા' : rawFuel === 'OWNER_PROVIDED' ? 'માલિક દ્વારા' : rawFuel.replace(/_/g, ' '))
                : lang === 'hi'
                ? (rawFuel === 'CLIENT_PROVIDED' ? 'ग्राहक द्वारा' : rawFuel === 'OWNER_PROVIDED' ? 'मालिक द्वारा' : rawFuel.replace(/_/g, ' '))
                : rawFuel.replace(/_/g, ' ');
              const advance = cnt.advanceReceived || cnt.totalPaidAmount || 0;
              const agreed = cnt.agreedRate || cnt.totalBilledAmount || 0;
              const outstanding = cnt.outstandingBalance ?? Math.max(0, agreed - advance);
              const percentPaid = agreed > 0 ? Math.min(100, Math.round((advance / agreed) * 100)) : 0;

              return (
                <div
                  key={cnt.id}
                  className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition text-slate-800 dark:text-white"
                >
                  <div className="space-y-3.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/40">
                            {cnt.contractNumber}
                          </span>
                          <span
                            className={`text-[10px] px-2.5 py-1 rounded-md font-black uppercase tracking-wider shadow-sm border-0 ${
                              cnt.status === 'ACTIVE'
                                ? 'bg-emerald-600 text-white'
                                : cnt.status === 'COMPLETED'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-700 text-white'
                            }`}
                          >
                            {lang === 'gu' ? (cnt.status === 'ACTIVE' ? 'સક્રિય' : cnt.status === 'COMPLETED' ? 'પૂર્ણ' : cnt.status === 'TERMINATED' ? 'રદ કરાયેલ' : cnt.status) : lang === 'hi' ? (cnt.status === 'ACTIVE' ? 'सक्रिय' : cnt.status === 'COMPLETED' ? 'पूर्ण' : cnt.status === 'TERMINATED' ? 'रद्द' : cnt.status) : cnt.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2 leading-snug">
                          {cnt.clientCompany || cnt.clientName}
                        </h3>
                        {cnt.clientGstin && (
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">GSTIN: {cnt.clientGstin}</p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{cnt.clientAddress || 'Gujarat Site'}</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setSelectedContractForPrint(cnt)}
                          className="p-1.5 rounded-xl text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800 transition"
                          title="Print Rental Contract Agreement"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleShareContract(cnt)}
                          className="p-1.5 rounded-xl text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                          title="Share Contract Options"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        {onDeleteContract && (
                          <button
                            onClick={() => {
                              setDeleteContractTarget(cnt);
                            }}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 transition"
                            title="Delete Contract"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Financial Terms Card */}
                    <div className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/60 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                          {lang === 'gu' ? 'બિલિંગ શરતો' : lang === 'hi' ? 'बिलिंग शर्तें' : 'Billing Terms'}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {cnt.billingType === 'MONTHLY_FIXED' 
                            ? (lang === 'gu' ? 'માસિક ફિક્સ' : lang === 'hi' ? 'मासिक फिक्स' : 'Monthly Fixed') 
                            : (lang === 'gu' ? 'કલાક દીઠ દર' : lang === 'hi' ? 'प्रति घंटे की दर' : 'Hourly Rate')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                          {lang === 'gu' ? 'સંમત દર' : lang === 'hi' ? 'सहमति दर' : 'Agreed Rate'}
                        </span>
                        <span className="font-mono font-bold text-orange-500">
                          {formatCurrency(agreed)}
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-sans ml-1">
                            {cnt.billingType === 'MONTHLY_FIXED' ? '/ mo' : cnt.billingType === 'HOURLY_HMR' ? '/ hr' : '/ m³'}
                          </span>
                        </span>
                        {cnt.billingType === 'HOURLY_HMR' && cnt.minimumGuaranteedHours && (
                          <div className="text-[9px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                            Min {cnt.minimumGuaranteedHours} hrs
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Site & Equipment */}
                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'મશીનરી:' : lang === 'hi' ? 'मशीनरी:' : 'Equipment:'}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {mach ? `${mach.code} - ${mach.name}` : 'ARGO-4000'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'સાઇટનું સ્થાન:' : lang === 'hi' ? 'साइट स्थान:' : 'Site Location:'}</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                          {cnt.siteLocation || 'Highway Project'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'ઇંધણ મોડ:' : lang === 'hi' ? 'ईंधन मोड:' : 'Fuel Mode:'}</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200 capitalize">
                          {fuelArrangementText}
                        </span>
                      </div>
                    </div>

                    {/* Progress & Balances */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-emerald-700 dark:text-emerald-400">{lang === 'gu' ? 'એડવાન્સ: ' : lang === 'hi' ? 'अग्रिम: ' : 'Advance: '}{formatCurrency(advance)}</span>
                        <span className="text-rose-700 dark:text-rose-400">{lang === 'gu' ? 'બાકી: ' : lang === 'hi' ? 'बकाया: ' : 'Outstanding: '}{formatCurrency(outstanding)}</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200 dark:border-slate-700">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${percentPaid}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{lang === 'gu' ? 'શરૂઆત: ' : lang === 'hi' ? 'प्रारंभ: ' : 'Start: '}{formatDate(cnt.startDate)}</span>
                      <span>{lang === 'gu' ? 'અંત: ' : lang === 'hi' ? 'अंत: ' : 'End: '}{formatDate(cnt.endDate)}</span>
                    </div>

                    {/* Responsive High-Contrast Action Buttons (2x2 on Mobile, 4-in-a-row on Desktop) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
                      {/* 1. Payment Receipt (Green) */}
                      <button
                        onClick={() => handleGenerateContractReceipt(cnt)}
                        className="min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold transition shadow-sm active:scale-95"
                        title="Generate & Save Official Payment Receipt PDF"
                      >
                        <Receipt className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'gu' ? 'રસીદ' : lang === 'hi' ? 'रसीद' : 'Receipt'}</span>
                      </button>

                      {/* 2. Hire Agreement (Blue - distinct from Orange Invoice) */}
                      <button
                        onClick={() => setSelectedContractForPrint(cnt)}
                        className="min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition shadow-sm active:scale-95"
                        title="Print / View Machinery Hire Contract Agreement"
                      >
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'gu' ? 'કરાર' : lang === 'hi' ? 'अनुबंध' : 'Agreement'}</span>
                      </button>

                      {/* 3. Record Payment (Dark Slate) */}
                      <button
                        onClick={() => {
                          setSelectedContractForPayment(cnt);
                          setPaymentAmount(outstanding > 0 ? outstanding : 50000);
                          setIsPaymentModalOpen(true);
                        }}
                        className="min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 active:bg-slate-950 text-white text-xs font-bold transition shadow-sm active:scale-95"
                        title="Record Payment / Settle Balance"
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'gu' ? 'ચૂકવણી' : lang === 'hi' ? 'भुगतान' : 'Payment'}</span>
                      </button>

                      {/* 4. GST Invoice Generator (Orange) */}
                      <button
                        onClick={() => handleCreateInvoiceFromContract(cnt)}
                        className="min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs font-bold transition shadow-md shadow-orange-500/20 active:scale-95"
                        title="Generate Official GST Tax Invoice"
                      >
                        <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{lang === 'gu' ? '+ GST ઇન્વોઇસ' : lang === 'hi' ? '+ GST इनवॉइस' : '+ GST Inv'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4. Invoices Sub-View & Mobile Cards */}
      {activeSubTab === 'invoices' && (
        <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-4 bg-slate-900 dark:bg-black text-white flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-200">
              {lang === 'gu' ? 'GST ટેક્સ ઇન્વોઇસ રજિસ્ટર' : lang === 'hi' ? 'GST टैक्स इनवॉइस रजिस्टर' : 'GST Tax Invoices Register'} ({filteredInvoices.length})
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">
              {lang === 'gu' ? 'આઉટપુટ GST (18%) સ્વતઃ ગણતરી' : lang === 'hi' ? 'आउटपुट GST (18%) स्वतः गणना' : 'Output GST (18%) Auto-Calculated'}
            </span>
          </div>

          {/* Mobile Invoices Card List (Universal Mobile App) */}
          <div className="space-y-3 p-2.5">
            {filteredInvoices.length === 0 ? (
              <div className="py-10 text-center text-slate-400 font-medium px-4">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs">{lang === 'gu' ? 'વર્તમાન માપદંડો માટે કોઈ ઇન્વોઇસ મળ્યાં નથી.' : lang === 'hi' ? 'वर्तमान मानदंडों के लिए कोई चालान नहीं मिला।' : 'No invoices found for the current criteria.'}</p>
              </div>
            ) : (
              filteredInvoices.map((inv) => {
                const isPaid = (inv.status || '').toUpperCase() === 'PAID';
                const totalTax = (inv.cgstAmount || 0) + (inv.sgstAmount || 0) + (inv.igstAmount || 0);

                return (
                  <div
                    key={inv.id}
                    className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 space-y-3 shadow-sm text-slate-800 dark:text-slate-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-black text-xs text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-800 px-2.5 py-1 rounded-md">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{formatDate(inv.date)}</span>
                      </div>
                      
                      {/* High-Contrast Outdoor Sunlight Status Badge with 44px Touch Target */}
                      <button
                        onClick={() => {
                          if (onToggleInvoiceStatus) {
                            onToggleInvoiceStatus(inv.id);
                          }
                        }}
                        className={`min-h-[44px] px-3.5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-sm border-0 transition active:scale-95 flex items-center justify-center ${
                          isPaid
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                        title="Click to toggle Payment Status (PAID / UNPAID)"
                      >
                        {isPaid ? 'PAID ✓' : 'UNPAID ✕'}
                      </button>
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {inv.clientCompany || inv.clientName}
                      </h4>
                      {inv.siteLocation && (
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Site Location: {inv.siteLocation}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Subtotal + GST (18%)</span>
                        <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300">
                          {formatCurrency(inv.subTotal)} + {formatCurrency(totalTax)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Invoice</span>
                        <span className="text-base font-mono font-black text-slate-900 dark:text-white">
                          {formatCurrency(inv.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-mono font-extrabold text-xs rounded-lg">
                          {inv.machineCode || 'ARGO'}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          Due: {formatDate(inv.dueDate || inv.date)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 sm:flex sm:items-center sm:justify-end gap-1.5 w-full">
                        <button
                          onClick={() => handleGenerateInvoiceReceipt(inv)}
                          className="min-h-[40px] px-2.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
                          title="Generate & Save Payment Receipt PDF"
                        >
                          <Receipt className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'gu' ? 'રસીદ' : lang === 'hi' ? 'रसीद' : 'Receipt'}</span>
                        </button>
                        <button
                          onClick={() => handleShareInvoice(inv)}
                          className="min-h-[40px] px-2.5 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
                          title="Share Invoice Options"
                        >
                          <Share2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Share</span>
                        </button>
                        <button
                          onClick={() => onSelectInvoiceForPrint(inv)}
                          className="min-h-[40px] px-2.5 py-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
                          title="Print / View Tax Invoice (Save PDF)"
                        >
                          <Printer className="w-3.5 h-3.5 shrink-0" />
                          <span>PDF</span>
                        </button>
                        {onDeleteInvoice && (
                          <button
                            onClick={() => {
                              setDeleteInvoiceTarget(inv);
                            }}
                            className="col-span-3 sm:col-span-1 min-h-[38px] flex items-center justify-center p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 transition hover:bg-rose-100 active:scale-95 text-xs font-bold"
                            title="Delete Invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5 sm:mr-0 mr-1" />
                            <span className="sm:hidden">Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (hidden in mobile layout) */}
          <div className="hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-3">Machine</th>
                  <th className="py-3 px-3 text-right">Taxable Subtotal</th>
                  <th className="py-3 px-3 text-right">GST (18%)</th>
                  <th className="py-3 px-4 text-right">Total Invoice (₹)</th>
                  <th className="py-3 px-3 text-center">Payment Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      {lang === 'gu' ? 'કોઈ ઇન્વોઇસ મળ્યાં નથી. ઇન્વોઇસ બનાવવા માટે "New Tax Invoice" પર ક્લિક કરો.' : lang === 'hi' ? 'कोई चालान नहीं मिला। चालान उत्पन्न करने के लिए "New Tax Invoice" पर क्लिक करें।' : 'No invoices found for the current criteria. Click "New Tax Invoice" to generate an invoice.'}
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const isPaid = (inv.status || '').toUpperCase() === 'PAID';
                    const totalTax = (inv.cgstAmount || 0) + (inv.sgstAmount || 0) + (inv.igstAmount || 0);

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-orange-500 whitespace-nowrap">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-600 font-medium">
                          {formatDate(inv.date)}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 truncate max-w-[200px]">
                            {inv.clientCompany || inv.clientName}
                          </p>
                          {inv.siteLocation && (
                            <p className="text-[10px] text-slate-500 truncate max-w-[200px]">
                              Site: {inv.siteLocation}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-semibold">
                            {inv.machineCode || 'ARGO'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-right text-slate-800">
                          {formatCurrency(inv.subTotal)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-right text-slate-600">
                          {formatCurrency(totalTax)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-right text-slate-900 text-xs">
                          {formatCurrency(inv.totalAmount)}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => {
                              if (onToggleInvoiceStatus) {
                                onToggleInvoiceStatus(inv.id);
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                            title="Click to toggle Paid / Unpaid"
                          >
                            {isPaid ? 'PAID' : 'UNPAID'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleGenerateInvoiceReceipt(inv)}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition"
                              title="Generate & Save Payment Receipt (PDF)"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleShareInvoice(inv)}
                              className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition"
                              title="Share Invoice Options"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onSelectInvoiceForPrint(inv)}
                              className="p-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg transition"
                              title="Print / View Tax Invoice (PDF / Slip)"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {onDeleteInvoice && (
                              <button
                                onClick={() => {
                                  setDeleteInvoiceTarget(inv);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                                title="Delete Invoice"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Modal: Create Rental Contract Agreement */}
      {isContractModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  Create Rental Contract Agreement
                </h3>
              </div>
              <button
                onClick={() => setIsContractModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="p-6 space-y-4 text-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contract Reference Number
                  </label>
                  <input
                    type="text"
                    required
                    value={contractForm.contractNumber}
                    onChange={(e) => setContractForm({ ...contractForm, contractNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-orange-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Company / Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shapoorji Pallonji EPC Ltd"
                    value={contractForm.clientCompany}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        clientCompany: e.target.value,
                        clientName: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client GSTIN
                  </label>
                  <input
                    type="text"
                    placeholder="24ABCDE1234F1Z5"
                    value={contractForm.clientGstin}
                    onChange={(e) => setContractForm({ ...contractForm, clientGstin: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Phone / Contact
                  </label>
                  <input
                    type="text"
                    placeholder="9876543210"
                    value={contractForm.clientPhone}
                    onChange={(e) => setContractForm({ ...contractForm, clientPhone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Equipment
                  </label>
                  <select
                    value={contractForm.machineId}
                    onChange={(e) => setContractForm({ ...contractForm, machineId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-bold"
                  >
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Billing Type
                  </label>
                  <select
                    value={contractForm.billingType}
                    onChange={(e) => setContractForm({ ...contractForm, billingType: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="MONTHLY_FIXED">Monthly Fixed</option>
                    <option value="HOURLY_HMR">Hourly (HMR)</option>
                    <option value="CUBIC_METER_POURED">Cubic Meter (m³)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                    {contractForm.billingType === 'MONTHLY_FIXED' ? 'Rate (₹ / month)' : 
                     contractForm.billingType === 'HOURLY_HMR' ? 'Rate (₹ / hour)' : 
                     'Rate (₹ / m³)'}
                  </label>
                  <input
                    type="number"
                    required
                    value={contractForm.agreedRate}
                    onChange={(e) => setContractForm({ ...contractForm, agreedRate: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
                {contractForm.billingType === 'HOURLY_HMR' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                      Min. Billing Hours
                    </label>
                    <input
                      type="number"
                      value={contractForm.minimumGuaranteedHours}
                      onChange={(e) => setContractForm({ ...contractForm, minimumGuaranteedHours: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-orange-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                      Advance Received (₹)
                    </label>
                    <input
                      type="number"
                      value={contractForm.advanceReceived}
                      onChange={(e) => setContractForm({ ...contractForm, advanceReceived: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-orange-500"
                    />
                  </div>
                )}
              </div>
              
              {contractForm.billingType === 'HOURLY_HMR' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                      Advance Received (₹)
                    </label>
                    <input
                      type="number"
                      value={contractForm.advanceReceived}
                      onChange={(e) => setContractForm({ ...contractForm, advanceReceived: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Site Location & Address
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ring Road Phase 2 Bridge Site"
                    value={contractForm.siteLocation}
                    onChange={(e) => setContractForm({ ...contractForm, siteLocation: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fuel Arrangement
                  </label>
                  <select
                    value={contractForm.fuelArrangement}
                    onChange={(e) => setContractForm({ ...contractForm, fuelArrangement: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="CLIENT_PROVIDED">Client Provided Diesel (Recommended)</option>
                    <option value="OWNER_PROVIDED">Owner Provided Diesel (Included in Hire)</option>
                    <option value="BILLED_AT_ACTUALS">Billed at Actual Consumption</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deployment Start Date
                  </label>
                  <input
                    type="date"
                    value={contractForm.startDate}
                    onChange={(e) => setContractForm({ ...contractForm, startDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contract Expiry / End Date
                  </label>
                  <input
                    type="date"
                    value={contractForm.endDate}
                    onChange={(e) => setContractForm({ ...contractForm, endDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Terms Type
                  </label>
                  <select
                    value={contractForm.paymentTermsType || 'credit'}
                    onChange={(e) => setContractForm({ ...contractForm, paymentTermsType: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="credit">Credit (Post-paid)</option>
                    <option value="advance">Advance (Pre-paid)</option>
                    <option value="immediate">Immediate / Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Credit Period (Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 30"
                    value={contractForm.paymentTermsDays || 0}
                    onChange={(e) => setContractForm({ ...contractForm, paymentTermsDays: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                    disabled={contractForm.paymentTermsType === 'advance' || contractForm.paymentTermsType === 'immediate'}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20 transition"
                >
                  Save Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Create Direct GST Tax Invoice */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  Generate GST Tax Invoice
                </h3>
              </div>
              <button
                onClick={() => setIsInvoiceModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="p-6 space-y-4 text-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice Serial Number
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceForm.invoiceNumber}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-orange-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Link with Contract (Optional)
                  </label>
                  <select
                    value={invoiceForm.contractId}
                    onChange={(e) => {
                      const cId = e.target.value;
                      const matched = contracts.find((c) => c.id === cId);
                      if (matched) {
                        let qty = 1;
                        let unit = 'Month';
                        let rate = matched.agreedRate || 185000;
                        let desc = 'Machinery Hire Charges';
                        
                        if (matched.billingType === 'HOURLY_HMR') {
                          qty = matched.minimumGuaranteedHours || 240;
                          unit = 'Hour';
                          desc = `Machinery Hire Charges - Hourly Operation (Min ${qty} hrs)`;
                        } else if (matched.billingType === 'MONTHLY_FIXED') {
                          qty = 1;
                          unit = 'Month';
                          desc = 'Machinery Hire Charges - Monthly Fixed';
                        } else if (matched.billingType === 'CUBIC_METER_POURED') {
                          qty = 1;
                          unit = 'Cubic Meter';
                          desc = 'Machinery Hire Charges - Per Cubic Meter';
                        }
                        
                        setInvoiceForm({
                          ...invoiceForm,
                          contractId: cId,
                          clientName: matched.clientName,
                          clientCompany: matched.clientCompany,
                          clientGstin: matched.clientGstin,
                          clientAddress: matched.clientAddress,
                          machineId: matched.machineId || invoiceForm.machineId,
                          siteLocation: matched.siteLocation,
                          description: desc,
                          quantity: qty,
                          unitRate: rate,
                          unit: unit,
                          amount: qty * rate,
                          dueDate: new Date(Date.now() + (matched.paymentTermsDays || 15) * 86400000).toISOString().split('T')[0]
                        });
                      } else {
                        setInvoiceForm({ ...invoiceForm, contractId: '' });
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="">-- Direct Ad-hoc Invoice --</option>
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contractNumber} - {c.clientCompany || c.clientName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Debtor / Company
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Larsen & Toubro Infra"
                    value={invoiceForm.clientCompany}
                    onChange={(e) =>
                      setInvoiceForm({
                        ...invoiceForm,
                        clientCompany: e.target.value,
                        clientName: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client GSTIN
                  </label>
                  <input
                    type="text"
                    placeholder="24AABCL1234F1Z1"
                    value={invoiceForm.clientGstin}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, clientGstin: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Equipment Deployed
                  </label>
                  <select
                    value={invoiceForm.machineId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, machineId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-semibold"
                  >
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      required
                      min="0.1"
                      step="0.1"
                      value={invoiceForm.quantity}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, quantity: Number(e.target.value), amount: Number(e.target.value) * invoiceForm.unitRate })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-orange-500"
                    />
                    <select
                      value={invoiceForm.unit}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, unit: e.target.value })}
                      className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                    >
                      <option value="Hour">Hr</option>
                      <option value="Month">Mo</option>
                      <option value="Cubic Meter">m³</option>
                      <option value="Day">Day</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rate (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={invoiceForm.unitRate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, unitRate: Number(e.target.value), amount: invoiceForm.quantity * Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Taxable Amt
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={invoiceForm.amount}
                    className="w-full bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-500 font-mono font-bold focus:outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    GST Rate
                  </label>
                  <select
                    value={invoiceForm.gstRate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, gstRate: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-bold"
                  >
                    <option value={18}>18% (CGST 9% + SGST 9%)</option>
                    <option value={12}>12% (CGST 6% + SGST 6%)</option>
                    <option value={28}>28% (CGST 14% + SGST 14%)</option>
                    <option value={0}>0% (Exempted)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={invoiceForm.date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={invoiceForm.dueDate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={invoiceForm.status}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, status: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-bold"
                  >
                    <option value="UNPAID">UNPAID (Pending)</option>
                    <option value="PAID">PAID (Received)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 block">Total Calculated GST:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatCurrency((invoiceForm.amount * invoiceForm.gstRate) / 100)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block">Grand Total Invoice Payable:</span>
                  <span className="font-mono font-bold text-orange-600 text-sm">
                    {formatCurrency(invoiceForm.amount + (invoiceForm.amount * invoiceForm.gstRate) / 100)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20 transition"
                >
                  Generate Invoice & Preview
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal: Quick Payment Settlement */}
      {isPaymentModalOpen && selectedContractForPayment && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Record Contract Receipt
              </h3>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordContractPayment} className="p-6 space-y-4 text-slate-800">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900">
                  {selectedContractForPayment.clientCompany || selectedContractForPayment.clientName}
                </p>
                <p className="text-slate-500 font-mono">
                  Contract: {selectedContractForPayment.contractNumber}
                </p>
                <p className="text-rose-600 font-semibold font-mono">
                  Current Outstanding: {formatCurrency(selectedContractForPayment.outstandingBalance || 0)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receipt Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono font-bold focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/20"
                >
                  Confirm Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Modal: Contract Agreement Print Preview */}
      <ContractPrintModal
        contract={selectedContractForPrint}
        isOpen={!!selectedContractForPrint}
        onClose={() => setSelectedContractForPrint(null)}
        settings={settings}
        machines={machines}
        lang={lang}
      />

      {/* 9. Universal Multi-Channel Share Hub */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />

      {/* 10. Delete Contract Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteContractTarget}
        title={lang === 'gu' ? 'કોન્ટ્રાક્ટ કાઢી નાખો' : lang === 'hi' ? 'अनुबंध हटाएं' : 'Delete Rental Contract'}
        itemName={deleteContractTarget ? `${deleteContractTarget.contractNumber} • ${deleteContractTarget.clientName || deleteContractTarget.clientCompany} (${deleteContractTarget.siteLocation || 'Site'})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteContractTarget && onDeleteContract) {
            onDeleteContract(deleteContractTarget.id);
            setDeleteContractTarget(null);
          }
        }}
        onClose={() => setDeleteContractTarget(null)}
      />

      {/* 11. Delete Invoice Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteInvoiceTarget}
        title={lang === 'gu' ? 'ટેક્સ ઇન્વોઇસ કાઢી નાખો' : lang === 'hi' ? 'ટૈક્સ ઇનવોઇસ हटाएं' : 'Delete Tax Invoice'}
        itemName={deleteInvoiceTarget ? `${deleteInvoiceTarget.invoiceNumber} • ${formatCurrency(deleteInvoiceTarget.netPayable || deleteInvoiceTarget.totalAmount, '₹', lang)} (${deleteInvoiceTarget.clientName || deleteInvoiceTarget.clientCompany})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteInvoiceTarget && onDeleteInvoice) {
            onDeleteInvoice(deleteInvoiceTarget.id);
            setDeleteInvoiceTarget(null);
          }
        }}
        onClose={() => setDeleteInvoiceTarget(null)}
      />
    </div>
  );
};
