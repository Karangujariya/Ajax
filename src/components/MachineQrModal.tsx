import React, { useState, useEffect } from 'react';
import { MachineAsset, Language, CompanySettings, StaffMember } from '../types/erp';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { getTranslation } from '../utils/translations';
import { smartPrintDocument } from '../utils/printHelper';
import {
  QrCode,
  Truck,
  Wrench,
  ShieldCheck,
  PhoneCall,
  Printer,
  Download,
  X,
  Gauge,
  Droplets,
  Zap,
  CheckSquare,
  AlertCircle,
  Clock,
  Layers,
  MapPin,
  UserCheck
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  machine: MachineAsset | null;
  settings: CompanySettings;
  staff?: StaffMember[];
  lang: Language;
}

export const MachineQrModal: React.FC<Props> = ({
  isOpen,
  onClose,
  machine,
  settings,
  staff = [],
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'specs' | 'checklist'>('specs');
  const printRef = React.useRef<HTMLDivElement | null>(null);

  if (!isOpen || !machine) return null;

  const assignedOperator = staff.find((s) => s.id === machine.assignedOperatorId);

  const defaultSpecs = {
    engineModel: machine.technicalSpecs?.engineModel || 'Kirloskar 4R1040T Turbocharged Diesel (4-Cylinder)',
    enginePowerHp: machine.technicalSpecs?.enginePowerHp || 110,
    drumCapacityM3: machine.technicalSpecs?.drumCapacityM3 || 4.0,
    drumWetYieldM3: machine.technicalSpecs?.drumWetYieldM3 || 4.0,
    waterTankCapacityLiters: machine.technicalSpecs?.waterTankCapacityLiters || 850,
    hydraulicPumpType: machine.technicalSpecs?.hydraulicPumpType || 'Bosch Rexroth Hydrostatic Axial Piston Pump',
    hydraulicPressureBar: machine.technicalSpecs?.hydraulicPressureBar || 380,
    engineOilType: machine.technicalSpecs?.engineOilType || '15W-40 CI-4 Plus Heavy Duty (14 Liters)',
    hydraulicOilType: machine.technicalSpecs?.hydraulicOilType || 'ISO VG 68 Anti-Wear (160 Liters)',
    gearOilType: machine.technicalSpecs?.gearOilType || '85W-140 EP Drum Gearbox (8.5 Liters)',
    greasingPointsCount: machine.technicalSpecs?.greasingPointsCount || 18,
    emergencyStopLocation: machine.technicalSpecs?.emergencyStopLocation || 'Cabin Dashboard & Rear Drum Chassis Panel',
  };

  const dailyCheckpoints = machine.technicalSpecs?.operatorDailyChecklist || [
    'Check engine oil level with dipstick before cold morning start (15W-40).',
    'Inspect hydraulic oil level in sight glass and check for oil leakage under pump.',
    'Inspect water pump suction filter and fill 850L water tank for batching & drum wash.',
    'Apply multi-purpose chassis grease (EP2) to drum roller bearings & swivel joints.',
    'Examine drum blade wear plates and clean cement slurry build-up inside drum.',
    'Check tyre pressure (Front: 65 PSI, Rear: 75 PSI) and inspect wheel lug nuts.',
    'Verify emergency stop button and reverse alarm audio buzzer functionality.',
    'Check digital electronic batch weigh-scale load cells calibration before concrete pour.',
  ];

  const handlePrint = async () => {
    if (!machine) return;
    await smartPrintDocument(printRef.current, {
      title: `Machine Passport & QR Sticker - ${machine.code} (${machine.name})`,
      fileName: `MachineQR_${machine.code}.pdf`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto print:p-0 print:bg-white">
      <div ref={printRef} className="bg-white border-0 sm:border border-slate-200 rounded-none sm:rounded-2xl w-full max-w-4xl h-full sm:h-auto max-h-[100dvh] sm:max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 print:border-none print:shadow-none print:max-w-none print:max-h-none">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-6 py-4 bg-slate-900 text-white border-b border-slate-800 print:hidden gap-3 shrink-0">
          <div className="flex items-center justify-between w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-orange-500/30 border border-orange-500/40 text-blue-300 shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 bg-orange-500/20 text-blue-300 font-bold rounded border border-orange-500/30 truncate">
                    {machine.code}
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                    {machine.name}
                  </h2>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  {getTranslation(lang, 'qrSpecSheet')} • {machine.registrationNumber}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="sm:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition ml-2 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 shrink-0">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Technical Specs</span>
            </button>
            <button
              onClick={onClose}
              className="hidden sm:block p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-3 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 print:hidden text-xs font-bold overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('specs')}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
              activeTab === 'specs'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Technical Specs
          </button>
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
              activeTab === 'checklist'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Daily Checklist
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Top Quick Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Current HMR</p>
              <p className="text-base font-black text-slate-900 font-mono">{machine.currentHMR} hrs</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Current Site</p>
              <p className="font-bold text-slate-800 truncate">{machine.currentSite}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Assigned Operator</p>
              <p className="font-bold text-slate-800 truncate">{assignedOperator?.name || 'Unassigned'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Next 250hr Service</p>
              <p className="font-bold text-orange-600 font-mono">{machine.nextServiceHMR} hrs</p>
            </div>
          </div>

          {activeTab === 'specs' && (
            <div className="grid grid-cols-1 gap-6">
              {/* Technical Specifications Matrix */}
              <div className="space-y-4">
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800">
                    <Gauge className="w-4 h-4 text-orange-500" />
                    <span>Engine & Powertrain</span>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Engine Model</span>
                      <strong className="text-slate-800">{defaultSpecs.engineModel}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Rated Power</span>
                      <strong className="text-slate-800">{defaultSpecs.enginePowerHp} HP @ 2200 RPM</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Engine Number</span>
                      <strong className="font-mono text-slate-800">{machine.engineNumber || 'E-7824901-B'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Chassis Number</span>
                      <strong className="font-mono text-slate-800">{machine.chassisNumber || 'CH-4001-K89'}</strong>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800">
                    <Droplets className="w-4 h-4 text-orange-500" />
                    <span>Drum, Hydraulics & Lubrication</span>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Batch Output Yield</span>
                      <strong className="text-slate-800 font-mono">{defaultSpecs.drumCapacityM3} m³ per batch</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Hydraulic Pressure</span>
                      <strong className="text-slate-800 font-mono">{defaultSpecs.hydraulicPressureBar} Bar Working Pressure</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Engine Oil Spec</span>
                      <strong className="text-slate-800">{defaultSpecs.engineOilType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Hydraulic Oil Spec</span>
                      <strong className="text-slate-800">{defaultSpecs.hydraulicOilType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Fuel Tank Capacity</span>
                      <strong className="text-slate-800 font-mono">{machine.fuelTankCapacity} Liters Diesel</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Water Batching Tank</span>
                      <strong className="text-slate-800 font-mono">{defaultSpecs.waterTankCapacityLiters} Liters</strong>
                    </div>
                  </div>
                </div>

                {/* Emergency Hotline */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 text-amber-900">
                    <PhoneCall className="w-5 h-5 text-amber-700 shrink-0" />
                    <div>
                      <p className="font-bold">Operator 24/7 Breakdown & Support Hotline</p>
                      <p className="text-[11px] text-amber-700">
                        {settings.ownerName || 'Fleet Manager'}: <strong>{settings.phone || '+91 98795 00112'}</strong>
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded">
                    EMERGENCY
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'checklist' && (
            <div className="space-y-4">
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-xs text-orange-900 flex items-start gap-3">
                <CheckSquare className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-blue-950">Daily Pre-Start Operational Checklist</h4>
                  <p className="text-orange-800 text-[11px] mt-0.5">
                    Mandatory inspection guidelines for machine operator before starting concrete mixer operations.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dailyCheckpoints.map((chk, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 bg-white border border-slate-200 rounded-xl text-xs shadow-sm hover:border-blue-300 transition"
                  >
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-slate-700 leading-relaxed font-medium">{chk}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 print:hidden">
          <span>{settings.companyName} • Machinery Asset Management</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
