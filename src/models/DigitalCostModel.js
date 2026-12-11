/**
 * DigitalCostModel (MVC - Model Layer)
 * Core Digital Printing Equations (Fuji SC285, Fuji V180, Fuji V3060):
 * - Zero plates, zero setup/min-run cost
 * - Max sheet size 13x19" (adjustable in config) with 4-side unprintable margin
 * - 5 print modes: color_1, color_color, color_bw, bw_bw, bw_1
 * - Low waste (2-3% + small test sheets) & exact per-sheet paper costing by default
 * - Auto-Optimizer across Digital machines for Sheet, Cover, and Book Inner Sections
 */

import { ImpositionModel } from './ImpositionModel.js';
import { PressCostModel } from './PressCostModel.js';
import { inchToCm, parseSizeStr } from '../utils/formatters.js';

export const DIGITAL_PRINT_MODES = {
    color_1: { id: 'color_1', label: 'สี (หน้าเดียว)', sides: 1, needsColor: true },
    color_color: { id: 'color_color', label: 'สี + สี (หน้า-หลัง)', sides: 2, needsColor: true },
    color_bw: { id: 'color_bw', label: 'สี + ขาวดำ (หน้า-หลัง)', sides: 2, needsColor: true },
    bw_bw: { id: 'bw_bw', label: 'ขาวดำ + ขาวดำ (หน้า-หลัง)', sides: 2, needsColor: false },
    bw_1: { id: 'bw_1', label: 'ขาวดำ (หน้าเดียว)', sides: 1, needsColor: false }
};

export class DigitalCostModel {
    /**
     * Resolve meter click cost per 1 press sheet for a machine + printMode
     */
    static getClickInfo(machine, printMode = 'color_color') {
        const mode = DIGITAL_PRINT_MODES[printMode] || DIGITAL_PRINT_MODES.color_color;
        if (mode.needsColor && !machine.supportsColor) {
            return {
                valid: false,
                reason: `${machine.name} รองรับเฉพาะงานขาวดำ`,
                mode,
                clickCostPerSheet: 0,
                formulaText: ''
            };
        }

        const cRate = Number(machine.colorClickRate) || 0;
        const bRate = Number(machine.bwClickRate) || 0;
        let clickCostPerSheet = 0;
        let formulaText = '';

        switch (mode.id) {
            case 'color_1':
                clickCostPerSheet = cRate;
                formulaText = `${cRate} บาท/คลิก`;
                break;
            case 'color_color':
                clickCostPerSheet = cRate * 2;
                formulaText = `${cRate} + ${cRate} = ${(cRate * 2).toFixed(2)} บาท/แผ่น`;
                break;
            case 'color_bw':
                clickCostPerSheet = cRate + bRate;
                formulaText = `${cRate} + ${bRate} = ${(cRate + bRate).toFixed(2)} บาท/แผ่น`;
                break;
            case 'bw_bw':
                clickCostPerSheet = bRate * 2;
                formulaText = `${bRate} + ${bRate} = ${(bRate * 2).toFixed(2)} บาท/แผ่น`;
                break;
            case 'bw_1':
            default:
                clickCostPerSheet = bRate;
                formulaText = `${bRate} บาท/คลิก`;
                break;
        }

        return {
            valid: true,
            mode,
            clickCostPerSheet: +clickCostPerSheet.toFixed(4),
            formulaText
        };
    }

    /**
     * Map Offset-style (sides, colorsFront, colorsBack) into a Digital printMode (used in Hybrid Book!)
     */
    static mapOffsetSpecToDigitalMode(sides, colorsFront, colorsBack = 0) {
        const fColor = Number(colorsFront) > 1;
        const bColor = Number(colorsBack) > 1;
        if (Number(sides) === 1) {
            return fColor ? 'color_1' : 'bw_1';
        }
        if (fColor && bColor) return 'color_color';
        if (fColor || bColor) return 'color_bw';
        return 'bw_bw';
    }

