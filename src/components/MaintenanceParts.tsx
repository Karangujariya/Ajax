import React, { useState } from 'react';
import { MaintenanceJobCard, SparePart, MachineAsset, Language } from '../types/erp';
import { formatCurrency } from '../utils/formatters';
import {
  Wrench,
  Package,
  PlusCircle,
  AlertTriangle,
  X,
  Trash2
} from 'lucide-react';

interface Props {
  jobCards: MaintenanceJobCard[];
  spareParts: SparePart[];
  machines: MachineAsset[];
  lang: Language;
  onAddJobCard: (jobCard: MaintenanceJobCard) => void;
  onDeleteJobCard?: (id: string) => void;
  onAddSparePart: (part: SparePart) => void;
  onDeleteSparePart?: (id: string) => void;
  onUpdateSpareStock: (partId: string, quantityChange: number) => void;
}

export const MaintenanceParts: React.FC<Props> = ({
  jobCards,
  spareParts,
  machines,
  lang,
  onAddJobCard,
  onDeleteJobCard,
  onAddSparePart,
  onDeleteSparePart,
  onUpdateSpareStock,
}) => {
  const [activeTab, setActiveTab] = useState<'job_cards' | 'inventory'>('job_cards');
  const [isJobCardModalOpen, setIsJobCardModalOpen] = useState(false);
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);

  // Form state for Job Card
  const [jobCardForm, setJobCardForm] = useState<Partial<MaintenanceJobCard>>({
    jobCardNumber: `JC-2026-0${jobCards.length + 90}`,
    date: new Date().toISOString().split('T')[0],
    machineId: machines[0]?.id || '',
    serviceType: '250hr Routine Service',
    reportedIssue: '',
    currentHMR: 0,
    status: 'in_progress',
    technicianName: 'Suresh Mistri (Chief Fitter)',
    garageName: 'In-House Mobile Service Van',
    laborCost: 1500,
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
      technicianName: jobCardForm.technicianName || 'Technician',
      garageName: jobCardForm.garageName,
      partsUsed: jobCardForm.partsUsed || [],
      laborCost: labor,
      totalCost: labor + partsTotal,
      downtimeHours: Number(jobCardForm.downtimeHours) || 0,
      technicianNotes: jobCardForm.technicianNotes,
    };

    onAddJobCard(newJc);
    setIsJobCardModalOpen(false);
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

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('job_cards')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'job_cards'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Wrench className="w-4 h-4" />
            Maintenance Job Cards ({jobCards.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Package className="w-4 h-4" />
            Spare Parts & Inventory ({spareParts.length})
          </button>
        </div>

        <div>
          {activeTab === 'job_cards' ? (
            <button
              onClick={() => setIsJobCardModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              Create Job Card
            </button>
          ) : (
            <button
              onClick={() => setIsPartModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              Add Spare Part Item
            </button>
          )}
        </div>
      </div>

      {/* Low Stock Banner */}
      {lowStockParts.length > 0 && activeTab === 'inventory' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong className="text-amber-900 block font-bold">Low Stock Spare Parts Alert:</strong>
              <span className="text-amber-800">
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
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {jc.jobCardNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                      {jc.serviceType}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      {mach ? `${mach.code} - ${mach.name}` : 'Heavy Equipment'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                        jc.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {jc.status}
                    </span>
                    {onDeleteJobCard && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete job card #${jc.jobCardNumber}?`)) {
                            onDeleteJobCard(jc.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                        title="Delete Job Card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {jc.reportedIssue}
                </p>

                {jc.partsUsed.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                      Parts Replaced:
                    </span>
                    <div className="space-y-1">
                      {jc.partsUsed.map((pu, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-700">
                          <span>• {pu.partName} (x{pu.quantity})</span>
                          <span className="font-mono font-semibold">{formatCurrency(pu.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Fitter: <strong className="text-slate-800 font-semibold">{jc.technicianName}</strong>
                  </span>
                  <span className="font-mono font-bold text-blue-600 text-sm">
                    Total: {formatCurrency(jc.totalCost)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Spare Parts Inventory: Mobile Cards (< md) & Desktop Table (>= md) */}
      {activeTab === 'inventory' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {/* Mobile View */}
          <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
            {spareParts.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <Package className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-xs">No spare parts in inventory.</p>
              </div>
            ) : (
              spareParts.map((part) => {
                const isLow = part.stockQuantity <= part.minStockAlert;
                return (
                  <div
                    key={part.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                        {part.partNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {part.stockQuantity} {part.unit} {isLow ? '(Low Stock)' : 'In Stock'}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 leading-snug">{part.name}</h4>
                        <span className="text-[10px] text-slate-500">{part.category}</span>
                        {part.compatibleMachines && part.compatibleMachines.length > 0 && (
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                            Fits: {part.compatibleMachines.join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block uppercase">Unit Price</span>
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {formatCurrency(part.unitCost)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 text-[11px]">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-500">Stock Qty:</span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onUpdateSpareStock(part.id, -1)}
                            className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded font-mono font-bold text-xs active:scale-95"
                          >
                            -1
                          </button>
                          <span className="font-mono font-bold px-1 text-slate-900 text-xs">
                            {part.stockQuantity}
                          </span>
                          <button
                            onClick={() => onUpdateSpareStock(part.id, 1)}
                            className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded font-mono font-bold text-xs active:scale-95"
                          >
                            +1
                          </button>
                        </div>
                      </div>

                      {onDeleteSparePart && (
                        <button
                          onClick={() => {
                            if (confirm(`Delete spare part ${part.name}?`)) {
                              onDeleteSparePart(part.id);
                            }
                          }}
                          className="p-1.5 text-rose-600 bg-rose-50 border border-rose-200 rounded-lg transition"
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
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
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
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {spareParts.map((part) => {
                  const isLow = part.stockQuantity <= part.minStockAlert;
                  return (
                    <tr key={part.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-600">{part.partNumber}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{part.name}</td>
                      <td className="py-3.5 px-3 text-slate-500">{part.category}</td>
                      <td className="py-3.5 px-3 font-mono text-slate-500">{part.compatibleMachines.join(', ')}</td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {part.stockQuantity} {part.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-900 font-medium">
                        {formatCurrency(part.unitCost)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onUpdateSpareStock(part.id, -1)}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-mono font-bold text-xs"
                          >
                            -1
                          </button>
                          <button
                            onClick={() => onUpdateSpareStock(part.id, 1)}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-mono font-bold text-xs"
                          >
                            +1
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {onDeleteSparePart && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete spare part ${part.name}?`)) {
                                onDeleteSparePart(part.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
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

            <form onSubmit={handleSaveJobCard} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Job Card Number</label>
                  <input
                    type="text"
                    required
                    value={jobCardForm.jobCardNumber}
                    onChange={(e) => setJobCardForm({ ...jobCardForm, jobCardNumber: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={jobCardForm.date}
                    onChange={(e) => setJobCardForm({ ...jobCardForm, date: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Machine Asset</label>
                  <select
                    value={jobCardForm.machineId}
                    onChange={(e) => setJobCardForm({ ...jobCardForm, machineId: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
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
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-blue-500"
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
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Technician / Garage</label>
                  <input
                    type="text"
                    required
                    value={jobCardForm.technicianName}
                    onChange={(e) => setJobCardForm({ ...jobCardForm, technicianName: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Labor & Service Cost (₹)</label>
                  <input
                    type="number"
                    value={jobCardForm.laborCost}
                    onChange={(e) => setJobCardForm({ ...jobCardForm, laborCost: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-500"
                  />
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
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow"
                >
                  Save Job Card & Post Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Spare Part */}
      {isPartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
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
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={partForm.category}
                    onChange={(e) => setPartForm({ ...partForm, category: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-blue-500"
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
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Initial Stock</label>
                  <input
                    type="number"
                    value={partForm.stockQuantity}
                    onChange={(e) => setPartForm({ ...partForm, stockQuantity: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit</label>
                  <input
                    type="text"
                    value={partForm.unit}
                    onChange={(e) => setPartForm({ ...partForm, unit: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit Cost (₹)</label>
                  <input
                    type="number"
                    value={partForm.unitCost}
                    onChange={(e) => setPartForm({ ...partForm, unitCost: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-500"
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
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
