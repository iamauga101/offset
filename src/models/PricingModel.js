/**
 * PricingModel (MVC - Model Layer)
 * Calculates Margin vs Markup pricing, Customer Welfare Rebate (สวัสดิการลูกค้า),
 * and VAT 3 modes (No VAT, +VAT 7%, VAT Inclusive).
 *
 * Key Equation from OFFSET_SHEET.txt / OFFSET_BOOK.txt:
 *   Selling Price (Pre-VAT) = Total Cost / (100% - Margin% - Welfare%)
 *   Welfare Rebate is always deducted from Selling Price (Pre-VAT) so profit is preserved.
 */

export class PricingModel {
    static calculate({
        totalCost = 0,
        quantity = 1,
        profitPct = 35,
        profitMethod = 'margin',
        welfarePct = 0,
        vatMode = 'add',
        vatRatePct = 7,
        vatInclusiveMode = 'preserveProfit'
    }) {
        const cost = Math.max(0, Number(totalCost) || 0);
        const qty = Math.max(1, Number(quantity) || 1);
        const pPct = Math.max(0, Number(profitPct) || 0);
        const wPct = Math.max(0, Math.min(80, Number(welfarePct) || 0));
        const vr = Math.max(0, Number(vatRatePct) || 0) / 100;
        const cleanVatMode = ['none', 'add', 'inclusive'].includes(vatMode) ? vatMode : 'add';

        const applyVat = basePreVat => {
            if (cleanVatMode === 'none') {
                return { preVat: basePreVat, vatAmount: 0, netTotal: basePreVat, profitReducedByVat: false };
            }
            if (cleanVatMode === 'add') {
                const vat = basePreVat * vr;
                return { preVat: basePreVat, vatAmount: vat, netTotal: basePreVat + vat, profitReducedByVat: false };
            }
            // cleanVatMode === 'inclusive'
            if (vatInclusiveMode === 'absorbVat') {
                // Legacy HTML mode: basePreVat treated as VAT-inclusive total
                const pre = basePreVat / (1 + vr);
                return { preVat: pre, vatAmount: basePreVat - pre, netTotal: basePreVat, profitReducedByVat: true };
            }
            // Default spec (.txt): total bill = basePreVat * (1 + vr) so stripping VAT leaves exact basePreVat
            const net = basePreVat * (1 + vr);
            return { preVat: basePreVat, vatAmount: net - basePreVat, netTotal: net, profitReducedByVat: false };
        };

        // --- Option A: Margin ---
        const combinedMarginPct = Math.min(99, pPct + wPct);
        const effectiveMarginPct = Math.max(0, combinedMarginPct - wPct);
        const marginBasePrice = combinedMarginPct > 0
            ? cost / (1 - combinedMarginPct / 100)
            : cost;
        const marginVatObj = applyVat(marginBasePrice);
        const marginWelfareAmt = marginVatObj.preVat * (wPct / 100);
        const marginNetProfit = marginVatObj.preVat - marginWelfareAmt - cost;

        // --- Option B: Markup ---
        const targetAfterWelfare = cost * (1 + pPct / 100);
        const safeWelfarePct = Math.min(95, wPct);
        const markupBasePrice = safeWelfarePct > 0
            ? targetAfterWelfare / (1 - safeWelfarePct / 100)
            : targetAfterWelfare;
        const markupVatObj = applyVat(markupBasePrice);
        const markupWelfareAmt = markupVatObj.preVat * (wPct / 100);
        const markupNetProfit = markupVatObj.preVat - markupWelfareAmt - cost;

        const marginResult = {
            method: 'margin',
            label: `Margin ${effectiveMarginPct}%${wPct > 0 ? ` + สวัสดิการ ${wPct}%` : ''}`,
            basePrice: marginBasePrice,
            preVat: marginVatObj.preVat,
            vatAmount: marginVatObj.vatAmount,
            netTotal: marginVatObj.netTotal,
            welfareAmount: marginWelfareAmt,
            profitAmount: marginNetProfit,
            unitPreVat: marginVatObj.preVat / qty,
            unitNet: marginVatObj.netTotal / qty,
            profitReducedByVat: marginVatObj.profitReducedByVat
        };

        const markupResult = {
            method: 'markup',
            label: `Markup ${pPct}%${wPct > 0 ? ` + สวัสดิการ ${wPct}%` : ''}`,
            basePrice: markupBasePrice,
            preVat: markupVatObj.preVat,
            vatAmount: markupVatObj.vatAmount,
            netTotal: markupVatObj.netTotal,
            welfareAmount: markupWelfareAmt,
            profitAmount: markupNetProfit,
            unitPreVat: markupVatObj.preVat / qty,
            unitNet: markupVatObj.netTotal / qty,
            profitReducedByVat: markupVatObj.profitReducedByVat
        };

        const active = profitMethod === 'markup' ? markupResult : marginResult;

        return {
            totalCost: cost,
            costPerUnit: cost / qty,
            quantity: qty,
            profitPct: pPct,
            welfarePct: wPct,
            vatMode: cleanVatMode,
            vatRatePct: Number(vatRatePct) || 0,
            vatInclusiveMode,
            includeVat: cleanVatMode !== 'none',
            margin: marginResult,
            markup: markupResult,
            active
        };
    }
}
