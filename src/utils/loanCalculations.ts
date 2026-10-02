/**
 * Automated Loan & Monthly Interest Calculations Engine for ARGO 4000 ERP
 * Supports reducing balance amortization, flat-rate calculations, and automated monthly interest splits.
 */

export interface AmortizationRow {
  installmentNo: number;
  dueDate: string;
  openingBalance: number;
  emiAmount: number;
  principalPortion: number;
  interestPortion: number;
  closingBalance: number;
}

export interface LoanCalculationSummary {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  monthlyInterestEstimate: number;
  totalInterestPayable: number;
  totalRepayment: number;
  effectiveMonthlyRate: number;
}

/**
 * Calculates the monthly EMI amount using standard reducing balance formula or flat rate
 */
export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  method: 'reducing' | 'flat' = 'reducing'
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRatePercent <= 0) return Math.round(principal / tenureMonths);

  if (method === 'flat') {
    const totalInterest = principal * (annualRatePercent / 100) * (tenureMonths / 12);
    const totalAmount = principal + totalInterest;
    return Math.round(totalAmount / tenureMonths);
  }

  // Reducing Balance Formula: E = P * r * (1+r)^N / ((1+r)^N - 1)
  const monthlyRate = annualRatePercent / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  if (factor === 1 || isNaN(factor)) return Math.round(principal / tenureMonths);

  const emi = (principal * monthlyRate * factor) / (factor - 1);
  return Math.round(emi);
}

/**
 * Calculates single month's interest on an outstanding balance
 */
export function calculateMonthlyInterest(
  outstandingBalance: number,
  annualRatePercent: number
): number {
  if (outstandingBalance <= 0 || annualRatePercent <= 0) return 0;
  const monthlyRate = annualRatePercent / 12 / 100;
  return Math.round(outstandingBalance * monthlyRate);
}

/**
 * Automatically breaks down an EMI payment into principal and interest portions
 * based on current outstanding balance and annual interest rate.
 */
export function calculateEmiPortions(
  outstandingBalance: number,
  emiAmount: number,
  annualRatePercent: number,
  method: 'reducing' | 'flat' = 'reducing',
  totalPrincipal?: number,
  totalTenureMonths?: number
): { principalPortion: number; interestPortion: number } {
  if (emiAmount <= 0) return { principalPortion: 0, interestPortion: 0 };

  if (method === 'flat' && totalPrincipal && totalTenureMonths && totalTenureMonths > 0) {
    const totalInterest = totalPrincipal * (annualRatePercent / 100) * (totalTenureMonths / 12);
    const monthlyInterest = Math.round(totalInterest / totalTenureMonths);
    const interestPortion = Math.min(emiAmount, monthlyInterest);
    const principalPortion = Math.max(0, emiAmount - interestPortion);
    return { principalPortion, interestPortion };
  }

  const interestPortion = Math.min(
    emiAmount,
    calculateMonthlyInterest(outstandingBalance, annualRatePercent)
  );
  const principalPortion = Math.max(0, emiAmount - interestPortion);

  return { principalPortion, interestPortion };
}

/**
 * Generates a full month-by-month amortization schedule for a loan
 */
export function generateAmortizationSchedule(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  startDateStr: string = new Date().toISOString().split('T')[0],
  method: 'reducing' | 'flat' = 'reducing',
  monthlyEmiOverride?: number
): AmortizationRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];

  const emi = monthlyEmiOverride && monthlyEmiOverride > 0
    ? monthlyEmiOverride
    : calculateMonthlyEmi(principal, annualRatePercent, tenureMonths, method);

  const schedule: AmortizationRow[] = [];
  let currentBalance = principal;

  const baseDate = new Date(startDateStr);
  const validBaseDate = isNaN(baseDate.getTime()) ? new Date() : baseDate;

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = new Date(validBaseDate);
    dueDate.setMonth(dueDate.getMonth() + i - 1);
    const dueDateFormatted = dueDate.toISOString().split('T')[0];

    let interestPart = 0;
    let principalPart = 0;

    if (method === 'flat') {
      const totalInterest = principal * (annualRatePercent / 100) * (tenureMonths / 12);
      interestPart = Math.round(totalInterest / tenureMonths);
      principalPart = Math.min(currentBalance, Math.round(principal / tenureMonths));
    } else {
      interestPart = calculateMonthlyInterest(currentBalance, annualRatePercent);
      principalPart = Math.max(0, emi - interestPart);
      if (i === tenureMonths || principalPart > currentBalance) {
        principalPart = currentBalance;
      }
    }

    const effectiveEmi = principalPart + interestPart;
    const closing = Math.max(0, currentBalance - principalPart);

    schedule.push({
      installmentNo: i,
      dueDate: dueDateFormatted,
      openingBalance: currentBalance,
      emiAmount: effectiveEmi,
      principalPortion: principalPart,
      interestPortion: interestPart,
      closingBalance: closing,
    });

    currentBalance = closing;
    if (currentBalance <= 0) break;
  }

  return schedule;
}

