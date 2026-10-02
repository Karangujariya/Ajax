import React, { useState, useEffect } from 'react';
import { MachineAsset, HMRFuelLog, StaffMember, Language, CompanySettings } from '../types/erp';
import { formatCurrency, formatDate, getDaysRemaining, getExpiryBadge, toLocalizedDigits } from '../utils/formatters';
import { getTranslation, t } from '../utils/translations';
import {
  Truck,
  Clock,
  Fuel,
  ShieldCheck,
  PlusCircle,
  AlertTriangle,
  Calendar,
  X,
  Layers,
  MapPin,
  UserCheck,
  QrCode,
  Edit2,
  Trash2,
  CheckCircle2,
  Gauge
} from 'lucide-react';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface Props {
  machines: MachineAsset[];
  hmrLogs: HMRFuelLog[];
  staff: StaffMember[];
  settings: CompanySettings;
  lang: Language;
  onAddMachine: (machine: MachineAsset) => void;
  onUpdateMachine: (machine: MachineAsset) => void;
  onDeleteMachine: (id: string) => void;
  onAddHmrLog: (log: HMRFuelLog) => void;
  onUpdateHmrLog: (log: HMRFuelLog) => void;
  onDeleteHmrLog: (id: string) => void;
  onOpenQrModal: (machine: MachineAsset) => void;
  globalSearch: string;
  pendingAction?: { action: string; timestamp: number } | null;
}

