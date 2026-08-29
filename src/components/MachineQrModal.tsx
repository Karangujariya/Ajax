import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { MachineAsset, Language, CompanySettings, StaffMember } from '../types/erp';
import { getTranslation } from '../utils/translations';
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
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'specs' | 'checklist' | 'sticker'>('specs');

  useEffect(() => {
    if (!machine) return;

    // Create a structured technical JSON spec summary or direct URL for QR
    const qrPayload = JSON.stringify({
      org: settings.companyName,
      code: machine.code,
      name: machine.name,
      regNo: machine.registrationNumber,
      chassisNo: machine.chassisNumber,
      engineNo: machine.engineNumber,
      type: machine.type,
      hmr: machine.currentHMR,
      site: machine.currentSite,
      fuelCap: `${machine.fuelTankCapacity}L`,
      rateLph: `${machine.standardHourlyFuelConsumption} L/hr`,
      emergency: settings.phone,
    });

    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('QR generation error:', err));
  }, [machine, settings]);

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

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR-${machine.code}-TechSpec.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 print:border-none print:shadow-none print:max-w-none print:max-h-none">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-600/30 border border-blue-500/40 text-blue-300">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2 py-0.5 bg-blue-500/20 text-blue-300 font-bold rounded border border-blue-500/30">
                  {machine.code}
                </span>
                <h2 className="text-base font-bold text-white tracking-tight">
                  {machine.name}
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                {getTranslation(lang, 'qrSpecSheet')} • {machine.registrationNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{getTranslation(lang, 'printCabinSticker')}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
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
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Technical Specs
          </button>
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
              activeTab === 'checklist'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Daily Checklist
          </button>
          <button
            onClick={() => setActiveTab('sticker')}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
              activeTab === 'sticker'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Cabin QR Sticker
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
              <p className="font-bold text-blue-700 font-mono">{machine.nextServiceHMR} hrs</p>
            </div>
          </div>

          {activeTab === 'specs' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* QR Code Card */}
              <div className="md:col-span-1 flex flex-col items-center justify-center p-5 bg-slate-900 rounded-2xl text-white text-center shadow-md">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-2">
                  Asset Telemetry QR
                </p>
                <div className="bg-white p-2.5 rounded-xl shadow-inner mb-3">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt={`${machine.code} QR`} className="w-44 h-44 object-contain" />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-slate-400 text-xs">
                      Generating QR...
                    </div>
                  )}
                </div>
                <p className="text-xs font-mono font-bold text-white tracking-widest uppercase">
                  {machine.code}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Scan for live operator telemetry & specs
                </p>
                <button
                  onClick={handleDownloadQr}
                  className="mt-3 flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition w-full justify-center"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{getTranslation(lang, 'downloadQrPng')}</span>
                </button>
              </div>

              {/* Technical Specifications Matrix */}
              <div className="md:col-span-2 space-y-4">
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800">
                    <Gauge className="w-4 h-4 text-blue-600" />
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
                    <Droplets className="w-4 h-4 text-blue-600" />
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
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 flex items-start gap-3">
                <CheckSquare className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-blue-950">Daily Pre-Start Operational Checklist</h4>
                  <p className="text-blue-800 text-[11px] mt-0.5">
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

          {/* Cabin Sticker Printable View */}
          {activeTab === 'sticker' && (
            <div className="space-y-4">
              <div className="max-w-xl mx-auto bg-white border-2 border-dashed border-slate-300 p-6 rounded-2xl text-slate-900 shadow-sm print:border-solid print:border-2 print:border-black">
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                  <div>
                    <h3 className="font-black text-xl tracking-tight uppercase text-slate-900">
                      {settings.companyName || 'HEAVY MACHINERY FLEET'}
                    </h3>
                    <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                      HEAVY MACHINERY CABIN ASSET CARD
                    </p>
                  </div>
                  <span className="text-2xl font-black text-white bg-slate-900 px-3 py-1 rounded-lg font-mono">
                    {machine.code}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4 my-4 items-center">
                  <div className="col-span-1 flex flex-col items-center">
                    {qrDataUrl && <img src={qrDataUrl} alt="QR" className="w-32 h-32 border border-slate-200 p-1 rounded" />}
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 mt-1">
                      SCAN FOR OPERATOR SPECS
                    </span>
                  </div>
                  <div className="col-span-2 space-y-1.5 text-xs">
                    <p className="font-bold text-slate-900 text-sm">{machine.name}</p>
                    <p className="text-slate-600 font-mono">Reg: <strong>{machine.registrationNumber}</strong></p>
                    <p className="text-slate-600 font-mono">Batch Capacity: <strong>{defaultSpecs.drumCapacityM3} m³</strong></p>
                    <p className="text-slate-600">Engine Oil: <strong>{defaultSpecs.engineOilType}</strong></p>
                    <p className="text-slate-600">Hydraulic: <strong>{defaultSpecs.hydraulicOilType}</strong></p>
                    <p className="text-amber-800 font-bold text-xs bg-amber-50 p-1 rounded border border-amber-200">
                      Emergency: {settings.phone || '+91 98795 00112'}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-900 text-white text-[10px] p-2 rounded-lg text-center font-bold tracking-wider uppercase">
                  STICK INSIDE MACHINE CABIN DASHBOARD • KEEP CLEAN
                </div>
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