    /**
     * Evaluate a Sheet or Book Cover on a specific Digital machine & press sheet size
     */
    static evaluateSheetOnDigital(params, config) {
        const {
            machineKey,
            pressW_in,
            pressL_in,
            factoryW_in,
            factoryL_in,
            paperReamPrice,
            reamRoundMode = 'exact',
            effJobW_cm,
            effJobL_cm,
            jobQty,
            printMode = 'color_color',
            marginCm = 0.4,
            setupWasteOverride = null,
            wastePctOverride = null,
            extraPostPressWasteSheets = 0
        } = params;

        const machine = config.digitalMachines?.[machineKey];
        if (!machine) return { valid: false, reason: 'ไม่พบข้อมูลเครื่องพิมพ์ Digital', alerts: [] };

        const alerts = [];
        const clickInfo = this.getClickInfo(machine, printMode);
        if (!clickInfo.valid) {
            return {
                valid: false,
                isDigital: true,
                machineKey,
                machineName: machine.name,
                reason: clickInfo.reason,
                alerts: [{ level: 'error', text: clickInfo.reason }]
            };
        }

        // Validate max sheet dimensions (13x19")
        const pShort = Math.min(pressW_in, pressL_in);
        const pLong = Math.max(pressW_in, pressL_in);
        const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
        const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);
        const exceedsMachineMax = pShort > mShort + 1e-6 || pLong > mLong + 1e-6;
        if (exceedsMachineMax) {
            alerts.push({
                level: 'warn',
                text: `แผ่นพิมพ์ ${pressW_in}×${pressL_in}" ใหญ่กว่าขนาดสูงสุดของ ${machine.name} (${machine.maxSheetW}×${machine.maxSheetL}")`
            });
        }

        // Factory -> Press sheet cut (also allow factory paper smaller than 31x43 if press size fits)
        const factoryCut = ImpositionModel.calculateCutLayout(factoryW_in, factoryL_in, pressW_in, pressL_in);
        if (factoryCut.count < 1) {
            alerts.push({
                level: 'error',
                text: `แผ่นพิมพ์ ${pressW_in}×${pressL_in}" ใหญ่กว่ากระดาษโรงงาน ${factoryW_in}×${factoryL_in}"`
            });
        }