export const FleetAssets: React.FC<Props> = ({
  machines,
  hmrLogs,
  staff,
  settings,
  lang,
  onAddMachine,
  onUpdateMachine,
  onDeleteMachine,
  onAddHmrLog,
  onUpdateHmrLog,
  onDeleteHmrLog,
  onOpenQrModal,
  globalSearch,
  pendingAction,
}) => {
  const [activeTab, setActiveTab] = useState<'fleet' | 'hmr_logs' | 'compliance'>('fleet');
  
  // Modals
  const [isAddMachineModalOpen, setIsAddMachineModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<MachineAsset | null>(null);
  
  const [isHmrModalOpen, setIsHmrModalOpen] = useState(false);
  const [editingHmrLog, setEditingHmrLog] = useState<HMRFuelLog | null>(null);

  const [deleteMachineTarget, setDeleteMachineTarget] = useState<MachineAsset | null>(null);
  const [deleteHmrTarget, setDeleteHmrTarget] = useState<HMRFuelLog | null>(null);

  // New/Edit HMR Log state
  const [hmrFormData, setHmrFormData] = useState<Partial<HMRFuelLog>>({
    date: new Date().toISOString().split('T')[0],
    machineId: machines[0]?.id || '',
    operatorId: staff[0]?.id || '',
    siteName: '',
    startHMR: 0,
    endHMR: 0,
    fuelFilledLiters: 0,
    fuelRatePerLiter: 89.5,
    notes: '',
  });

  // New/Edit Machine state
  const [machineFormData, setMachineFormData] = useState<Partial<MachineAsset>>({
    code: 'ARGO-400' + (machines.length + 1),
    name: 'Ajax Fiori ARGO 4000 Concrete Mixer',
    type: 'Self-Loading Concrete Mixer (ARGO 4000)',
    registrationNumber: 'GJ-01-XX-9900',
    chassisNumber: '',
    engineNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    purchaseValue: 3400000,
    currentHMR: 0,
    currentOdoKm: 0,
    status: 'active',
    currentSite: 'Ahmedabad Yard Depot',
    fitnessExpiry: '2027-08-01',
    insuranceExpiry: '2027-08-01',
    pucExpiry: '2026-11-01',
    roadTaxExpiry: '2028-03-31',
    gpsRenewalExpiry: '2026-12-31',
    nextServiceHMR: 250,
    fuelTankCapacity: 140,
    standardHourlyFuelConsumption: 7.2,
  });

  const handleOpenHmrModal = (preselectedMachineId?: string) => {
    setEditingHmrLog(null);
    const targetMach = machines.find((m) => m.id === (preselectedMachineId || machines[0]?.id));
    const startHmr = targetMach ? targetMach.currentHMR : 0;

    setHmrFormData({
      date: new Date().toISOString().split('T')[0],
      machineId: targetMach?.id || machines[0]?.id || '',
      operatorId: targetMach?.assignedOperatorId || staff[0]?.id || '',
      siteName: targetMach?.currentSite || '',
      startHMR: startHmr,
      endHMR: startHmr + 8.0,
      fuelFilledLiters: 55,
      fuelRatePerLiter: 89.5,
      notes: '',
    });
    setIsHmrModalOpen(true);
  };

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'new_hmr') {
      setActiveTab('hmr_logs');
      handleOpenHmrModal();
    } else if (pendingAction.action === 'new_asset' || pendingAction.action === 'new_machine') {
      setActiveTab('fleet');
      setEditingMachine(null);
      setMachineFormData({
        code: 'ARGO-400' + (machines.length + 1),
        name: 'Ajax Fiori ARGO 4000 Concrete Mixer',
        type: 'Self-Loading Concrete Mixer (ARGO 4000)',
        registrationNumber: 'GJ-01-XX-9900',
        chassisNumber: '',
        engineNumber: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseValue: 3400000,
        currentHMR: 0,
        currentOdoKm: 0,
        status: 'active',
        currentSite: 'Ahmedabad Yard Depot',
        fitnessExpiry: '2027-08-01',
        insuranceExpiry: '2027-08-01',
        pucExpiry: '2026-11-01',
        roadTaxExpiry: '2028-03-31',
        gpsRenewalExpiry: '2026-12-31',
        nextServiceHMR: 250,
        fuelTankCapacity: 140,
        standardHourlyFuelConsumption: 7.2,
      });
      setIsAddMachineModalOpen(true);
    }
  }, [pendingAction]);

  const handleEditHmrLog = (log: HMRFuelLog) => {
    setEditingHmrLog(log);
    setHmrFormData({
      date: log.date,
      machineId: log.machineId,
      operatorId: log.operatorId,
      siteName: log.siteName,
      startHMR: log.startHMR,
      endHMR: log.endHMR,
      fuelFilledLiters: log.fuelFilledLiters,
      fuelRatePerLiter: log.fuelRatePerLiter || 89.5,
      notes: log.notes,
    });
    setIsHmrModalOpen(true);
  };

  const handleSubmitHmr = (e: React.FormEvent) => {
    e.preventDefault();
    const workedHours = Math.max(0, (Number(hmrFormData.endHMR) || 0) - (Number(hmrFormData.startHMR) || 0));
    const fuelFilled = Number(hmrFormData.fuelFilledLiters) || 0;
    const rate = Number(hmrFormData.fuelRatePerLiter) || 89.5;
    const burnRate = workedHours > 0 ? parseFloat((fuelFilled / workedHours).toFixed(1)) : 0;

    if (editingHmrLog) {
      const updatedLog: HMRFuelLog = {
        ...editingHmrLog,
        date: hmrFormData.date || editingHmrLog.date,
        machineId: hmrFormData.machineId || editingHmrLog.machineId,
        operatorId: hmrFormData.operatorId || editingHmrLog.operatorId,
        siteName: hmrFormData.siteName || editingHmrLog.siteName,
        startHMR: Number(hmrFormData.startHMR) || 0,
        endHMR: Number(hmrFormData.endHMR) || 0,
        workedHours,
        fuelFilledLiters: fuelFilled,
        fuelRatePerLiter: rate,
        fuelTotalCost: Math.round(fuelFilled * rate),
        calculatedLitersPerHour: burnRate,
        notes: hmrFormData.notes,
      };
      onUpdateHmrLog(updatedLog);
    } else {
      const newLog: HMRFuelLog = {
        id: `hmr-${Date.now()}`,
        date: hmrFormData.date || new Date().toISOString().split('T')[0],
        machineId: hmrFormData.machineId || machines[0]?.id || '',
        operatorId: hmrFormData.operatorId || staff[0]?.id || '',
        siteName: hmrFormData.siteName || 'Site Alpha',
        startHMR: Number(hmrFormData.startHMR) || 0,
        endHMR: Number(hmrFormData.endHMR) || 0,
        workedHours,
        fuelFilledLiters: fuelFilled,
        fuelRatePerLiter: rate,
        fuelTotalCost: Math.round(fuelFilled * rate),
        calculatedLitersPerHour: burnRate,
        notes: hmrFormData.notes,
      };
      onAddHmrLog(newLog);
    }

    setIsHmrModalOpen(false);
    setEditingHmrLog(null);
  };

  const handleEditMachine = (m: MachineAsset) => {
    setEditingMachine(m);
    setMachineFormData({ ...m });
    setIsAddMachineModalOpen(true);
  };

  const handleSaveMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineFormData.code || !machineFormData.name) return;

    if (editingMachine) {
      const updatedMach: MachineAsset = {
        ...editingMachine,
        code: machineFormData.code,
        name: machineFormData.name,
        type: machineFormData.type || editingMachine.type,
        registrationNumber: machineFormData.registrationNumber || editingMachine.registrationNumber,
        chassisNumber: machineFormData.chassisNumber || editingMachine.chassisNumber,
        engineNumber: machineFormData.engineNumber || editingMachine.engineNumber,
        purchaseDate: machineFormData.purchaseDate || editingMachine.purchaseDate,
        purchaseValue: Number(machineFormData.purchaseValue) || editingMachine.purchaseValue,
        currentHMR: Number(machineFormData.currentHMR) || editingMachine.currentHMR,
        currentOdoKm: Number(machineFormData.currentOdoKm) || editingMachine.currentOdoKm,
        status: machineFormData.status || editingMachine.status,
        currentSite: machineFormData.currentSite || editingMachine.currentSite,
        assignedOperatorId: machineFormData.assignedOperatorId,
        fitnessExpiry: machineFormData.fitnessExpiry || editingMachine.fitnessExpiry,
        insuranceExpiry: machineFormData.insuranceExpiry || editingMachine.insuranceExpiry,
        pucExpiry: machineFormData.pucExpiry || editingMachine.pucExpiry,
        roadTaxExpiry: machineFormData.roadTaxExpiry || editingMachine.roadTaxExpiry,
        gpsRenewalExpiry: machineFormData.gpsRenewalExpiry || editingMachine.gpsRenewalExpiry,
        nextServiceHMR: Number(machineFormData.nextServiceHMR) || editingMachine.nextServiceHMR,
        fuelTankCapacity: Number(machineFormData.fuelTankCapacity) || editingMachine.fuelTankCapacity,
        standardHourlyFuelConsumption: Number(machineFormData.standardHourlyFuelConsumption) || editingMachine.standardHourlyFuelConsumption,
      };
      onUpdateMachine(updatedMach);
    } else {
      const newMach: MachineAsset = {
        id: `mach-${Date.now()}`,
        code: machineFormData.code,
        name: machineFormData.name,
        type: machineFormData.type || 'Self-Loading Concrete Mixer (ARGO 4000)',
        registrationNumber: machineFormData.registrationNumber || '',
        chassisNumber: machineFormData.chassisNumber || '',
        engineNumber: machineFormData.engineNumber || '',
        purchaseDate: machineFormData.purchaseDate || new Date().toISOString().split('T')[0],
        purchaseValue: Number(machineFormData.purchaseValue) || 0,
        currentHMR: Number(machineFormData.currentHMR) || 0,
        currentOdoKm: Number(machineFormData.currentOdoKm) || 0,
        status: machineFormData.status || 'active',
        currentSite: machineFormData.currentSite || 'Main Yard',
        assignedOperatorId: machineFormData.assignedOperatorId,
        fitnessExpiry: machineFormData.fitnessExpiry || '2027-01-01',
        insuranceExpiry: machineFormData.insuranceExpiry || '2027-01-01',
        pucExpiry: machineFormData.pucExpiry || '2026-12-01',
        roadTaxExpiry: machineFormData.roadTaxExpiry || '2027-01-01',
        gpsRenewalExpiry: machineFormData.gpsRenewalExpiry || '2026-12-31',
        nextServiceHMR: Number(machineFormData.nextServiceHMR) || 250,
        fuelTankCapacity: Number(machineFormData.fuelTankCapacity) || 120,
        standardHourlyFuelConsumption: Number(machineFormData.standardHourlyFuelConsumption) || 7.0,
      };
      onAddMachine(newMach);
    }

    setIsAddMachineModalOpen(false);
    setEditingMachine(null);
  };

  // Filter machines based on search
  const filteredMachines = machines.filter((m) => {
    if (!globalSearch) return true;
    const q = globalSearch.toLowerCase();
    return (
      m.code.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.registrationNumber.toLowerCase().includes(q) ||
      m.currentSite.toLowerCase().includes(q)
    );
  });

  // Fleet Summary Metrics
  const activeCount = machines.filter((m) => m.status === 'active').length;
  const totalOperatingHours = hmrLogs.reduce((sum, l) => sum + (l.workedHours || l.hoursWorked || 0), 0);
  const totalDieselLiters = hmrLogs.reduce((sum, l) => sum + (l.fuelFilledLiters || l.fuelAddedLiters || 0), 0);
  const avgBurnRate = totalOperatingHours > 0 ? (totalDieselLiters / totalOperatingHours).toFixed(1) : '7.2';

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      
      {/* 1. TOP HERO WIDGET: FLEET TELEMETRY & ASSET MONITOR (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
        {/* Decorative Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Truck className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-blue-200">
            {lang === 'gu' ? 'મશીનરી કાફલો અને સાઇટ કામગીરી' : lang === 'hi' ? 'मशीनरी बेड़ा व संचालन' : 'Fleet Asset Management & Operations'}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {lang === 'gu' ? `${toLocalizedDigits(machines.length, 'gu')} મશીનરી સાધનો` : `${machines.length} Machinery Assets`}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {lang === 'gu' ? `${toLocalizedDigits(activeCount, 'gu')} સાઇટ્સ પર સક્રિય` : `${activeCount} Active on Sites`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-blue-200 uppercase font-black">{t(lang, 'Operating Hours')}</p>
              <p className="text-base font-bold font-mono text-white">{toLocalizedDigits(totalOperatingHours.toFixed(1), lang)} hrs</p>
            </div>
            <div>
              <p className="text-[10px] text-blue-200 uppercase font-black">{t(lang, 'Fuel Burn Rate')}</p>
              <p className="text-base font-bold font-mono text-white">{toLocalizedDigits(avgBurnRate, lang)} L/hr</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
              <button
                onClick={() => handleOpenHmrModal()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition active:scale-95 backdrop-blur-sm"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{t(lang, '+ Log HMR')}</span>
              </button>
              <button
                onClick={() => {
                  setEditingMachine(null);
                  setMachineFormData({
                    code: 'ARGO-400' + (machines.length + 1),
                    name: 'Ajax Fiori ARGO 4000 Concrete Mixer',
                    type: 'Self-Loading Concrete Mixer (ARGO 4000)',
                    registrationNumber: 'GJ-01-XX-9900',
                    chassisNumber: '',
                    engineNumber: '',
                    purchaseDate: new Date().toISOString().split('T')[0],
                    purchaseValue: 3400000,
                    currentHMR: 0,
                    currentOdoKm: 0,
                    status: 'active',
                    currentSite: 'Ahmedabad Yard Depot',
                    fitnessExpiry: '2027-08-01',
                    insuranceExpiry: '2027-08-01',
                    pucExpiry: '2026-11-01',
                    roadTaxExpiry: '2028-03-31',
                    gpsRenewalExpiry: '2026-12-31',
                    nextServiceHMR: 250,
                    fuelTankCapacity: 140,
                    standardHourlyFuelConsumption: 7.2,
                  });
                  setIsAddMachineModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition active:scale-95 shadow-md"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{t(lang, '+ Add Machine')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB-TAB PILL BAR */}
      <div className="flex items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('fleet')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'fleet'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'All Fleet Assets')} ({toLocalizedDigits(machines.length, lang)})</span>
          </button>
          <button
            onClick={() => setActiveTab('hmr_logs')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'hmr_logs'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'Shift HMR & Diesel Logs')} ({toLocalizedDigits(hmrLogs.length, lang)})</span>
          </button>
          <button
            onClick={() => setActiveTab('compliance')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'compliance'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'RTO & Insurance Compliance')}</span>
          </button>
        </div>
      </div>

      {/* 3. FLEET ASSETS GRID */}
      {activeTab === 'fleet' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMachines.map((m) => {
            const operator = staff.find((s) => s.id === m.assignedOperatorId);
            const hrsToService = m.nextServiceHMR - m.currentHMR;
            const isServiceDueSoon = hrsToService <= 50;

            return (
              <div
                key={m.id}
                className="group relative overflow-hidden rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 text-slate-800 dark:text-white shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 px-2 py-0.5 rounded-lg">
                          {m.code}
                        </span>
                        <button
                          onClick={() => onOpenQrModal(m)}
                          className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-slate-700 dark:text-slate-300 hover:text-orange-600 rounded-lg border border-slate-200 dark:border-slate-700 transition"
                          title="Generate & View Machine QR Code"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5 line-clamp-1">
                        {m.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.type}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] px-2.5 py-1 rounded-md font-black uppercase tracking-wider shadow-sm border-0 ${
                          m.status === 'active'
                            ? 'bg-emerald-600 text-white'
                            : m.status === 'maintenance'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {m.status}
                      </span>
                      <button
                        onClick={() => handleEditMachine(m)}
                        className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                        title="Edit Machine Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteMachineTarget(m);
                        }}
                        className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 transition"
                        title="Delete Machinery Asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Meter Reading & Specs */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/60 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                        Engine HMR
                      </span>
                      <span className="text-base font-black font-mono text-slate-900 dark:text-white">
                        {m.currentHMR.toFixed(1)} hrs
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                        Std Burn
                      </span>
                      <span className="text-base font-black font-mono text-orange-500">
                        {m.standardHourlyFuelConsumption} L/h
                      </span>
                    </div>
                  </div>

                  {/* Site & Operator */}
                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        Site: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{m.currentSite}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        Operator: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{operator?.name || 'Unassigned'}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Service Due Banner */}
                  {isServiceDueSoon && (
                    <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>
                        Service in <strong>{hrsToService.toFixed(1)} hrs</strong> (Target: {m.nextServiceHMR}h)
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">{m.registrationNumber}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setDeleteMachineTarget(m)}
                      className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                      title="Delete Machinery Asset"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                    <button
                      onClick={() => onOpenQrModal(m)}
                      className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1"
                    >
                      <QrCode className="w-3 h-3 text-orange-500" />
                      <span>QR</span>
                    </button>
                    <button
                      onClick={() => handleOpenHmrModal(m.id)}
                      className="px-3 py-1 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/50 border border-orange-200 dark:border-orange-800 text-xs font-bold transition active:scale-95"
                    >
                      + Log HMR
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* HMR & Fuel Logs Table & Mobile Cards */}
      {activeTab === 'hmr_logs' && (
        <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {/* Mobile Cards for HMR Logs */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 p-3 space-y-3">
            {hmrLogs.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No HMR logs recorded yet.
              </div>
            ) : (
              hmrLogs.map((log) => {
                const machine = machines.find((m) => m.id === log.machineId);
                const op = staff.find((s) => s.id === log.operatorId);

                return (
                  <div
                    key={log.id}
                    className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 px-2 py-0.5 rounded-lg">
                          {machine?.code || log.machineId}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{formatDate(log.date)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEditHmrLog(log)}
                          className="p-1 text-slate-400 hover:text-orange-500 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteHmrTarget(log);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-black block">Worked Hours</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{log.workedHours.toFixed(1)} hrs</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {log.startHMR.toFixed(1)} → {log.endHMR.toFixed(1)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-black block">Fuel Filled & Burn</span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{log.fuelFilledLiters} L</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          {log.calculatedLitersPerHour ? `${log.calculatedLitersPerHour} L/h` : '–'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                      <span className="truncate max-w-[160px]">
                        Site: <strong className="text-slate-800 dark:text-slate-200">{log.siteName || 'Site'}</strong>
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(log.fuelTotalCost || 0)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (hidden in mobile layout) */}
          <div className="hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 dark:bg-black text-white font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-3">Asset</th>
                  <th className="py-3.5 px-4">Site Location</th>
                  <th className="py-3.5 px-3">Start HMR</th>
                  <th className="py-3.5 px-3">End HMR</th>
                  <th className="py-3.5 px-3">Worked Hrs</th>
                  <th className="py-3.5 px-3">Fuel (L)</th>
                  <th className="py-3.5 px-3">Efficiency</th>
                  <th className="py-3.5 px-4">Operator</th>
                  <th className="py-3.5 px-4 text-right">Fuel Cost (₹)</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {hmrLogs.map((log) => {
                  const machine = machines.find((m) => m.id === log.machineId);
                  const op = staff.find((s) => s.id === log.operatorId);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                        {formatDate(log.date)}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-orange-500">
                        {machine?.code || log.machineId}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">{log.siteName}</td>
                      <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">{log.startHMR.toFixed(1)}</td>
                      <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">{log.endHMR.toFixed(1)}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        {log.workedHours.toFixed(1)} hrs
                      </td>
                      <td className="py-3 px-3 font-mono text-amber-600 dark:text-amber-400 font-bold">
                        {log.fuelFilledLiters} L
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                        {log.calculatedLitersPerHour ? `${log.calculatedLitersPerHour} L/h` : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{op?.name || 'Operator'}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(log.fuelTotalCost || 0)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEditHmrLog(log)}
                            className="p-1 text-slate-400 hover:text-orange-500 rounded-lg transition"
                            title="Edit HMR Log"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteHmrTarget(log);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition"
                            title="Delete HMR Log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RTO Compliance Tab & Mobile Cards */}
      {activeTab === 'compliance' && (
        <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {/* Mobile Compliance Cards */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 p-3 space-y-3">
            {filteredMachines.map((m) => {
              const fitBadge = getExpiryBadge(getDaysRemaining(m.fitnessExpiry));
              const insBadge = getExpiryBadge(getDaysRemaining(m.insuranceExpiry));
              const pucBadge = getExpiryBadge(getDaysRemaining(m.pucExpiry));
              const taxBadge = getExpiryBadge(getDaysRemaining(m.roadTaxExpiry));

              return (
                <div key={m.id} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 px-2 py-0.5 rounded-lg">
                          {m.code}
                        </span>
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">{m.registrationNumber}</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1">{m.name}</h4>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleEditMachine(m)}
                        className="p-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-slate-600 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                        title="Edit Machine Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteMachineTarget(m)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200 dark:border-rose-900/40 transition"
                        title="Delete Machinery Asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenQrModal(m)}
                        className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-orange-50 text-orange-600 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700"
                      >
                        QR
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Fitness Expiry</span>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-lg border ${fitBadge.bg}`}>
                        {fitBadge.text}
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Insurance Expiry</span>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-lg border ${insBadge.bg}`}>
                        {insBadge.text}
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">PUC Expiry</span>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-lg border ${pucBadge.bg}`}>
                        {pucBadge.text}
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Road Tax</span>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-lg border ${taxBadge.bg}`}>
                        {taxBadge.text}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (hidden in mobile layout) */}
          <div className="hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 dark:bg-black text-white font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Asset Code</th>
                  <th className="py-3.5 px-4">Machine Name</th>
                  <th className="py-3.5 px-3">Registration</th>
                  <th className="py-3.5 px-3">RTO Fitness</th>
                  <th className="py-3.5 px-3">Insurance</th>
                  <th className="py-3.5 px-3">PUC Exp</th>
                  <th className="py-3.5 px-3">Road Tax</th>
                  <th className="py-3.5 px-3">GPS Tracking</th>
                  <th className="py-3.5 px-3 text-center">Cabin QR</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredMachines.map((m) => {
                  const fitBadge = getExpiryBadge(getDaysRemaining(m.fitnessExpiry));
                  const insBadge = getExpiryBadge(getDaysRemaining(m.insuranceExpiry));
                  const pucBadge = getExpiryBadge(getDaysRemaining(m.pucExpiry));
                  const taxBadge = getExpiryBadge(getDaysRemaining(m.roadTaxExpiry));
                  const gpsBadge = getExpiryBadge(getDaysRemaining(m.gpsRenewalExpiry));

                  return (
                    <tr key={m.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-orange-500">{m.code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                      <td className="py-3 px-3 font-mono">{m.registrationNumber}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${fitBadge.bg}`}>
                          {fitBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${insBadge.bg}`}>
                          {insBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${pucBadge.bg}`}>
                          {pucBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${taxBadge.bg}`}>
                          {taxBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${gpsBadge.bg}`}>
                          {gpsBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => onOpenQrModal(m)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 rounded-lg text-xs font-bold border border-slate-200 transition"
                        >
                          Scan QR
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleEditMachine(m)}
                            className="p-1 rounded-lg text-slate-400 hover:text-orange-500 hover:bg-slate-100 transition"
                            title="Edit Machine Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteMachineTarget(m)}
                            className="p-1 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                            title="Delete Machinery Asset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Machine Asset */}
      {isAddMachineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">
                  {editingMachine ? `Edit Asset: ${editingMachine.code}` : 'Add New Heavy Machinery Asset'}
                </h3>
              </div>
              <button
                onClick={() => setIsAddMachineModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMachine} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Asset Code *</label>
                  <input
                    type="text"
                    required
                    value={machineFormData.code}
                    onChange={(e) => setMachineFormData({ ...machineFormData, code: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Machine Name *</label>
                  <input
                    type="text"
                    required
                    value={machineFormData.name}
                    onChange={(e) => setMachineFormData({ ...machineFormData, name: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">RTO Registration No</label>
                  <input
                    type="text"
                    value={machineFormData.registrationNumber}
                    onChange={(e) => setMachineFormData({ ...machineFormData, registrationNumber: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Chassis Number</label>
                  <input
                    type="text"
                    value={machineFormData.chassisNumber}
                    onChange={(e) => setMachineFormData({ ...machineFormData, chassisNumber: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Engine Number</label>
                  <input
                    type="text"
                    value={machineFormData.engineNumber}
                    onChange={(e) => setMachineFormData({ ...machineFormData, engineNumber: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Current HMR (Engine Hrs)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={machineFormData.currentHMR}
                    onChange={(e) => setMachineFormData({ ...machineFormData, currentHMR: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Fuel Tank Capacity (L)</label>
                  <input
                    type="number"
                    value={machineFormData.fuelTankCapacity}
                    onChange={(e) => setMachineFormData({ ...machineFormData, fuelTankCapacity: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Std Consumption (L/hr)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={machineFormData.standardHourlyFuelConsumption}
                    onChange={(e) => setMachineFormData({ ...machineFormData, standardHourlyFuelConsumption: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Current Job Site Location</label>
                  <input
                    type="text"
                    value={machineFormData.currentSite}
                    onChange={(e) => setMachineFormData({ ...machineFormData, currentSite: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Operational Status</label>
                  <select
                    value={machineFormData.status}
                    onChange={(e) => setMachineFormData({ ...machineFormData, status: e.target.value as any })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="active">Active / Working on Site</option>
                    <option value="maintenance">Under Service / Maintenance</option>
                    <option value="idle">Idle in Yard</option>
                    <option value="breakdown">Critical Breakdown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">RTO Fitness Expiry</label>
                  <input
                    type="date"
                    value={machineFormData.fitnessExpiry}
                    onChange={(e) => setMachineFormData({ ...machineFormData, fitnessExpiry: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Insurance Expiry</label>
                  <input
                    type="date"
                    value={machineFormData.insuranceExpiry}
                    onChange={(e) => setMachineFormData({ ...machineFormData, insuranceExpiry: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">PUC Expiry</label>
                  <input
                    type="date"
                    value={machineFormData.pucExpiry}
                    onChange={(e) => setMachineFormData({ ...machineFormData, pucExpiry: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                {editingMachine ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingMachine;
                      setIsAddMachineModalOpen(false);
                      setDeleteMachineTarget(target);
                    }}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-lg transition flex items-center gap-1.5 active:scale-95 border border-rose-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Machine Asset</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddMachineModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition shadow-md shadow-orange-900/20"
                  >
                    {editingMachine ? 'Update Machine Asset' : 'Save Machine Asset'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit HMR Log */}
      {isHmrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">
                  {editingHmrLog ? 'Edit Daily HMR & Fuel Log' : 'Log Daily Shift HMR & Fuel'}
                </h3>
              </div>
              <button
                onClick={() => setIsHmrModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitHmr} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Shift Date *</label>
                  <input
                    type="date"
                    required
                    value={hmrFormData.date}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, date: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Machine Asset *</label>
                  <select
                    value={hmrFormData.machineId}
                    onChange={(e) => {
                      const m = machines.find((mach) => mach.id === e.target.value);
                      setHmrFormData({
                        ...hmrFormData,
                        machineId: e.target.value,
                        startHMR: m ? m.currentHMR : hmrFormData.startHMR,
                        endHMR: m ? m.currentHMR + 8.0 : hmrFormData.endHMR,
                        siteName: m ? m.currentSite : hmrFormData.siteName,
                      });
                    }}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                  >
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Site Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. L&T Metro Pier 14 Site"
                    value={hmrFormData.siteName}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, siteName: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Shift Operator</label>
                  <select
                    value={hmrFormData.operatorId}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, operatorId: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role || s.designation || 'Staff'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Start HMR *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={hmrFormData.startHMR}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, startHMR: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">End HMR *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={hmrFormData.endHMR}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, endHMR: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Worked Hours</label>
                  <div className="w-full p-2 bg-slate-200 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-center">
                    {Math.max(0, (Number(hmrFormData.endHMR) || 0) - (Number(hmrFormData.startHMR) || 0)).toFixed(1)} hrs
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Diesel Filled (Liters)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hmrFormData.fuelFilledLiters}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, fuelFilledLiters: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-amber-700 focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Diesel Rate (₹/Liter)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hmrFormData.fuelRatePerLiter}
                    onChange={(e) => setHmrFormData({ ...hmrFormData, fuelRatePerLiter: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Shift Notes & Observations</label>
                <textarea
                  rows={2}
                  placeholder="Concrete pour batch count, greasing performed, site ground conditions..."
                  value={hmrFormData.notes}
                  onChange={(e) => setHmrFormData({ ...hmrFormData, notes: e.target.value })}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsHmrModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition shadow-md shadow-orange-900/20"
                >
                  {editingHmrLog ? 'Update HMR Log' : 'Save HMR Shift Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Machine Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteMachineTarget}
        title={lang === 'gu' ? 'મશીન કાઢી નાખો' : lang === 'hi' ? 'मशीन हटाएं' : 'Delete Heavy Machinery Asset'}
        itemName={deleteMachineTarget ? `${deleteMachineTarget.code} • ${deleteMachineTarget.name} (${deleteMachineTarget.registrationNumber || 'No Reg'})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteMachineTarget) {
            onDeleteMachine(deleteMachineTarget.id);
            setDeleteMachineTarget(null);
          }
        }}
        onClose={() => setDeleteMachineTarget(null)}
      />

      {/* Delete HMR Log Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteHmrTarget}
        title={lang === 'gu' ? 'HMR લૉગ કાઢી નાખો' : lang === 'hi' ? 'HMR लॉग हटाएं' : 'Delete HMR Shift Log'}
        itemName={deleteHmrTarget ? `Date: ${deleteHmrTarget.date} • Hours: ${deleteHmrTarget.workedHours.toFixed(1)} hrs (${deleteHmrTarget.siteName || 'Site'})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteHmrTarget) {
            onDeleteHmrLog(deleteHmrTarget.id);
            setDeleteHmrTarget(null);
          }
        }}
        onClose={() => setDeleteHmrTarget(null)}
      />
    </div>
  );
};
