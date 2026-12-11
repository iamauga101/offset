/**
 * PressCostModel (MVC - Model Layer)
 * Core Offset Printing Equations:
 * - Paper & Waste calculation (Setup waste + Running waste % + Post-press/Binding waste)
 * - Plate validation & Plate cost
 * - Setup + Running + Ink cost for 1-color & 4-color presses (MOV, ROLAND, MO, GTO)
 * - Automatic Machine Optimization (Size Validation -> Cost Calc -> MIN selector)
 */

import { ImpositionModel } from './ImpositionModel.js';
import { inchToCm, parseSizeStr } from '../utils/formatters.js';

export class PressCostModel {
    /**
     * Compute default setup waste sheets for a single press job/signature
     */
    static computeDefaultSetupWaste(machine, sides, effTurnMethod, colorsFront, colorsBack = 0) {
        if (machine.isFourColorPress) {
            const sets = sides === 2 && effTurnMethod === 'sheetwise' ? 2 : 1;
            const maxC = sides === 2 ? Math.max(colorsFront, colorsBack) : colorsFront;
            if (maxC < 4 && Number(machine.defaultSetupWastePerColorUnder4) > 0) {
                const passes = sides === 1
                    ? colorsFront
                    : (effTurnMethod === 'workAndTurn' ? maxC : colorsFront + colorsBack);
                const perColor = Number(machine.defaultSetupWastePerColorUnder4);
                return {
                    sheets: perColor * passes,
                    text: `${perColor} แผ่น × ${passes} สี`
                };
            }
            const flat = Number(machine.defaultSetupWasteFlat) || 180;
            return {
                sheets: flat * sets,
                text: `${flat} แผ่น × ${sets} ชุดตั้งเครื่อง`
            };
        }

        const perColor = Number(machine.defaultSetupWastePerColor) || 50;
        let passes;
        if (sides === 1) passes = colorsFront;
        else if (effTurnMethod === 'workAndTurn') passes = Math.max(colorsFront, colorsBack);
        else passes = colorsFront + colorsBack;

        return {
            sheets: perColor * passes,
            text: `${perColor} แผ่น × ${passes} สี/รอบตั้งเครื่อง`
        };
    }

    /**
     * Compute setup cost for one plate-set on a machine given number of colors (1..4)
     * Matches OFFSET_SHEET.txt: MOV 4-color: C==4 ? 1200 : 300 * C
     */
    static computeMachineSetSetupCost(machine, colorsInSet) {
        const c = Math.max(1, Number(colorsInSet) || 1);
        if (machine.isFourColorPress) {
            if (c < 4 && Number(machine.setupRatePerColorUnder4) > 0) {
                return Number(machine.setupRatePerColorUnder4) * c;
            }
            return Number(machine.setupRate) || 0;
        }
        return (Number(machine.setupRate) || 0) * c;
    }

    /**
     * Pick best fitting plate on a machine for an imposed block (cols * itemHoriz cm x rows * itemVert cm)
     */
    static selectBestPlate(machine, cols, rows, itemHorizCm, itemVertCm, preferredPlateId = null) {
        const plates = machine.plates || [];
        if (plates.length === 0) {
            return { plate: { id: 'default', name: 'Plate มาตรฐาน', price: 0, wMm: 0, lMm: 0 }, fitsPlate: true };
        }

        const margin = Math.max(0, Number(machine.plateMarginMm) || 0);
        const bwMm = cols * itemHorizCm * 10;
        const bhMm = rows * itemVertCm * 10;
        const blockLong = Math.max(bwMm, bhMm);
        const blockShort = Math.min(bwMm, bhMm);

        const checkPlateFit = pl => {
            if (!pl.wMm || !pl.lMm) return true;
            const plLong = Math.max(pl.wMm, pl.lMm) - 2 * margin;
            const plShort = Math.min(pl.wMm, pl.lMm) - 2 * margin;
            return blockLong <= plLong + 0.05 && blockShort <= plShort + 0.05;
        };

        if (preferredPlateId) {
            const found = plates.find(p => p.id === preferredPlateId);
            if (found) {
                return { plate: found, fitsPlate: checkPlateFit(found), blockLong, blockShort, margin };
            }
        }

        // Auto-pick cheapest plate that fits the block
        const fitting = plates
            .filter(checkPlateFit)
            .sort((a, b) => a.price - b.price);

        if (fitting.length > 0) {
            return { plate: fitting[0], fitsPlate: true, blockLong, blockShort, margin };
        }

        // Fallback to largest plate if none strictly fit
        const largest = [...plates].sort((a, b) => (b.wMm * b.lMm) - (a.wMm * a.lMm))[0];
        return { plate: largest, fitsPlate: false, blockLong, blockShort, margin };
    }