        const pressW_cm = inchToCm(pressW_in);
        const pressL_cm = inchToCm(pressL_in);
        const jobCut = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effJobW_cm, effJobL_cm, {
            marginAllSidesCm: Math.max(0, Number(marginCm) || 0)
        });

        if (jobCut.count < 1) {
            alerts.push({
                level: 'error',
                text: `ชิ้นงาน ${effJobW_cm}×${effJobL_cm} ซม. ใหญ่กว่าพื้นที่พิมพ์ของแผ่น Digital ${pressW_in}×${pressL_in}" (หักขอบ ${Number(marginCm).toFixed(1)} ซม./ด้าน)`
            });
        }

        if (factoryCut.count < 1 || jobCut.count < 1) {
            return {
                valid: false,
                isDigital: true,
                exceedsMachineMax,
                machineKey,
                machineName: machine.name,
                pressW_in,
                pressL_in,
                factoryCut,
                jobCut,
                reason: factoryCut.count < 1 ? 'แผ่นพิมพ์ใหญ่กว่ากระดาษโรงงาน' : 'ชิ้นงานใหญ่กว่าแผ่น Digital (13×19")',
                alerts
            };
        }

        // Paper & Waste (low waste 2-3% + small setup test sheets)
        const setupWasteSheets = setupWasteOverride !== null && setupWasteOverride !== undefined
            ? Math.max(0, Number(setupWasteOverride) || 0)
            : (Number(machine.defaultSetupWasteSheets) || 5);
        const wastePct = wastePctOverride !== null && wastePctOverride !== undefined
            ? Math.max(0, Number(wastePctOverride) || 0)
            : (Number(machine.defaultWastePct) || 2.5);

        const netPressSheets = Math.ceil(jobQty / jobCut.count);
        const runningWasteSheets = Math.ceil(netPressSheets * (wastePct / 100));
        const extraWaste = Math.max(0, Number(extraPostPressWasteSheets) || 0);
        const totalWasteSheets = setupWasteSheets + runningWasteSheets + extraWaste;
        const totalPressSheets = netPressSheets + totalWasteSheets;

        // Exact fractional factory sheets for Digital when reamRoundMode === 'exact'
        const rawFactorySheets = totalPressSheets / factoryCut.count;
        const totalFactorySheets = Math.ceil(rawFactorySheets);
        const rawReams = (reamRoundMode === 'exact' ? rawFactorySheets : totalFactorySheets) / 500;
        const billableReams = PressCostModel.roundReams(rawReams, reamRoundMode);
        const totalPaperCost = billableReams * Math.max(0, Number(paperReamPrice) || 0);

        // Digital Print Cost = Total Press Sheets * Click Cost per Sheet (No plate, no setup fee)
        const totalPressCost = totalPressSheets * clickInfo.clickCostPerSheet;
        const componentTotalCost = totalPaperCost + totalPressCost;

        return {
            valid: true,
            isDigital: true,
            exceedsMachineMax,
            machineKey,
            machineName: machine.name,
            pressW_in,
            pressL_in,
            factoryCut,
            jobCut,
            pressPerFactory: factoryCut.count,
            jobsPerPress: jobCut.count,
            printMode: clickInfo.mode.id,
            printModeLabel: clickInfo.mode.label,
            sides: clickInfo.mode.sides,
            clickCostPerSheet: clickInfo.clickCostPerSheet,
            clickFormulaText: clickInfo.formulaText,
            totalPlates: 0,
            totalPlateCost: 0,
            setupWasteSheets,
            wastePct,
            runningWasteSheets,
            extraWasteSheets: extraWaste,
            totalWasteSheets,
            netPressSheets,
            totalPressSheets,
            totalFactorySheets,
            rawReams,
            billableReams,
            totalPaperCost,
            totalPressCost,
            componentTotalCost,
            alerts
        };
    }

    /**
     * Auto-Optimize across Digital machines (SC285, V180, V3060) & compatible digital press sizes
     */
    static optimizeDigitalSheet(baseParams, config) {
        const rankings = [];
        const dOrder = config.digitalOrder || ['SC285', 'V180', 'V3060'];
        const presets = (config.digitalSettings?.pressPresets || [{ value: '13x19' }, { value: '12x18' }]).map(p => p.value);

        for (const key of dOrder) {
            const machine = config.digitalMachines?.[key];
            if (!machine) continue;

            const candidateSizes = new Set([machine.defaultPressSize, ...presets]);
            let bestForMachine = null;
            let lastInvalid = null;

            for (const sizeStr of candidateSizes) {
                const { w: pw, l: pl } = parseSizeStr(sizeStr, 13, 19);
                const pShort = Math.min(pw, pl);
                const pLong = Math.max(pw, pl);
                const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
                const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);
                if (pShort > mShort + 1e-6 || pLong > mLong + 1e-6) continue;

                const res = this.evaluateSheetOnDigital({
                    ...baseParams,
                    machineKey: key,
                    pressW_in: pw,
                    pressL_in: pl,
                    setupWasteOverride: null,
                    wastePctOverride: null
                }, config);

                if (!res.valid) {
                    lastInvalid = res;
                    continue;
                }

                if (!bestForMachine || res.componentTotalCost < bestForMachine.componentTotalCost) {
                    bestForMachine = res;
                }
            }

            if (bestForMachine) {
                rankings.push(bestForMachine);
            } else {
                rankings.push({
                    valid: false,
                    isDigital: true,
                    machineKey: key,
                    machineName: machine.name,
                    reason: lastInvalid?.reason || `เกินขนาดสูงสุด ${machine.maxSheetW}×${machine.maxSheetL}"`
                });
            }
        }

        const validOptions = rankings.filter(r => r.valid).sort((a, b) => a.componentTotalCost - b.componentTotalCost);
        return {
            bestOption: validOptions[0] || null,
            rankings: [...validOptions, ...rankings.filter(r => !r.valid)]
        };
    }

    /**
     * Evaluate a Book Inner Section on a specific Digital machine (no signature plate penalty!)
     */
    static evaluateBookSectionOnDigital(params, config) {
        const {
            machineKey,
            pressW_in,
            pressL_in,
            factoryW_in,
            factoryL_in,
            paperReamPrice,
            reamRoundMode = 'exact',
            effPageW_cm,
            effPageL_cm,
            pages,
            bookQty,
            printMode = 'bw_bw', // 'color_color' | 'bw_bw' | 'color_1' | 'bw_1'
            marginCm = 0.4,
            bindingWasteSheets = 10
        } = params;

        const machine = config.digitalMachines?.[machineKey];
        if (!machine) return { valid: false, isDigital: true, reason: 'ไม่พบเครื่องพิมพ์ Digital' };

        const clickInfo = this.getClickInfo(machine, printMode);
        if (!clickInfo.valid) {
            return {
                valid: false,
                isDigital: true,
                machineKey,
                machineName: machine.name,
                reason: clickInfo.reason
            };
        }

        const factoryCut = ImpositionModel.calculateCutLayout(factoryW_in, factoryL_in, pressW_in, pressL_in);
        if (factoryCut.count < 1) {
            return { valid: false, isDigital: true, machineKey, machineName: machine.name, reason: 'แผ่นพิมพ์ใหญ่กว่ากระดาษโรงงาน' };
        }

        const pressW_cm = inchToCm(pressW_in);
        const pressL_cm = inchToCm(pressL_in);
        const pageCut = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effPageW_cm, effPageL_cm, {
            marginAllSidesCm: Math.max(0, Number(marginCm) || 0)
        });

        if (pageCut.count < 1) {
            return { valid: false, isDigital: true, machineKey, machineName: machine.name, reason: 'ขนาดหน้าหนังสือใหญ่กว่าแผ่น Digital' };
        }

        const pagesPerSide = pageCut.count;
        const pagesPerSheet = clickInfo.mode.sides === 2 ? pagesPerSide * 2 : pagesPerSide;
        const cleanPages = Math.max(1, Math.round(Number(pages) || 1));
        const sheetsPerBook = cleanPages / pagesPerSheet;
        const netPressSheets = Math.ceil(sheetsPerBook * bookQty);

        const setupWasteSheets = Number(machine.defaultSetupWasteSheets) || 5;
        const wastePct = Number(machine.defaultWastePct) || 2.5;
        const runningWasteSheets = Math.ceil(netPressSheets * (wastePct / 100));
        const bindWaste = Math.max(0, Number(bindingWasteSheets) || 0);
        const totalWasteSheets = setupWasteSheets + runningWasteSheets + bindWaste;
        const totalPressSheets = netPressSheets + totalWasteSheets;

        const rawFactorySheets = totalPressSheets / factoryCut.count;
        const totalFactorySheets = Math.ceil(rawFactorySheets);
        const rawReams = (reamRoundMode === 'exact' ? rawFactorySheets : totalFactorySheets) / 500;
        const billableReams = PressCostModel.roundReams(rawReams, reamRoundMode);
        const totalPaperCost = billableReams * Math.max(0, Number(paperReamPrice) || 0);

        const totalPressCost = totalPressSheets * clickInfo.clickCostPerSheet;
        const componentTotalCost = totalPaperCost + totalPressCost;

        // Folding signatures estimate for saddle-stitch/folding if needed
        const foldingSigsEstimate = Math.max(1, Math.ceil(cleanPages / Math.max(4, pagesPerSheet)));

        return {
            valid: true,
            isDigital: true,
            machineKey,
            machineName: machine.name,
            pressW_in,
            pressL_in,
            factoryCut,
            jobCut: pageCut,
            pressPerFactory: factoryCut.count,
            pagesPerSide,
            pagesPerSheet,
            sheetsPerBook,
            printMode: clickInfo.mode.id,
            printModeLabel: clickInfo.mode.label,
            clickCostPerSheet: clickInfo.clickCostPerSheet,
            clickFormulaText: clickInfo.formulaText,
            totalPlates: 0,
            totalPlateCost: 0,
            totalNetPressSheets: netPressSheets,
            totalWasteSheets,
            totalPressSheets,
            totalFactorySheets,
            billableReams,
            totalPaperCost,
            totalPressCost,
            componentTotalCost,
            sigPlan: {
                valid: true,
                pagesPerFullSig: pagesPerSheet,
                fullSignatures: Math.floor(cleanPages / pagesPerSheet),
                partialSignatures: [],
                totalFoldingSigsPerBook: foldingSigsEstimate
            },
            alerts: []
        };
    }

    /**
     * Auto-Optimize Digital machine for a Book Inner Section
     */
    static optimizeDigitalBookSection(baseParams, config) {
        const rankings = [];
        const dOrder = config.digitalOrder || ['SC285', 'V180', 'V3060'];
        const presets = (config.digitalSettings?.pressPresets || [{ value: '13x19' }, { value: '12x18' }]).map(p => p.value);

        for (const key of dOrder) {
            const machine = config.digitalMachines?.[key];
            if (!machine) continue;

            const candidateSizes = new Set([machine.defaultPressSize, ...presets]);
            let bestForMachine = null;
            let lastInvalid = null;

            for (const sizeStr of candidateSizes) {
                const { w: pw, l: pl } = parseSizeStr(sizeStr, 13, 19);
                const pShort = Math.min(pw, pl);
                const pLong = Math.max(pw, pl);
                const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
                const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);
                if (pShort > mShort + 1e-6 || pLong > mLong + 1e-6) continue;

                const res = this.evaluateBookSectionOnDigital({
                    ...baseParams,
                    machineKey: key,
                    pressW_in: pw,
                    pressL_in: pl
                }, config);

                if (!res.valid) {
                    lastInvalid = res;
                    continue;
                }
                if (!bestForMachine || res.componentTotalCost < bestForMachine.componentTotalCost) {
                    bestForMachine = res;
                }
            }

            if (bestForMachine) rankings.push(bestForMachine);
            else rankings.push({ valid: false, isDigital: true, machineKey: key, machineName: machine.name, reason: lastInvalid?.reason || 'ไม่รองรับ' });
        }

        const validOptions = rankings.filter(r => r.valid).sort((a, b) => a.componentTotalCost - b.componentTotalCost);
        return {
            bestOption: validOptions[0] || null,
            rankings: [...validOptions, ...rankings.filter(r => !r.valid)]
        };
    }
}