/**
 * Produces comprehensive loan summary with interest metrics
 */
export function getLoanCalculationSummary(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  method: 'reducing' | 'flat' = 'reducing'
): LoanCalculationSummary {
  const monthlyEmi = calculateMonthlyEmi(principal, annualRatePercent, tenureMonths, method);
  const totalRepayment = monthlyEmi * tenureMonths;
  const totalInterestPayable = Math.max(0, totalRepayment - principal);
  const monthlyInterestEstimate = tenureMonths > 0 ? Math.round(totalInterestPayable / tenureMonths) : 0;
  const effectiveMonthlyRate = annualRatePercent / 12;

  return {
    principal,
    annualRate: annualRatePercent,
    tenureMonths,
    monthlyEmi,
    monthlyInterestEstimate,
    totalInterestPayable,
    totalRepayment,
    effectiveMonthlyRate,
  };
}

export interface PrepaymentSimulationResult {
  originalRemainingBalance: number;
  prepaymentAmount: number;
  revisedBalance: number;
  strategy: 'reduce_tenure' | 'reduce_emi';
  originalRemainingEmis: number;
  newRemainingEmis: number;
  tenureMonthsSaved: number;
  originalMonthlyEmi: number;
  newMonthlyEmi: number;
  monthlyEmiReduction: number;
  originalFutureInterest: number;
  newFutureInterest: number;
  totalInterestSaved: number;
  percentageInterestSaved: number;
  revisedSchedule: AmortizationRow[];
}

/**
 * Simulates a lump-sum pre-payment on an existing loan.
 * Allows comparing tenure reduction vs monthly EMI reduction with exact interest savings.
 */