    /**
     * Round factory paper reams according to mode ('exact' | 'half' | 'full')
     */
    static roundReams(rawReams, reamRoundMode = 'full') {
        if (reamRoundMode === 'half') return Math.ceil(rawReams * 2) / 2;
        if (reamRoundMode === 'full') return Math.ceil(rawReams);
        return rawReams;
    }

    /**
     * Evaluate a single Sheet / Cover print job on a specific machine & press sheet size
     */
    static evaluateSheetOnMachine(params, config) {
        const {
            machineKey,
            pressW_in,
            pressL_in,
            factoryW_in,
            factoryL_in,
            paperReamPrice,
            reamRoundMode = 'full',
            effJobW_cm,
            effJobL_cm,
            jobQty,
            sides = 1,
            turnMethod = 'workAndTurn',
            colorsFront = 4,
            colorsBack = 4,
            inkRate = 40,
            inkCalcMode = 'min',
            runningCalcMode = 'min',
            gripperCm = 1.0,
            gripperEdge = 'long',
            plateId = null,
            plateUnitPriceOverride = null,
            setupWasteOverride = null,
            runningWastePctOverride = null,
            extraPostPressWasteSheets = 0
        } = params;

        const machine = config.machines[machineKey];
        if (!machine) {
            return { valid: false, reason: 'ไม่พบข้อมูลเครื่องพิมพ์', alerts: [] };
        }

        const alerts = [];
        const pressW_cm = inchToCm(pressW_in);
        const pressL_cm = inchToCm(pressL_in);

        // 1. Validate machine max sheet dimensions
        const pShort = Math.min(pressW_in, pressL_in);
        const pLong = Math.max(pressW_in, pressL_in);
        const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
        const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);
        const exceedsMachineMax = pShort > mShort + 1e-6 || pLong > mLong + 1e-6;

        if (exceedsMachineMax) {
            alerts.push({
                level: 'warn',
                text: `<strong>แผ่นพิมพ์ใหญ่กว่าขนาดสูงสุดของเครื่องนี้</strong> — แผ่นพิมพ์ ${pressW_in} × ${pressL_in} นิ้ว แต่ ${machine.name} รับได้สูงสุด ${machine.maxSheetW} × ${machine.maxSheetL} นิ้ว`
            });
        }

        // 2. Factory -> Press sheet cut
        const factoryCut = ImpositionModel.calculateCutLayout(factoryW_in, factoryL_in, pressW_in, pressL_in);
        if (factoryCut.count < 1) {
            alerts.push({
                level: 'error',
                text: `<strong>แผ่นพิมพ์ใหญ่กว่ากระดาษโรงงาน</strong> — ตัดแผ่น ${pressW_in} × ${pressL_in} นิ้ว จากกระดาษ ${factoryW_in} × ${factoryL_in} นิ้ว ไม่ได้`
            });
        }

