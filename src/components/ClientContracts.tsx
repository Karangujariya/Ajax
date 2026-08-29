import React, { useState, useMemo } from 'react';
import {
  RentalContract,
  Invoice,
  MachineAsset,
  Language,
  CompanySettings,
  InvoiceItem,
} from '../types/erp';
import {
  formatCurrency,
  formatDate,
  createWhatsAppInvoiceLink,
} from '../utils/formatters';
import { getTranslation } from '../utils/translations';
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
  globalSearch: string;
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
  globalSearch = '',
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'contracts' | 'invoices'>('contracts');
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedContractForPayment, setSelectedContractForPayment] = useState<RentalContract | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [machineFilter, setMachineFilter] = useState('ALL');

  const activeSearch = searchQuery || globalSearch;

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
    amount: 185000,
    gstRate: 18,
    advanceAdjusted: 0,
    status: 'UNPAID',
  });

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
    setInvoiceForm({
      invoiceNumber: `INV-2026-0${invoices.length + 101}`,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      contractId: contracts[0]?.id || '',
      clientName: contracts[0]?.clientName || '',
      clientCompany: contracts[0]?.clientCompany || '',
      clientGstin: contracts[0]?.clientGstin || '',
      clientAddress: contracts[0]?.clientAddress || 'Gujarat, India',
      machineId: machines[0]?.id || '',
      siteLocation: contracts[0]?.siteLocation || 'Site',
      description: 'Machinery Hire & Operation Charges',
      amount: contracts[0]?.agreedRate || 185000,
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
    const gstHalfRate = (invoiceForm.gstRate || 18) / 2 / 100;
    const cgst = sub * gstHalfRate;
    const sgst = sub * gstHalfRate;
    const total = sub + cgst + sgst;
    const advance = Number(invoiceForm.advanceAdjusted) || 0;
    const net = Math.max(0, total - advance);

    const upiPayString = `upi://pay?pa=${settings.upiId || 'payment@upi'}&pn=${encodeURIComponent(
      settings.companyName || 'ARGO Heavy Fleet'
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
          sacCode: '997312',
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
      settings.companyName || 'ARGO Heavy Fleet'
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
          sacCode: '997312',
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

  const handleRecordContractPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContractForPayment || !paymentAmount) return;

    if (onUpdateContract) {
      const currentPaid = selectedContractForPayment.totalPaidAmount || selectedContractForPayment.advanceReceived || 0;
      const newPaid = currentPaid + paymentAmount;
      const newOutstanding = Math.max(0, (selectedContractForPayment.totalBilledAmount || selectedContractForPayment.agreedRate) - newPaid);

      onUpdateContract({
        ...selectedContractForPayment,
        totalPaidAmount: newPaid,
        advanceReceived: newPaid,
        outstandingBalance: newOutstanding,
        status: newOutstanding === 0 ? 'COMPLETED' : selectedContractForPayment.status,
      });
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
    <div className="space-y-6">
      {/* 1. Header Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Active Fleet Deployments
            </span>
            <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1.5">
            {metrics.activeCount} <span className="text-xs text-slate-400 font-sans font-normal">Active Contracts</span>
          </p>
          <span className="text-[11px] text-blue-600 font-semibold mt-0.5 block">
            {formatCurrency(metrics.monthlyRunRate)} /mo contracted
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Total Invoiced Revenue
            </span>
            <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 mt-1.5">
            {formatCurrency(metrics.totalInvoiced)}
          </p>
          <span className="text-[11px] text-slate-500 block">
            {invoices.length} GST tax invoices generated
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Advances & Collected
            </span>
            <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-indigo-600 mt-1.5">
            {formatCurrency(metrics.totalContractAdvances)}
          </p>
          <span className="text-[11px] text-slate-500 block">
            Bank transfer & cash receipts
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Pending Receivables
            </span>
            <div className="w-7 h-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-rose-600 mt-1.5">
            {formatCurrency(metrics.totalContractOutstanding)}
          </p>
          <span className="text-[11px] text-rose-500 font-semibold block">
            Outstanding from client debtors
          </span>
        </div>
      </div>

      {/* 2. Sub Tabs & Action Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Sub Navigation */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <button
              onClick={() => setActiveSubTab('contracts')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
                activeSubTab === 'contracts'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Building className="w-4 h-4" />
              Client Rental Contracts ({contracts.length})
            </button>
            <button
              onClick={() => setActiveSubTab('invoices')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
                activeSubTab === 'invoices'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              GST Tax Invoices ({invoices.length})
            </button>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contracts or clients..."
                className="bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 w-44 sm:w-56"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="ALL">All Statuses</option>
              {activeSubTab === 'contracts' ? (
                <>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="TERMINATED">Terminated</option>
                </>
              ) : (
                <>
                  <option value="PAID">Paid</option>
                  <option value="UNPAID">Unpaid</option>
                </>
              )}
            </select>

            {/* Machine Filter (for contracts) */}
            {activeSubTab === 'contracts' && (
              <select
                value={machineFilter}
                onChange={(e) => setMachineFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-medium hidden sm:block"
              >
                <option value="ALL">All Machines</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} - {m.name}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition"
              title="Export as CSV spreadsheet"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            {activeSubTab === 'contracts' ? (
              <button
                onClick={handleOpenNewContract}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                New Agreement
              </button>
            ) : (
              <button
                onClick={handleOpenNewInvoice}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                New Tax Invoice
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Contracts Sub-View */}
      {activeSubTab === 'contracts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredContracts.length === 0 ? (
            <div className="col-span-full bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400">
              <Building className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-sm text-slate-600">No rental contracts found</p>
              <p className="text-xs text-slate-400 mt-1">
                Click &quot;New Agreement&quot; to register a machine deployment contract.
              </p>
            </div>
          ) : (
            filteredContracts.map((cnt) => {
              const mach = machines.find((m) => m.id === cnt.machineId);
              const fuelArrangementText = (cnt.fuelArrangement || 'CLIENT_PROVIDED').replace(/_/g, ' ');
              const advance = cnt.advanceReceived || cnt.totalPaidAmount || 0;
              const agreed = cnt.agreedRate || cnt.totalBilledAmount || 0;
              const outstanding = cnt.outstandingBalance ?? Math.max(0, agreed - advance);
              const percentPaid = agreed > 0 ? Math.min(100, Math.round((advance / agreed) * 100)) : 0;

              // WhatsApp Link for contract details
              const clientPhone = cnt.clientPhone ? cnt.clientPhone.replace(/\D/g, '') : '919876543210';
              const waText = encodeURIComponent(
                `*${settings.companyName || 'ARGO Fleet'} - Rental Contract Summary*\nContract: ${cnt.contractNumber}\nClient: ${cnt.clientCompany || cnt.clientName}\nEquipment: ${mach ? `${mach.code} (${mach.name})` : 'Heavy Equipment'}\nAgreed Rate: ${formatCurrency(agreed)}\nAdvance Paid: ${formatCurrency(advance)}\nOutstanding: ${formatCurrency(outstanding)}\nSite: ${cnt.siteLocation || 'Site'}`
              );
              const waUrl = `https://wa.me/${clientPhone}?text=${waText}`;

              return (
                <div
                  key={cnt.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-slate-300 transition"
                >
                  <div className="space-y-3.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {cnt.contractNumber}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                              cnt.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : cnt.status === 'COMPLETED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {cnt.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-2 leading-snug">
                          {cnt.clientCompany || cnt.clientName}
                        </h3>
                        {cnt.clientGstin && (
                          <p className="text-[11px] font-mono text-slate-500">GSTIN: {cnt.clientGstin}</p>
                        )}
                        <p className="text-xs text-slate-500 mt-0.5">{cnt.clientAddress || 'Gujarat Site'}</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                          title="Share on WhatsApp"
                        >
                          <Share2 className="w-4 h-4" />
                        </a>
                        {onDeleteContract && (
                          <button
                            onClick={() => {
                              if (settings.isPinLocked) {
                                alert('Admin Lock active. Unlock in settings to delete contracts.');
                                return;
                              }
                              if (confirm(`Delete contract ${cnt.contractNumber}?`)) {
                                onDeleteContract(cnt.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition"
                            title="Delete Contract"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Financial Terms Card */}
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                          Billing Terms
                        </span>
                        <span className="font-bold text-slate-900">
                          {cnt.billingType === 'MONTHLY_FIXED' ? 'Monthly Fixed' : 'Hourly Rate'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                          Agreed Rate
                        </span>
                        <span className="font-mono font-bold text-blue-600">
                          {formatCurrency(agreed)}
                        </span>
                      </div>
                    </div>

                    {/* Site & Equipment */}
                    <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Equipment:</span>
                        <span className="font-mono font-bold text-slate-900">
                          {mach ? `${mach.code} - ${mach.name}` : 'ARGO-4000'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Site Location:</span>
                        <span className="font-medium text-slate-800 truncate max-w-[180px]">
                          {cnt.siteLocation || 'Highway Project'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Fuel Mode:</span>
                        <span className="font-medium text-slate-800 capitalize">
                          {fuelArrangementText}
                        </span>
                      </div>
                    </div>

                    {/* Progress & Balances */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-emerald-700">Advance: {formatCurrency(advance)}</span>
                        <span className="text-rose-700">Outstanding: {formatCurrency(outstanding)}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${percentPaid}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 font-mono">
                      End: {formatDate(cnt.endDate)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedContractForPayment(cnt);
                          setPaymentAmount(outstanding > 0 ? outstanding : 50000);
                          setIsPaymentModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                      >
                        Record Payment
                      </button>
                      <button
                        onClick={() => handleCreateInvoiceFromContract(cnt)}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
                      >
                        Generate GST Invoice →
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
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              GST Tax Invoices Register ({filteredInvoices.length})
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">
              Output GST (18%) Auto-Calculated
            </span>
          </div>

          {/* Mobile Invoices Card List (< md) */}
          <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
            {filteredInvoices.length === 0 ? (
              <div className="py-10 text-center text-slate-400 font-medium px-4">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs">No invoices found for the current criteria.</p>
              </div>
            ) : (
              filteredInvoices.map((inv) => {
                const isPaid = (inv.status || '').toUpperCase() === 'PAID';
                const totalTax = (inv.cgstAmount || 0) + (inv.sgstAmount || 0) + (inv.igstAmount || 0);

                const waUrl = createWhatsAppInvoiceLink(
                  '919879500112',
                  inv.clientCompany || inv.clientName,
                  inv.invoiceNumber,
                  inv.netPayable || inv.totalAmount,
                  settings.companyName || 'ARGO Heavy Fleet',
                  settings.upiId || 'billing@upi'
                );

                return (
                  <div
                    key={inv.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-[10px] text-slate-500">{formatDate(inv.date)}</span>
                      </div>
                      <button
                        onClick={() => {
                          if (onToggleInvoiceStatus) {
                            onToggleInvoiceStatus(inv.id);
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPaid ? 'PAID' : 'UNPAID'}
                      </button>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {inv.clientCompany || inv.clientName}
                      </h4>
                      {inv.siteLocation && (
                        <p className="text-[11px] text-slate-500 mt-0.5">Site: {inv.siteLocation}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/80">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Subtotal + GST (18%)</span>
                        <span className="text-[11px] font-mono text-slate-600">
                          {formatCurrency(inv.subTotal)} + {formatCurrency(totalTax)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Total Invoice</span>
                        <span className="text-sm font-mono font-bold text-slate-900">
                          {formatCurrency(inv.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80 text-[11px]">
                      <span className="px-1.5 py-0.5 bg-slate-200 text-slate-800 font-mono font-bold text-[10px] rounded">
                        {inv.machineCode || 'ARGO'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 px-2 py-1 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg text-xs font-bold"
                          title="Share Invoice on WhatsApp"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>WA</span>
                        </a>
                        <button
                          onClick={() => onSelectInvoiceForPrint(inv)}
                          className="flex items-center gap-1 px-2 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-xs font-bold"
                          title="Print / View Tax Invoice"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                        {onDeleteInvoice && (
                          <button
                            onClick={() => {
                              if (settings.isPinLocked) {
                                alert('Admin Lock active. Unlock in settings to delete invoices.');
                                return;
                              }
                              if (confirm(`Delete invoice ${inv.invoiceNumber}?`)) {
                                onDeleteInvoice(inv.id);
                              }
                            }}
                            className="p-1.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-lg"
                            title="Delete Invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (≥ md) */}
          <div className="hidden md:block overflow-x-auto">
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
                      No invoices found for the current criteria. Click &quot;New Tax Invoice&quot; to generate an invoice.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const isPaid = (inv.status || '').toUpperCase() === 'PAID';
                    const totalTax = (inv.cgstAmount || 0) + (inv.sgstAmount || 0) + (inv.igstAmount || 0);

                    const waUrl = createWhatsAppInvoiceLink(
                      '919879500112',
                      inv.clientCompany || inv.clientName,
                      inv.invoiceNumber,
                      inv.netPayable || inv.totalAmount,
                      settings.companyName || 'ARGO Heavy Fleet',
                      settings.upiId || 'billing@upi'
                    );

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-blue-600 whitespace-nowrap">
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
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition"
                              title="Share Invoice on WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => onSelectInvoiceForPrint(inv)}
                              className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition"
                              title="Print / View Tax Invoice (PDF / Slip)"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {onDeleteInvoice && (
                              <button
                                onClick={() => {
                                  if (settings.isPinLocked) {
                                    alert('Admin Lock active. Unlock in settings to delete invoices.');
                                    return;
                                  }
                                  if (confirm(`Delete invoice ${inv.invoiceNumber}?`)) {
                                    onDeleteInvoice(inv.id);
                                  }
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-blue-600 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Equipment
                  </label>
                  <select
                    value={contractForm.machineId}
                    onChange={(e) => setContractForm({ ...contractForm, machineId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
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
                    Agreed Rate (₹ / month)
                  </label>
                  <input
                    type="number"
                    required
                    value={contractForm.agreedRate}
                    onChange={(e) => setContractForm({ ...contractForm, agreedRate: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Advance Received (₹)
                  </label>
                  <input
                    type="number"
                    value={contractForm.advanceReceived}
                    onChange={(e) => setContractForm({ ...contractForm, advanceReceived: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fuel Arrangement
                  </label>
                  <select
                    value={contractForm.fuelArrangement}
                    onChange={(e) => setContractForm({ ...contractForm, fuelArrangement: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-blue-600 focus:outline-none focus:border-blue-500"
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
                        setInvoiceForm({
                          ...invoiceForm,
                          contractId: cId,
                          clientName: matched.clientName,
                          clientCompany: matched.clientCompany,
                          clientGstin: matched.clientGstin,
                          clientAddress: matched.clientAddress,
                          machineId: matched.machineId || invoiceForm.machineId,
                          siteLocation: matched.siteLocation,
                          amount: matched.agreedRate || invoiceForm.amount,
                        });
                      } else {
                        setInvoiceForm({ ...invoiceForm, contractId: '' });
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Equipment Deployed
                  </label>
                  <select
                    value={invoiceForm.machineId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, machineId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-semibold"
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
                    Taxable Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    GST Rate
                  </label>
                  <select
                    value={invoiceForm.gstRate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, gstRate: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
                  >
                    <option value={18}>18% (CGST 9% + SGST 9%)</option>
                    <option value={12}>12% (CGST 6% + SGST 6%)</option>
                    <option value={28}>28% (CGST 14% + SGST 14%)</option>
                    <option value={0}>0% (Exempted)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={invoiceForm.date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={invoiceForm.status}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, status: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
                  >
                    <option value="UNPAID">UNPAID (Pending)</option>
                    <option value="PAID">PAID (Received)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 block">Total Calculated GST:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatCurrency((invoiceForm.amount * invoiceForm.gstRate) / 100)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block">Grand Total Invoice Payable:</span>
                  <span className="font-mono font-bold text-blue-700 text-sm">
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
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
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
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono font-bold focus:outline-none focus:border-blue-500"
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
    </div>
  );
};
