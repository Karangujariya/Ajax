import React, { useState, useEffect } from 'react';
import { MaintenanceJobCard, SparePart, MachineAsset, Language, CompanySettings } from '../types/erp';
import { formatCurrency } from '../utils/formatters';
import {
  Wrench,
  Package,
  PlusCircle,
  AlertTriangle,
  X,
  Trash2,
  Printer,
  Camera
} from 'lucide-react';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { JobCardPrintModal } from './JobCardPrintModal';

interface Props {
  jobCards: MaintenanceJobCard[];
  spareParts: SparePart[];
  machines: MachineAsset[];
  lang: Language;
  settings: CompanySettings;
  onAddJobCard: (jobCard: MaintenanceJobCard) => void;
  onDeleteJobCard?: (id: string) => void;
  onAddSparePart: (part: SparePart) => void;
  onDeleteSparePart?: (id: string) => void;
  onUpdateSpareStock: (partId: string, quantityChange: number) => void;
  pendingAction?: { action: string; timestamp: number } | null;
}

export const MaintenanceParts: React.FC<Props> = ({
  jobCards,
  spareParts,
  machines,
  lang,
  settings,
  onAddJobCard,
  onDeleteJobCard,
  onAddSparePart,
  onDeleteSparePart,
  onUpdateSpareStock,
  pendingAction,
}) => {
  const [activeTab, setActiveTab] = useState<'job_cards' | 'inventory'>('job_cards');
  const [isJobCardModalOpen, setIsJobCardModalOpen] = useState(false);
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [deleteJobCardTarget, setDeleteJobCardTarget] = useState<MaintenanceJobCard | null>(null);
  const [deleteSparePartTarget, setDeleteSparePartTarget] = useState<SparePart | null>(null);
  const [printJobCardTarget, setPrintJobCardTarget] = useState<MaintenanceJobCard | null>(null);

  const [newPartInput, setNewPartInput] = useState({
    partName: '',
    quantity: 1,
    unitPrice: 0,
    attachedLocation: '',
    partPhotoUrl: '',
  });

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'new_maintenance' || pendingAction.action === 'new_job_card') {
      setActiveTab('job_cards');
      setIsJobCardModalOpen(true);
    } else if (pendingAction.action === 'new_spare_part') {
      setActiveTab('inventory');
      setIsPartModalOpen(true);
    }
  }, [pendingAction]);

  // Form state for Job Card
  const [jobCardForm, setJobCardForm] = useState<Partial<MaintenanceJobCard>>({
    jobCardNumber: `JC-2026-0${jobCards.length + 90}`,
    date: new Date().toISOString().split('T')[0],
    machineId: machines[0]?.id || '',
    serviceType: '250hr Routine Service',
    reportedIssue: '',
    currentHMR: 0,
    status: 'in_progress',
    technicianName: '',
    garageName: '',
    vendorName: '',
    vendorMobileNumber: '',
    laborCost: 0,
    downtimeHours: 4.0,
    technicianNotes: '',
    partsUsed: [],
  });

  // Form state for Spare Part
  const [partForm, setPartForm] = useState<Partial<SparePart>>({
    partNumber: '',
    name: '',
    category: 'Filters',
    stockQuantity: 10,
    unit: 'Pcs',
    unitCost: 2500,
    minStockAlert: 3,
    compatibleMachines: ['ARGO-4001'],
  });

  const lowStockParts = spareParts.filter((p) => p.stockQuantity <= p.minStockAlert);

  const handleSaveJobCard = (e: React.FormEvent) => {
    e.preventDefault();
    const labor = Number(jobCardForm.laborCost) || 0;
    const partsTotal = (jobCardForm.partsUsed || []).reduce((sum, p) => sum + p.total, 0);

    const newJc: MaintenanceJobCard = {
      id: `jc-${Date.now()}`,
      jobCardNumber: jobCardForm.jobCardNumber || `JC-2026-${Date.now()}`,
      date: jobCardForm.date || new Date().toISOString().split('T')[0],
      machineId: jobCardForm.machineId || machines[0]?.id,
      serviceType: jobCardForm.serviceType || '250hr Routine Service',
      reportedIssue: jobCardForm.reportedIssue || 'Scheduled Maintenance',
      currentHMR: Number(jobCardForm.currentHMR) || 0,
      status: jobCardForm.status || 'in_progress',
      technicianName: jobCardForm.vendorMobileNumber || jobCardForm.technicianName || 'N/A', // fallback mapping
      garageName: jobCardForm.vendorName || jobCardForm.garageName || 'N/A',
      vendorName: jobCardForm.vendorName || '',
      vendorMobileNumber: jobCardForm.vendorMobileNumber || '',
      partsUsed: jobCardForm.partsUsed || [],
      laborCost: labor,
      totalCost: labor + partsTotal,
      downtimeHours: Number(jobCardForm.downtimeHours) || 0,
      technicianNotes: jobCardForm.technicianNotes,
    };

    onAddJobCard(newJc);
    setIsJobCardModalOpen(false);
    
    // Reset form for next job
    setJobCardForm({
      jobCardNumber: `JC-2026-0${jobCards.length + 91}`,
      date: new Date().toISOString().split('T')[0],
      machineId: machines[0]?.id || '',
      serviceType: '250hr Routine Service',
      reportedIssue: '',
      currentHMR: 0,
      status: 'in_progress',
      technicianName: '',
      garageName: '',
      vendorName: '',
      vendorMobileNumber: '',
      laborCost: 0,
      downtimeHours: 4.0,
      technicianNotes: '',
      partsUsed: [],
    });
  };

  const handleAddPartToJob = () => {
    if (!newPartInput.partName) {
      alert('Please enter a part name');
      return;
    }
    const quantity = Number(newPartInput.quantity) || 1;
    const unitPrice = Number(newPartInput.unitPrice) || 0;
    const total = quantity * unitPrice;

    setJobCardForm(prev => ({
      ...prev,
      partsUsed: [
        ...(prev.partsUsed || []),
        {
          partName: newPartInput.partName,
          quantity,
          unitPrice,
          total,
          attachedLocation: newPartInput.attachedLocation,
          partPhotoUrl: newPartInput.partPhotoUrl
        }
      ]
    }));

    setNewPartInput({
      partName: '',
      quantity: 1,
      unitPrice: 0,
      attachedLocation: '',
      partPhotoUrl: '',
    });
  };

  const handlePartPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPartInput(prev => ({ ...prev, partPhotoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partForm.name || !partForm.partNumber) {
      alert('Please provide part name and number.');
      return;
    }

    const newP: SparePart = {
      id: `sp-${Date.now()}`,
      partNumber: partForm.partNumber,
      name: partForm.name,
      category: partForm.category || 'Spares',
      stockQuantity: Number(partForm.stockQuantity) || 0,
      unit: partForm.unit || 'Pcs',
      unitCost: Number(partForm.unitCost) || 0,
      minStockAlert: Number(partForm.minStockAlert) || 2,
      compatibleMachines: partForm.compatibleMachines || ['ARGO-4001'],
    };

    onAddSparePart(newP);
    setIsPartModalOpen(false);
  };

  const totalInventoryValue = spareParts.reduce((sum, p) => sum + (p.stockQuantity * p.unitCost), 0);
  const activeJobCardsCount = jobCards.filter((j) => j.status !== 'completed').length;

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: MAINTENANCE & PARTS TELEMETRY (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Wrench className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-100">
            Maintenance Garage & Spare Parts Inventory
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {formatCurrency(totalInventoryValue)}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              Spares Stock Value
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">Active Job Cards</p>
              <p className="text-base font-bold font-mono text-white">{activeJobCardsCount} In Progress</p>
            </div>
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">Low Stock Items</p>
              <p className="text-base font-bold font-mono text-amber-200">{lowStockParts.length} Critical Alerts</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
              {activeTab === 'job_cards' ? (
                <button
                  onClick={() => setIsJobCardModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition active:scale-95 shadow-md"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Job Card</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsPartModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition active:scale-95 shadow-md"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Spare Part</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB TABS & CONTROLS PILL BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('job_cards')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'job_cards'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Job Cards ({jobCards.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'inventory'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Spare Parts ({spareParts.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'job_cards' ? (
            <button
              onClick={() => setIsJobCardModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Create Card</span>
            </button>
          ) : (
            <button
              onClick={() => setIsPartModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Part</span>
            </button>
          )}
        </div>
      </div>

      {/* Low Stock Banner */}
      {lowStockParts.length > 0 && activeTab === 'inventory' && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <strong className="text-amber-800 dark:text-amber-300 block font-bold">Low Stock Spare Parts Alert:</strong>
              <span className="text-amber-700 dark:text-amber-400">
                {lowStockParts.map((p) => `${p.name} (${p.stockQuantity} ${p.unit} remaining)`).join(' • ')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Job Cards View */}
      {activeTab === 'job_cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobCards.map((jc) => {
            const mach = machines.find((m) => m.id === jc.machineId);
            return (
              <div
                key={jc.id}
                className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-3 flex flex-col justify-between hover:shadow-md transition text-slate-800 dark:text-white"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/50">
                        {jc.jobCardNumber}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                        {jc.serviceType}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {mach ? `${mach.code} - ${mach.name}` : 'Heavy Equipment'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          jc.status === 'completed'
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {jc.status}
                      </span>
                      {onDeleteJobCard && (
                        <button
                          onClick={() => {
                            setDeleteJobCardTarget(jc);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-xl transition"
                          title="Delete Job Card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                    {jc.reportedIssue}
                  </p>

                  {jc.partsUsed.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                        Parts Replaced:
                      </span>
                      <div className="space-y-1">
                        {jc.partsUsed.map((pu, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                            <span>• {pu.partName} (x{pu.quantity})</span>
                            <span className="font-mono font-semibold">{formatCurrency(pu.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Vendor: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{jc.vendorName || jc.garageName || jc.technicianName}</strong>
                  </span>
                  <span className="font-mono font-bold text-orange-500 text-sm">
                    Total: {formatCurrency(jc.totalCost)}
                  </span>
                </div>
                <button
                  onClick={() => setPrintJobCardTarget(jc)}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition"
                >
                  <Printer className="w-4 h-4" /> Print Receipt
                </button>
              </div>
            );
          })}
        </div>
      )}
      {/* Spare Parts Inventory: Mobile Cards (< md) & Desktop Table (>= md) */}
      {activeTab === 'inventory' && (
        <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm text-slate-800 dark:text-white">
          {/* Mobile View */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
            {spareParts.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <Package className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                <p className="text-xs">No spare parts in inventory.</p>
              </div>
            ) : (
              spareParts.map((part) => {
                const isLow = part.stockQuantity <= part.minStockAlert;
                return (
                  <div
                    key={part.id}
                    className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3.5 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-900/50 px-2 py-0.5 rounded-lg">
                        {part.partNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isLow
                            ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
                            : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50'
                        }`}
                      >
                        {part.stockQuantity} {part.unit} {isLow ? '(Low Stock)' : 'In Stock'}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-snug">{part.name}</h4>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">{part.category}</span>
                        {part.compatibleMachines && part.compatibleMachines.length > 0 && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            Fits: {part.compatibleMachines.join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Unit Price</span>
                        <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                          {formatCurrency(part.unitCost)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">Stock Qty:</span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onUpdateSpareStock(part.id, -1)}
                            className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-mono font-bold text-xs active:scale-95"
                          >
                            -1
                          </button>
                          <span className="font-mono font-bold px-1 text-slate-900 dark:text-white text-xs">
                            {part.stockQuantity}
                          </span>
                          <button
                            onClick={() => onUpdateSpareStock(part.id, 1)}
                            className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-mono font-bold text-xs active:scale-95"
                          >
                            +1
                          </button>
                        </div>
                      </div>

                      {onDeleteSparePart && (
                        <button
                          onClick={() => {
                            setDeleteSparePartTarget(part);
                          }}
                          className="p-1.5 text-rose-600 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 rounded-xl transition"
                          title="Delete Spare Part"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 dark:bg-black text-white font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Part No.</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Compatible Machines</th>
                  <th className="py-3 px-3 text-right">In Stock</th>
                  <th className="py-3 px-3 text-right">Unit Price (₹)</th>
                  <th className="py-3 px-3 text-center">Quick Adjust</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {spareParts.map((part) => {
                  const isLow = part.stockQuantity <= part.minStockAlert;
                  return (
                    <tr key={part.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-orange-500">{part.partNumber}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">{part.name}</td>
                      <td className="py-3.5 px-3 text-slate-500 dark:text-slate-400">{part.category}</td>
                      <td className="py-3.5 px-3 font-mono text-slate-500 dark:text-slate-400">{part.compatibleMachines.join(', ')}</td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isLow ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50' : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50'}`}>
                          {part.stockQuantity} {part.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-900 dark:text-white font-medium">
                        {formatCurrency(part.unitCost)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onUpdateSpareStock(part.id, -1)}
                            className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded font-mono font-bold text-xs"
                          >
                            -1
                          </button>
                          <button
                            onClick={() => onUpdateSpareStock(part.id, 1)}
                            className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded font-mono font-bold text-xs"
                          >
                            +1
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {onDeleteSparePart && (
                          <button
                            onClick={() => {
                              setDeleteSparePartTarget(part);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-xl transition"
                            title="Delete Spare Part"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Job Card */}
      {isJobCardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Create Maintenance Job Card</h3>
              </div>
              <button
                onClick={() => setIsJobCardModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto custom-scrollbar">
              <form onSubmit={handleSaveJobCard} className="p-6 space-y-5 text-xs">
                {/* Basic Info */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Basic Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Job Card Number</label>
                      <input
                        type="text"
                        required
                        value={jobCardForm.jobCardNumber}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, jobCardNumber: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Date</label>
                      <input
                        type="date"
                        required
                        value={jobCardForm.date}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, date: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Machine Asset</label>
                      <select
                        value={jobCardForm.machineId}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, machineId: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                      >
                        {machines.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.code} - {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Service Type</label>
                      <select
                        value={jobCardForm.serviceType}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, serviceType: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-orange-500"
                      >
                        <option value="250hr Routine Service">250hr Routine Service</option>
                        <option value="500hr Major Service">500hr Major Service</option>
                        <option value="1000hr Full Overhaul">1000hr Full Overhaul</option>
                        <option value="Drum Gearbox Repair">Drum Gearbox Repair</option>
                        <option value="Hydraulic Pump Overhaul">Hydraulic Pump Overhaul</option>
                        <option value="Water Pump Service">Water Pump Service</option>
                        <option value="Brake & Axle Overhaul">Brake & Axle Overhaul</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Reported Issue / Scope of Work</label>
                    <textarea
                      rows={2}
                      required
                      placeholder="Engine oil change, hydraulic oil filter replacement, drum roller greasing..."
                      value={jobCardForm.reportedIssue}
                      onChange={(e) => setJobCardForm({ ...jobCardForm, reportedIssue: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                {/* Vendor Details */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Vendor / Technician Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Vendor Name</label>
                      <input
                        type="text"
                        required
                        placeholder="Garage or Technician Name"
                        value={jobCardForm.vendorName}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, vendorName: e.target.value, garageName: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Mobile Number</label>
                      <input
                        type="text"
                        placeholder="+91..."
                        value={jobCardForm.vendorMobileNumber}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, vendorMobileNumber: e.target.value, technicianName: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Parts Replaced */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Replaced Parts</h4>
                  
                  {/* Dynamic Parts Table */}
                  {jobCardForm.partsUsed && jobCardForm.partsUsed.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left">
                        <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase font-bold">
                          <tr>
                            <th className="p-2">Part Name</th>
                            <th className="p-2">Location</th>
                            <th className="p-2 text-center">Qty</th>
                            <th className="p-2 text-right">Unit Price</th>
                            <th className="p-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {jobCardForm.partsUsed.map((p, idx) => (
                            <tr key={idx} className="hover:bg-white transition">
                              <td className="p-2 font-semibold text-slate-800">{p.partName}</td>
                              <td className="p-2 text-slate-500">{p.attachedLocation || '-'}</td>
                              <td className="p-2 text-center font-mono">{p.quantity}</td>
                              <td className="p-2 text-right font-mono">{formatCurrency(p.unitPrice || 0)}</td>
                              <td className="p-2 text-right font-mono font-bold text-slate-900">{formatCurrency(p.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Add Part Form */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 border-dashed space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div className="md:col-span-2">
                        <input
                          type="text"
                          placeholder="Part Name"
                          value={newPartInput.partName}
                          onChange={(e) => setNewPartInput({ ...newPartInput, partName: e.target.value })}
                          className="w-full p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          placeholder="Qty"
                          min="1"
                          value={newPartInput.quantity}
                          onChange={(e) => setNewPartInput({ ...newPartInput, quantity: Number(e.target.value) })}
                          className="w-full p-2 bg-white border border-slate-300 rounded font-mono focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          placeholder="Unit Price"
                          min="0"
                          value={newPartInput.unitPrice || ''}
                          onChange={(e) => setNewPartInput({ ...newPartInput, unitPrice: Number(e.target.value) })}
                          className="w-full p-2 bg-white border border-slate-300 rounded font-mono focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div>
                        <input
                          type="text"
                          placeholder="Where attached? (e.g. Engine, Hydraulic Pump)"
                          value={newPartInput.attachedLocation}
                          onChange={(e) => setNewPartInput({ ...newPartInput, attachedLocation: e.target.value })}
                          className="w-full p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 bg-white border border-slate-300 rounded p-2 hover:bg-slate-50 transition text-slate-600 font-bold text-xs">
                          <Camera className="w-4 h-4" />
                          <span>{newPartInput.partPhotoUrl ? 'Photo Added' : 'Add Receipt/Photo'}</span>
                          <input type="file" accept="image/*" className="hidden" onChange={handlePartPhotoUpload} />
                        </label>
                        <button
                          type="button"
                          onClick={handleAddPartToJob}
                          className="px-4 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 font-bold rounded transition whitespace-nowrap"
                        >
                          + Add Part
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Final Costs */}
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Vendor / Labor Cost (₹)</label>
                      <input
                        type="number"
                        value={jobCardForm.laborCost}
                        onChange={(e) => setJobCardForm({ ...jobCardForm, laborCost: Number(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg border border-orange-100 flex flex-col justify-center">
                      <span className="text-[10px] text-orange-600 font-bold uppercase tracking-wider">Grand Total</span>
                      <span className="font-mono text-xl font-black text-orange-700">
                        {formatCurrency((Number(jobCardForm.laborCost) || 0) + (jobCardForm.partsUsed || []).reduce((s, p) => s + p.total, 0))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsJobCardModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition shadow"
                  >
                    Save Job Card
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Spare Part */}
      {isPartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Add Spare Part to Inventory</h3>
              </div>
              <button
                onClick={() => setIsPartModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Part Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AF-HYD-044"
                    value={partForm.partNumber}
                    onChange={(e) => setPartForm({ ...partForm, partNumber: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={partForm.category}
                    onChange={(e) => setPartForm({ ...partForm, category: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="Filters">Filters</option>
                    <option value="Hydraulics">Hydraulics</option>
                    <option value="Lubricants & Oils">Lubricants & Oils</option>
                    <option value="Brakes & Transmission">Brakes & Transmission</option>
                    <option value="Electrical & Sensors">Electrical & Sensors</option>
                    <option value="Drum & Rollers">Drum & Rollers</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High Pressure Hydraulic Oil Filter Element"
                  value={partForm.name}
                  onChange={(e) => setPartForm({ ...partForm, name: e.target.value })}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Initial Stock</label>
                  <input
                    type="number"
                    value={partForm.stockQuantity}
                    onChange={(e) => setPartForm({ ...partForm, stockQuantity: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit</label>
                  <input
                    type="text"
                    value={partForm.unit}
                    onChange={(e) => setPartForm({ ...partForm, unit: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit Cost (₹)</label>
                  <input
                    type="number"
                    value={partForm.unitCost}
                    onChange={(e) => setPartForm({ ...partForm, unitCost: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPartModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition shadow"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Job Card Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteJobCardTarget}
        title={lang === 'gu' ? 'જોબ કાર્ડ કાઢી નાખો' : lang === 'hi' ? 'जॉब कार्ड हटाएं' : 'Delete Maintenance Job Card'}
        itemName={deleteJobCardTarget ? `${deleteJobCardTarget.jobCardNumber} • ${deleteJobCardTarget.serviceType} (${formatCurrency(deleteJobCardTarget.totalCost || 0, '₹', lang)})` : ''}
        lang={lang}
        onConfirm={() => {
          if (deleteJobCardTarget && onDeleteJobCard) {
            onDeleteJobCard(deleteJobCardTarget.id);
            setDeleteJobCardTarget(null);
          }
        }}
        onClose={() => setDeleteJobCardTarget(null)}
      />

      {/* Delete Spare Part Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteSparePartTarget}
        title={lang === 'gu' ? 'સ્પેર પાર્ટ કાઢી નાખો' : lang === 'hi' ? 'स्पेयर पार्ट हटाएं' : 'Delete Spare Part Item'}
        itemName={deleteSparePartTarget ? `${deleteSparePartTarget.partNumber} • ${deleteSparePartTarget.name} (${deleteSparePartTarget.stockQuantity} ${deleteSparePartTarget.unit})` : ''}
        lang={lang}
        onConfirm={() => {
          if (deleteSparePartTarget && onDeleteSparePart) {
            onDeleteSparePart(deleteSparePartTarget.id);
            setDeleteSparePartTarget(null);
          }
        }}
        onClose={() => setDeleteSparePartTarget(null)}
      />

      <JobCardPrintModal
        jobCard={printJobCardTarget}
        isOpen={!!printJobCardTarget}
        onClose={() => setPrintJobCardTarget(null)}
        settings={settings}
      />
    </div>
  );
};