        // 3. Press sheet -> Job imposition
        let effTurnMethod = sides === 2 ? turnMethod : 'single';
        let jobCut = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effJobW_cm, effJobL_cm, {
            requireEven: sides === 2 && turnMethod === 'workAndTurn',
            gripperCm,
            gripperEdge
        });

        // Auto fallback from Work & Turn to Sheetwise if only odd single column fits
        if (sides === 2 && turnMethod === 'workAndTurn' && jobCut.count < 1) {
            const plainCut = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effJobW_cm, effJobL_cm, {
                requireEven: false,
                gripperCm,
                gripperEdge
            });
            if (plainCut.count >= 1) {
                jobCut = plainCut;
                effTurnMethod = 'sheetwise';
                alerts.push({
                    level: 'warn',
                    text: `<strong>กลับในตัว (Work & Turn) ทำไม่ได้กับขนาดนี้</strong> — วางได้ ${plainCut.count} ชิ้น/แผ่น แต่แบ่งคอลัมน์ซ้าย-ขวาเท่ากันไม่ได้ ระบบจึงสลับเป็น <strong>กลับนอก (Sheetwise)</strong> ให้อัตโนมัติ`
                });
            }
        } else if (sides === 2 && turnMethod === 'workAndTurn') {
            const chosen = jobCut.rotated ? jobCut.swappedInfo : jobCut.normalInfo;
            if (chosen?.evenAdjusted) {
                alerts.push({
                    level: 'warn',
                    text: `กลับในตัวต้องแบ่งซ้าย-ขวาเท่ากัน จึงตัดคอลัมน์เกินออก 1 คอลัมน์ เหลือ ${jobCut.count} ชิ้น/แผ่น (${jobCut.cols}×${jobCut.rows})`
                });
            }
        }

        if (jobCut.count < 1) {
            const altEdge = gripperEdge === 'long' ? 'short' : 'long';
            const altCut = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effJobW_cm, effJobL_cm, {
                requireEven: false,
                gripperCm,
                gripperEdge: altEdge
            });
            const altHint = altCut.count >= 1
                ? ` (หากเปลี่ยนเป็นป้อนด้าน${altEdge === 'short' ? 'สั้น' : 'ยาว'}เข้ากริปเปอร์ จะวางได้ ${altCut.count} ชิ้น/แผ่น)`
                : '';
            alerts.push({
                level: 'error',
                text: `<strong>ชิ้นงานใหญ่กว่าพื้นที่พิมพ์</strong> — งาน ${effJobW_cm} × ${effJobL_cm} ซม. ไม่พอดีแผ่นพิมพ์ ${pressW_in} × ${pressL_in} นิ้ว${altHint}`
            });
        }

        if (factoryCut.count < 1 || jobCut.count < 1) {
            return {
                valid: false,
                exceedsMachineMax,
                machineKey,
                machineName: machine.name,
                pressW_in,
                pressL_in,
                factoryCut,
                jobCut,
                reason: factoryCut.count < 1 ? 'แผ่นพิมพ์ใหญ่กว่ากระดาษโรงงาน' : 'ชิ้นงานใหญ่กว่าแผ่นพิมพ์',
                alerts
            };
        }

        // 4. Plate Selection & Fit Check
        const plateSel = this.selectBestPlate(machine, jobCut.cols, jobCut.rows, jobCut.itemHoriz, jobCut.itemVert, plateId);
        const selectedPlate = plateSel.plate;
        const plateUnitPrice = plateUnitPriceOverride !== null && plateUnitPriceOverride !== undefined
            ? Math.max(0, Number(plateUnitPriceOverride) || 0)
            : selectedPlate.price;

        if (!plateSel.fitsPlate) {
            const plLong = Math.max(selectedPlate.wMm, selectedPlate.lMm) - 2 * plateSel.margin;
            const plShort = Math.min(selectedPlate.wMm, selectedPlate.lMm) - 2 * plateSel.margin;
            alerts.push({
                level: 'warn',
                text: `<strong>บล็อกงานล้นพื้นที่เพลท</strong> — พื้นที่วางงาน ${plateSel.blockLong.toFixed(0)} × ${plateSel.blockShort.toFixed(0)} มม. แต่เพลท "${selectedPlate.name}" พิมพ์ได้ ${plLong.toFixed(0)} × ${plShort.toFixed(0)} มม.`
            });
        }

        // 5. Paper & Waste Calculation
        const effColorsBack = sides === 2 ? (effTurnMethod === 'workAndTurn' ? colorsFront : colorsBack) : 0;
        const autoSetupWaste = this.computeDefaultSetupWaste(machine, sides, effTurnMethod, colorsFront, effColorsBack);
        const setupWasteSheets = setupWasteOverride !== null && setupWasteOverride !== undefined
            ? Math.max(0, Number(setupWasteOverride) || 0)
            : autoSetupWaste.sheets;
        const runningWastePct = runningWastePctOverride !== null && runningWastePctOverride !== undefined
            ? Math.max(0, Number(runningWastePctOverride) || 0)
            : (Number(machine.defaultRunningWastePct) || 0);

        const netPressSheets = Math.ceil(jobQty / jobCut.count);
        const runningWasteSheets = Math.ceil(netPressSheets * (runningWastePct / 100));
        const extraWaste = Math.max(0, Number(extraPostPressWasteSheets) || 0);
        const totalWasteSheets = setupWasteSheets + runningWasteSheets + extraWaste;
        const totalPressSheets = netPressSheets + totalWasteSheets;

        const totalFactorySheets = Math.ceil(totalPressSheets / factoryCut.count);
        const rawReams = totalFactorySheets / 500;
        const billableReams = this.roundReams(rawReams, reamRoundMode);
        const totalPaperCost = billableReams * Math.max(0, Number(paperReamPrice) || 0);

        // 6. Plates + Setup + Running + Ink Calculation
        const inkRefArea = (machine.inkRefW > 0 && machine.inkRefL > 0)
            ? machine.inkRefW * machine.inkRefL
            : pressW_in * pressL_in;
        const inkSizeFactor = (pressW_in * pressL_in) / inkRefArea;
        const isWorkAndTurn = sides === 2 && effTurnMethod === 'workAndTurn';

        let totalPlates = 0;
        let setupCost = 0;
        let runningCost = 0;
        let inkCost = 0;
        let actualRuns = 0;
        let billableQ = 0;
        let runRuns = 0;

        if (sides === 1) {
            totalPlates = colorsFront;
            actualRuns = totalPressSheets;
            billableQ = Math.max(actualRuns, machine.minRuns);
            runRuns = runningCalcMode === 'actual' ? actualRuns : billableQ;
            const inkRuns = inkCalcMode === 'actual' ? actualRuns : billableQ;

            setupCost = this.computeMachineSetSetupCost(machine, colorsFront);
            runningCost = machine.isFourColorPress
                ? (runRuns / 1000) * machine.runningRate
                : (runRuns / 1000) * machine.runningRate * colorsFront;
            inkCost = (inkRuns / 1000) * inkRate * colorsFront * inkSizeFactor;
        } else if (isWorkAndTurn) {
            const maxColors = Math.max(colorsFront, effColorsBack);
            totalPlates = maxColors;
            actualRuns = totalPressSheets * 2;
            billableQ = Math.max(actualRuns, machine.minRuns);
            runRuns = runningCalcMode === 'actual' ? actualRuns : billableQ;
            const inkRuns = inkCalcMode === 'actual' ? actualRuns : billableQ;

            setupCost = this.computeMachineSetSetupCost(machine, maxColors);
            runningCost = machine.isFourColorPress
                ? (runRuns / 1000) * machine.runningRate
                : (runRuns / 1000) * machine.runningRate * maxColors;
            inkCost = (inkRuns / 1000) * inkRate * maxColors * inkSizeFactor;
        } else {
            // Sheetwise (กลับนอก)
            totalPlates = colorsFront + effColorsBack;
            actualRuns = totalPressSheets * 2;
            billableQ = Math.max(actualRuns, machine.minRuns);
            runRuns = runningCalcMode === 'actual' ? actualRuns : billableQ;
            const Q_side = billableQ / 2;
            const inkRunsPerSide = inkCalcMode === 'actual' ? totalPressSheets : Q_side;

            setupCost = this.computeMachineSetSetupCost(machine, colorsFront)
                + this.computeMachineSetSetupCost(machine, effColorsBack);
            runningCost = machine.isFourColorPress
                ? (runRuns / 1000) * machine.runningRate
                : ((runRuns / 2) / 1000) * machine.runningRate * totalPlates;
            inkCost = (inkRunsPerSide / 1000) * inkRate * totalPlates * inkSizeFactor;
        }

        const totalPlateCost = totalPlates * plateUnitPrice;
        const totalPressCost = setupCost + runningCost + inkCost;
        const componentTotalCost = totalPaperCost + totalPlateCost + totalPressCost;

        return {
            valid: true,
            exceedsMachineMax,
            fitsPlate: plateSel.fitsPlate,
            machineKey,
            machineName: machine.name,
            isFourColorPress: machine.isFourColorPress,
            minRuns: machine.minRuns,
            runningRate: machine.runningRate,
            pressW_in,
            pressL_in,
            factoryCut,
            jobCut,
            pressPerFactory: factoryCut.count,
            jobsPerPress: jobCut.count,
            effTurnMethod,
            isWorkAndTurn,
            colorsFront,
            colorsBack: effColorsBack,
            selectedPlate,
            plateUnitPrice,
            totalPlates,
            totalPlateCost,
            autoSetupWaste,
            setupWasteSheets,
            runningWastePct,
            runningWasteSheets,
            extraWasteSheets: extraWaste,
            totalWasteSheets,
            netPressSheets,
            totalPressSheets,
            totalFactorySheets,
            rawReams,
            billableReams,
            totalPaperCost,
            actualRuns,
            billableQ,
            runRuns,
            inkSizeFactor,
            setupCost,
            runningCost,
            inkCost,
            totalPressCost,
            componentTotalCost,
            alerts
        };
    }

    /**
     * Auto-Optimize across all machines in config for a Sheet or Cover component
     */
    static optimizeSheetMachine(baseParams, config) {
        const rankings = [];

        for (const key of config.machineOrder) {
            const machine = config.machines[key];
            if (!machine) continue;

            // Candidate press sizes that do not exceed machine's maxSheetW x maxSheetL
            const candidateSizes = new Set([machine.defaultPressSize]);
            (config.paperSizes?.pressPresets || []).forEach(pr => candidateSizes.add(pr.value));

            let bestForMachine = null;
            let lastInvalid = null;

            for (const sizeStr of candidateSizes) {
                const { w: pw, l: pl } = parseSizeStr(sizeStr, 18, 25);
                const pShort = Math.min(pw, pl);
                const pLong = Math.max(pw, pl);
                const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
                const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);

                if (pShort > mShort + 1e-6 || pLong > mLong + 1e-6) continue;

                const evalRes = this.evaluateSheetOnMachine({
                    ...baseParams,
                    machineKey: key,
                    pressW_in: pw,
                    pressL_in: pl,
                    plateId: null,
                    plateUnitPriceOverride: null,
                    setupWasteOverride: null,
                    runningWastePctOverride: null
                }, config);

                if (!evalRes.valid) {
                    lastInvalid = evalRes;
                    continue;
                }

                // Prefer fitting plates first, then lowest total component cost
                if (
                    !bestForMachine ||
                    (evalRes.fitsPlate && !bestForMachine.fitsPlate) ||
                    (evalRes.fitsPlate === bestForMachine.fitsPlate && evalRes.componentTotalCost < bestForMachine.componentTotalCost)
                ) {
                    bestForMachine = evalRes;
                }
            }

            if (bestForMachine) {
                rankings.push(bestForMachine);
            } else {
                rankings.push({
                    valid: false,
                    machineKey: key,
                    machineName: machine.name,
                    reason: lastInvalid?.reason || `ขนาดงานเกินขีดจำกัดเครื่อง (${machine.maxSheetW}×${machine.maxSheetL}")`
                });
            }
        }

        const validOptions = rankings
            .filter(r => r.valid)
            .sort((a, b) => {
                if (a.fitsPlate !== b.fitsPlate) return a.fitsPlate ? -1 : 1;
                return a.componentTotalCost - b.componentTotalCost;
            });

        const invalidOptions = rankings.filter(r => !r.valid);
        const sortedRankings = [...validOptions, ...invalidOptions];

        return {
            bestOption: validOptions[0] || null,
            rankings: sortedRankings
        };
    }

    /**
     * Evaluate a Book Inner Section across signatures on a specific machine & press size
     */
    static evaluateBookSectionOnMachine(params, config) {
        const {
            machineKey,
            pressW_in,
            pressL_in,
            factoryW_in,
            factoryL_in,
            paperReamPrice,
            reamRoundMode = 'full',
            effPageW_cm,
            effPageL_cm,
            pages,
            bookQty,
            bindingType = 'perfectBind',
            colors = 1,
            inkRate = 15,
            inkCalcMode = 'min',
            runningCalcMode = 'min',
            gripperCm = 1.0,
            gripperEdge = 'long'
        } = params;

        const machine = config.machines[machineKey];
        if (!machine) return { valid: false, reason: 'ไม่พบเครื่องพิมพ์' };

        const pShort = Math.min(pressW_in, pressL_in);
        const pLong = Math.max(pressW_in, pressL_in);
        const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
        const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);
        const exceedsMachineMax = pShort > mShort + 1e-6 || pLong > mLong + 1e-6;

        const factoryCut = ImpositionModel.calculateCutLayout(factoryW_in, factoryL_in, pressW_in, pressL_in);
        if (factoryCut.count < 1) {
            return {
                valid: false,
                machineKey,
                machineName: machine.name,
                reason: 'แผ่นพิมพ์ใหญ่กว่ากระดาษโรงงาน'
            };
        }

        const pressW_cm = inchToCm(pressW_in);
        const pressL_cm = inchToCm(pressL_in);

        const plainLayout = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effPageW_cm, effPageL_cm, {
            requireEven: false,
            gripperCm,
            gripperEdge
        });
        const evenLayout = ImpositionModel.calculateCutLayout(pressW_cm, pressL_cm, effPageW_cm, effPageL_cm, {
            requireEven: true,
            gripperCm,
            gripperEdge
        });

        const sigPlan = ImpositionModel.calculateSignaturePlan(pages, plainLayout, evenLayout, bindingType);
        if (!sigPlan.valid) {
            return {
                valid: false,
                machineKey,
                machineName: machine.name,
                reason: sigPlan.alerts[0]?.text || 'วางหน้าลงแผ่นพิมพ์ไม่ได้'
            };
        }

        const alerts = [...sigPlan.alerts];
        if (exceedsMachineMax) {
            alerts.push({
                level: 'warn',
                text: `แผ่นพิมพ์ ${pressW_in}×${pressL_in}" ใหญ่กว่าขนาดสูงสุดของ ${machine.name} (${machine.maxSheetW}×${machine.maxSheetL}")`
            });
        }

        const plateSel = this.selectBestPlate(
            machine,
            plainLayout.cols,
            plainLayout.rows,
            plainLayout.itemHoriz,
            plainLayout.itemVert
        );
        if (!plateSel.fitsPlate) {
            alerts.push({
                level: 'warn',
                text: `พื้นที่วางหน้าบนแผ่นพิมพ์ล้นเพลท "${plateSel.plate.name}"`
            });
        }

        const bs = config.bookSettings;
        const setupWastePerSig = Number(bs.sectionSetupWastePerSig) || 50;
        const bindingWastePerSig = Number(bs.bindingWastePerSig) || 40;
        const runWastePct = Number(machine.defaultRunningWastePct) || 2.5;

        const inkRefArea = (machine.inkRefW > 0 && machine.inkRefL > 0)
            ? machine.inkRefW * machine.inkRefL
            : pressW_in * pressL_in;
        const inkSizeFactor = (pressW_in * pressL_in) / inkRefArea;

        let totalNetPressSheets = 0;
        let totalSetupWasteSheets = 0;
        let totalBindingWasteSheets = 0;
        let totalRunningWasteSheets = 0;
        let totalPlates = 0;
        let totalSetupCost = 0;
        let totalRunningCost = 0;
        let totalInkCost = 0;
        let billableQPerFullSig = 0;

        // Helper to evaluate one signature batch (countSigs identical signatures)
        const addSigBatch = (countSigs, sheetsPerBookEach, method) => {
            if (countSigs <= 0) return;
            const netPerSig = Math.ceil(bookQty * sheetsPerBookEach);
            const isWT = method === 'workAndTurn';
            const plateSetsPerSig = isWT ? 1 : 2;
            // Setup waste scales with color passes/sets + binding waste per folding signature
            const colorWasteFactor = machine.isFourColorPress ? plateSetsPerSig : (colors * plateSetsPerSig);
            const sigSetupWaste = Math.max(setupWastePerSig, Math.round((setupWastePerSig * 0.5) * colorWasteFactor));
            const sigBindWaste = bindingWastePerSig;
            const sigRunWaste = Math.ceil(netPerSig * (runWastePct / 100));
            const grossSheetsPerSig = netPerSig + sigSetupWaste + sigBindWaste + sigRunWaste;

            const actualRunsPerSig = grossSheetsPerSig * 2; // Both sides printed
            const Q = Math.max(actualRunsPerSig, machine.minRuns);
            if (!isWT && sheetsPerBookEach === 1) billableQPerFullSig = Q;

            const runRuns = runningCalcMode === 'actual' ? actualRunsPerSig : Q;
            const platesPerSig = colors * plateSetsPerSig;

            const setupPerSig = this.computeMachineSetSetupCost(machine, colors) * plateSetsPerSig;
            let runningPerSig;
            let inkPerSig;

            if (isWT) {
                const inkRuns = inkCalcMode === 'actual' ? actualRunsPerSig : Q;
                runningPerSig = machine.isFourColorPress
                    ? (runRuns / 1000) * machine.runningRate
                    : (runRuns / 1000) * machine.runningRate * colors;
                inkPerSig = (inkRuns / 1000) * inkRate * colors * inkSizeFactor;
            } else {
                const inkRunsPerSide = inkCalcMode === 'actual' ? grossSheetsPerSig : (Q / 2);
                runningPerSig = machine.isFourColorPress
                    ? (runRuns / 1000) * machine.runningRate
                    : ((runRuns / 2) / 1000) * machine.runningRate * platesPerSig;
                inkPerSig = (inkRunsPerSide / 1000) * inkRate * platesPerSig * inkSizeFactor;
            }

            totalNetPressSheets += netPerSig * countSigs;
            totalSetupWasteSheets += sigSetupWaste * countSigs;
            totalBindingWasteSheets += sigBindWaste * countSigs;
            totalRunningWasteSheets += sigRunWaste * countSigs;
            totalPlates += platesPerSig * countSigs;
            totalSetupCost += setupPerSig * countSigs;
            totalRunningCost += runningPerSig * countSigs;
            totalInkCost += inkPerSig * countSigs;
        };

        // 1. Full signatures (Sheetwise)
        addSigBatch(sigPlan.fullSignatures, 1, 'sheetwise');

        // 2. Partial signatures (Work & Turn or Sheetwise)
        sigPlan.partialSignatures.forEach(ps => {
            addSigBatch(1, ps.sheetsPerBook, ps.method);
        });

        const totalWasteSheets = totalSetupWasteSheets + totalBindingWasteSheets + totalRunningWasteSheets;
        const totalPressSheets = totalNetPressSheets + totalWasteSheets;
        const totalFactorySheets = Math.ceil(totalPressSheets / factoryCut.count);
        const rawReams = totalFactorySheets / 500;
        const billableReams = this.roundReams(rawReams, reamRoundMode);
        const totalPaperCost = billableReams * Math.max(0, Number(paperReamPrice) || 0);

        const plateUnitPrice = plateSel.plate.price;
        const totalPlateCost = totalPlates * plateUnitPrice;
        const totalPressCost = totalSetupCost + totalRunningCost + totalInkCost;
        const componentTotalCost = totalPaperCost + totalPlateCost + totalPressCost;

        return {
            valid: true,
            exceedsMachineMax,
            fitsPlate: plateSel.fitsPlate,
            machineKey,
            machineName: machine.name,
            pressW_in,
            pressL_in,
            pressSizeStr: `${pressW_in}x${pressL_in}`,
            factoryCut,
            jobCut: plainLayout,
            pressPerFactory: factoryCut.count,
            sigPlan,
            selectedPlate: plateSel.plate,
            plateUnitPrice,
            totalPlates,
            totalPlateCost,
            totalNetPressSheets,
            totalSetupWasteSheets,
            totalBindingWasteSheets,
            totalRunningWasteSheets,
            totalWasteSheets,
            totalPressSheets,
            totalFactorySheets,
            rawReams,
            billableReams,
            totalPaperCost,
            billableQPerFullSig: billableQPerFullSig || machine.minRuns,
            setupCost: totalSetupCost,
            runningCost: totalRunningCost,
            inkCost: totalInkCost,
            totalPressCost,
            componentTotalCost,
            alerts
        };
    }

    /**
     * Auto-Optimize best machine for a Book Inner Section
     */
    static optimizeBookSectionMachine(baseParams, config) {
        const rankings = [];

        for (const key of config.machineOrder) {
            const machine = config.machines[key];
            if (!machine) continue;

            const candidateSizes = new Set([machine.defaultPressSize]);
            (config.paperSizes?.pressPresets || []).forEach(pr => candidateSizes.add(pr.value));

            let bestForMachine = null;
            let lastInvalid = null;

            for (const sizeStr of candidateSizes) {
                const { w: pw, l: pl } = parseSizeStr(sizeStr, 18, 25);
                const pShort = Math.min(pw, pl);
                const pLong = Math.max(pw, pl);
                const mShort = Math.min(machine.maxSheetW, machine.maxSheetL);
                const mLong = Math.max(machine.maxSheetW, machine.maxSheetL);

                if (pShort > mShort + 1e-6 || pLong > mLong + 1e-6) continue;

                const res = this.evaluateBookSectionOnMachine({
                    ...baseParams,
                    machineKey: key,
                    pressW_in: pw,
                    pressL_in: pl
                }, config);

                if (!res.valid) {
                    lastInvalid = res;
                    continue;
                }

                if (
                    !bestForMachine ||
                    (res.fitsPlate && !bestForMachine.fitsPlate) ||
                    (res.fitsPlate === bestForMachine.fitsPlate && res.componentTotalCost < bestForMachine.componentTotalCost)
                ) {
                    bestForMachine = res;
                }
            }

            if (bestForMachine) {
                rankings.push(bestForMachine);
            } else {
                rankings.push({
                    valid: false,
                    machineKey: key,
                    machineName: machine.name,
                    reason: lastInvalid?.reason || 'ขนาดไม่รองรับ'
                });
            }
        }

        const validOptions = rankings
            .filter(r => r.valid)
            .sort((a, b) => {
                if (a.fitsPlate !== b.fitsPlate) return a.fitsPlate ? -1 : 1;
                return a.componentTotalCost - b.componentTotalCost;
            });

        return {
            bestOption: validOptions[0] || null,
            rankings: [...validOptions, ...rankings.filter(r => !r.valid)]
        };
    }
}