export function simulatePrepayment(
  currentBalance: number,
  annualRatePercent: number,
  originalEmi: number,
  remainingMonths: number,
  prepaymentAmount: number,
  strategy: 'reduce_tenure' | 'reduce_emi' = 'reduce_tenure',
  startDateStr: string = new Date().toISOString().split('T')[0]
): PrepaymentSimulationResult {
  const actualPrepayment = Math.min(Math.max(0, prepaymentAmount), currentBalance);
  const revisedBalance = Math.max(0, currentBalance - actualPrepayment);
  const monthlyRate = annualRatePercent / 12 / 100;

  // Calculate future interest without prepayment
  let unadjustedFutureInterest = 0;
  let tempBal = currentBalance;
  for (let m = 0; m < remainingMonths && tempBal > 0; m++) {
    const interest = Math.round(tempBal * monthlyRate);
    const principalPaid = Math.min(tempBal, Math.max(0, originalEmi - interest));
    unadjustedFutureInterest += interest;
    tempBal = Math.max(0, tempBal - principalPaid);
  }

  let newRemainingEmis = remainingMonths;
  let newMonthlyEmi = originalEmi;
  let newFutureInterest = 0;
  const revisedSchedule: AmortizationRow[] = [];

  const baseDate = new Date(startDateStr);
  const validBaseDate = isNaN(baseDate.getTime()) ? new Date() : baseDate;

  if (revisedBalance <= 0) {
    newRemainingEmis = 0;
    newMonthlyEmi = 0;
  } else if (strategy === 'reduce_tenure') {
    // Keep same monthly EMI, calculate how fast it finishes
    let bal = revisedBalance;
    let monthIdx = 1;
    while (bal > 0 && monthIdx <= remainingMonths * 2) {
      const dueDate = new Date(validBaseDate);
      dueDate.setMonth(dueDate.getMonth() + monthIdx);
      const interestPart = Math.round(bal * monthlyRate);
      const principalPart = Math.min(bal, Math.max(0, originalEmi - interestPart));
      const closing = Math.max(0, bal - principalPart);
      const effectiveEmi = principalPart + interestPart;

      newFutureInterest += interestPart;
      revisedSchedule.push({
        installmentNo: monthIdx,
        dueDate: dueDate.toISOString().split('T')[0],
        openingBalance: bal,
        emiAmount: effectiveEmi,
        principalPortion: principalPart,
        interestPortion: interestPart,
        closingBalance: closing,
      });

      bal = closing;
      if (bal <= 0) {
        newRemainingEmis = monthIdx;
        break;
      }
      monthIdx++;
    }
  } else {
    // Strategy: reduce EMI (keep same remaining months)
    newMonthlyEmi = calculateMonthlyEmi(revisedBalance, annualRatePercent, remainingMonths, 'reducing');
    let bal = revisedBalance;
    for (let m = 1; m <= remainingMonths && bal > 0; m++) {
      const dueDate = new Date(validBaseDate);
      dueDate.setMonth(dueDate.getMonth() + m);
      const interestPart = Math.round(bal * monthlyRate);
      const principalPart = Math.min(bal, Math.max(0, newMonthlyEmi - interestPart));
      const closing = Math.max(0, bal - principalPart);
      const effectiveEmi = principalPart + interestPart;

      newFutureInterest += interestPart;
      revisedSchedule.push({
        installmentNo: m,
        dueDate: dueDate.toISOString().split('T')[0],
        openingBalance: bal,
        emiAmount: effectiveEmi,
        principalPortion: principalPart,
        interestPortion: interestPart,
        closingBalance: closing,
      });

      bal = closing;
    }
    newRemainingEmis = remainingMonths;
  }

  const totalInterestSaved = Math.max(0, unadjustedFutureInterest - newFutureInterest);
  const percentageInterestSaved = unadjustedFutureInterest > 0
    ? Math.round((totalInterestSaved / unadjustedFutureInterest) * 100)
    : 0;

  return {
    originalRemainingBalance: currentBalance,
    prepaymentAmount: actualPrepayment,
    revisedBalance,
    strategy,
    originalRemainingEmis: remainingMonths,
    newRemainingEmis,
    tenureMonthsSaved: Math.max(0, remainingMonths - newRemainingEmis),
    originalMonthlyEmi: originalEmi,
    newMonthlyEmi,
    monthlyEmiReduction: Math.max(0, originalEmi - newMonthlyEmi),
    originalFutureInterest: unadjustedFutureInterest,
    newFutureInterest,
    totalInterestSaved,
    percentageInterestSaved,
    revisedSchedule,
  };
}

export interface ForeclosureCalculationResult {
  outstandingPrincipal: number;
  foreclosureChargePercent: number;
  foreclosureChargeAmount: number;
  gstOnCharge: number;
  totalForeclosureSettlement: number;
  futureInterestAvoided: number;
  netCompanySavings: number;
  remainingEmisAvoided: number;
}

/**
 * Calculates complete loan foreclosure settlement details including charges, GST, and net interest avoided.
 */
export function calculateForeclosureSummary(
  outstandingPrincipal: number,
  annualRatePercent: number,
  monthlyEmi: number,
  remainingEmis: number,
  chargePercent: number = 2.0
): ForeclosureCalculationResult {
  const chargeAmount = Math.round((outstandingPrincipal * chargePercent) / 100);
  const gst = Math.round(chargeAmount * 0.18); // 18% GST on financial bank charges
  const totalSettlement = outstandingPrincipal + chargeAmount + gst;

  const totalRemainingScheduledRepayment = monthlyEmi * remainingEmis;
  const futureInterestAvoided = Math.max(0, totalRemainingScheduledRepayment - outstandingPrincipal);
  const netSavings = Math.max(0, futureInterestAvoided - (chargeAmount + gst));

  return {
    outstandingPrincipal,
    foreclosureChargePercent: chargePercent,
    foreclosureChargeAmount: chargeAmount,
    gstOnCharge: gst,
    totalForeclosureSettlement: totalSettlement,
    futureInterestAvoided,
    netCompanySavings: netSavings,
    remainingEmisAvoided: remainingEmis,
  };
}
