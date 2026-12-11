/**
 * SheetEstimatorModel (MVC - Model Layer)
 * Manages state and calculation pipeline for Offset Sheet jobs
 * (ใบปลิว, แผ่นพับ, โบรชัวร์, โปสเตอร์, นามบัตร)
 */

import { PressCostModel } from './PressCostModel.js';
import { PricingModel } from './PricingModel.js';
import { clone, formatMoney, formatInt, newId, parseSizeStr } from '../utils/formatters.js';

export class SheetEstimatorModel {
    constructor(configModel) {
        this.configModel = configModel;
        this.state = this.createDefaultState();
    }

    createDefaultState() {
        const cfg = this.configModel.getConfig();
        const g = cfg.general;
        const defaultPaper = cfg.paperCatalog.find(p => p.id === 'art_130') || cfg.paperCatalog[0];
        const { w: fw, l: fl } = parseSizeStr(defaultPaper?.factorySize || '25x36', 25, 36);

        return {
            jobTitle: 'ใบปลิวประชาสัมพันธ์ A4',
            jobSizePreset: '21x29.7',
            jobW: 21,
            jobL: 29.7,
            jobQty: 3000,
            bleedAllowance: g.defaultBleedCm,

            machineSelection: g.defaultMachineSelection || 'AUTO', // 'AUTO' or machineKey ('MOV', 'ROLAND', etc.)
            printSides: 2,
            turnMethod: 'workAndTurn',
            colorsFront: 4,
            colorsBack: 4,
            inkLevelId: 'ink2',
            inkCalcMode: 'min',
            runningCalcMode: 'min',
            plateId: null,
            plateUnitPriceManual: null,

            paperCatalogId: defaultPaper?.id || 'custom',
            paperName: defaultPaper?.name || 'อาร์ตมัน 130 แกรม',
            paperReamPrice: defaultPaper?.reamPrice ?? 1450,
            factoryPaperPreset: defaultPaper?.factorySize || '25x36',
            factoryW: fw,
            factoryL: fl,
            pressPaperPreset: '18x25',
            pressW: 18,
            pressL: 25,

            gripperMarginCm: g.defaultGripperCm,
            gripperEdge: g.defaultGripperEdge,
            setupWasteManual: null,
            runningWastePctManual: null,
            extraPostPressWasteSheets: 0,
            reamRoundMode: g.defaultReamRoundMode,

            costArtwork: 0,
            coatingDetail: 'เคลือบ UV / ลามิเนต',
            coatingMode: 'lump',
            costCoating: 0,
            foldingDetail: 'ค่าพับ / ตัดเจี๊ยน',
            foldingMode: 'lump',
            costFolding: 300,
            customPostPressItems: [],

            profitPct: g.defaultProfitPct,
            profitMethod: g.defaultProfitMethod,
            welfarePct: g.defaultWelfarePct,
            vatMode: 'add'
        };
    }

    resetState() {
        this.state = this.createDefaultState();
        return this.state;
    }

    updateState(patch) {
        Object.assign(this.state, patch);
        // Enforce Work & Turn back color lock
        if (Number(this.state.printSides) === 2 && this.state.turnMethod === 'workAndTurn') {
            this.state.colorsBack = this.state.colorsFront;
        }
    }

    selectPaperFromCatalog(paperId) {
        const cfg = this.configModel.getConfig();
        if (paperId === 'custom') {
            this.state.paperCatalogId = 'custom';
            return;
        }
        const found = cfg.paperCatalog.find(p => p.id === paperId);
        if (!found) return;
        const { w, l } = parseSizeStr(found.factorySize, 25, 36);
        this.state.paperCatalogId = found.id;
        this.state.paperName = found.name;
        this.state.paperReamPrice = found.reamPrice;
        this.state.factoryPaperPreset = found.factorySize;
        this.state.factoryW = w;
        this.state.factoryL = l;
    }

    selectMachine(machineSelection) {
        const cfg = this.configModel.getConfig();
        this.state.machineSelection = machineSelection;
        this.state.setupWasteManual = null;
        this.state.runningWastePctManual = null;
        this.state.plateUnitPriceManual = null;
        this.state.plateId = null;

        if (machineSelection !== 'AUTO' && cfg.machines[machineSelection]) {
            const m = cfg.machines[machineSelection];
            const { w, l } = parseSizeStr(m.defaultPressSize, 18, 25);
            this.state.pressPaperPreset = m.defaultPressSize;
            this.state.pressW = w;
            this.state.pressL = l;
            if (m.plates[0]) {
                this.state.plateId = m.plates[0].id;
            }
        }
    }

    addCustomPostPress(name = '', mode = 'lump', price = 0) {
        const idx = this.state.customPostPressItems.length + 1;
        this.state.customPostPressItems.push({
            id: newId('pp'),
            name: name || `งานหลังพิมพ์เพิ่มเติม #${idx}`,
            mode,
            price: Math.max(0, Number(price) || 0)
        });
    }

    updateCustomPostPress(id, field, value) {
        const item = this.state.customPostPressItems.find(i => i.id === id);
        if (!item) return;
        if (field === 'price') item.price = Math.max(0, Number(value) || 0);
        else item[field] = value;
    }

    removeCustomPostPress(id) {
        this.state.customPostPressItems = this.state.customPostPressItems.filter(i => i.id !== id);
    }

    loadPreset(presetKey) {
        const cfg = this.configModel.getConfig();
        this.state = this.createDefaultState();

        if (presetKey === 'flyerA4') {
            this.updateState({
                jobTitle: 'ใบปลิว A4 พิมพ์ 4 สี 2 หน้า',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 3000,
                machineSelection: 'AUTO',
                printSides: 2,
                turnMethod: 'workAndTurn',
                colorsFront: 4,
                colorsBack: 4,
                inkLevelId: cfg.inkLevels[1]?.id || cfg.inkLevels[0].id
            });
            this.selectPaperFromCatalog('art_130');
        } else if (presetKey === 'posterA2') {
            this.updateState({
                jobTitle: 'โปสเตอร์ A2 พิมพ์ 4 สี หน้าเดียว',
                jobSizePreset: '42x59.4',
                jobW: 42,
                jobL: 59.4,
                jobQty: 2000,
                machineSelection: 'AUTO',
                printSides: 1,
                colorsFront: 4,
                inkLevelId: cfg.inkLevels[0]?.id || 'ink1',
                costCoating: 1200,
                coatingDetail: 'อาบ UV เงาหน้าเดียว'
            });
            this.selectPaperFromCatalog('art_160');
        } else if (presetKey === 'brochureFold') {
            this.updateState({
                jobTitle: 'แผ่นพับ 3 ตอน ขนาดกาง A4 (4 สี 2 หน้า)',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 5000,
                machineSelection: 'AUTO',
                printSides: 2,
                turnMethod: 'workAndTurn',
                colorsFront: 4,
                colorsBack: 4,
                foldingDetail: 'พับ 3 ตอน',
                foldingMode: 'unit',
                costFolding: 0.25
            });
            this.selectPaperFromCatalog('art_160');
        }
    }

    calculate() {
        const cfg = this.configModel.getConfig();
        const s = this.state;

        const jobQty = Math.max(1, Math.round(Number(s.jobQty) || 1));
        const jobW = Math.max(0.5, Number(s.jobW) || 21);
        const jobL = Math.max(0.5, Number(s.jobL) || 29.7);
        const bleed = Math.max(0, Number(s.bleedAllowance) || 0);
        const effJobW_cm = +(jobW + bleed).toFixed(2);
        const effJobL_cm = +(jobL + bleed).toFixed(2);

        const sides = Number(s.printSides) === 1 ? 1 : 2;
        const colorsFront = Math.max(1, Number(s.colorsFront) || 1);
        const colorsBack = sides === 2
            ? (s.turnMethod === 'workAndTurn' ? colorsFront : Math.max(1, Number(s.colorsBack) || 1))
            : 0;

        const inkObj = cfg.inkLevels.find(l => l.id === s.inkLevelId) || cfg.inkLevels[0];
        const inkRate = Number(inkObj?.rate) || 0;

        const baseEvalParams = {
            factoryW_in: Math.max(1, Number(s.factoryW) || 25),
            factoryL_in: Math.max(1, Number(s.factoryL) || 36),
            paperReamPrice: Math.max(0, Number(s.paperReamPrice) || 0),
            reamRoundMode: s.reamRoundMode,
            effJobW_cm,
            effJobL_cm,
            jobQty,
            sides,
            turnMethod: s.turnMethod,
            colorsFront,
            colorsBack,
            inkRate,
            inkCalcMode: s.inkCalcMode,
            runningCalcMode: s.runningCalcMode,
            gripperCm: Math.max(0, Number(s.gripperMarginCm) || 0),
            gripperEdge: s.gripperEdge,
            extraPostPressWasteSheets: Math.max(0, Number(s.extraPostPressWasteSheets) || 0)
        };

        // Always compute Auto-Optimize rankings so UI can show machine comparison table!
        const optimization = PressCostModel.optimizeSheetMachine(baseEvalParams, cfg);

        let pressEval;
        const isAutoMachine = s.machineSelection === 'AUTO' || !cfg.machines[s.machineSelection];

        if (isAutoMachine) {
            if (optimization.bestOption) {
                // Re-evaluate best option with manual waste overrides if user typed any
                pressEval = (s.setupWasteManual !== null || s.runningWastePctManual !== null)
                    ? PressCostModel.evaluateSheetOnMachine({
                        ...baseEvalParams,
                        machineKey: optimization.bestOption.machineKey,
                        pressW_in: optimization.bestOption.pressW_in,
                        pressL_in: optimization.bestOption.pressL_in,
                        plateId: optimization.bestOption.selectedPlate.id,
                        setupWasteOverride: s.setupWasteManual,
                        runningWastePctOverride: s.runningWastePctManual
                    }, cfg)
                    : optimization.bestOption;
            } else {
                // None fit: evaluate default MOV to surface rich error alerts & layout data
                const fallbackKey = cfg.machineOrder[0];
                pressEval = PressCostModel.evaluateSheetOnMachine({
                    ...baseEvalParams,
                    machineKey: fallbackKey,
                    pressW_in: Math.max(1, Number(s.pressW) || 18),
                    pressL_in: Math.max(1, Number(s.pressL) || 25)
                }, cfg);
            }
        } else {
            pressEval = PressCostModel.evaluateSheetOnMachine({
                ...baseEvalParams,
                machineKey: s.machineSelection,
                pressW_in: Math.max(1, Number(s.pressW) || 18),
                pressL_in: Math.max(1, Number(s.pressL) || 25),
                plateId: s.plateId,
                plateUnitPriceOverride: s.plateUnitPriceManual,
                setupWasteOverride: s.setupWasteManual,
                runningWastePctOverride: s.runningWastePctManual
            }, cfg);
        }

        // Post-Press calculations
        const costArtwork = Math.max(0, Number(s.costArtwork) || 0);
        const coatingRate = Math.max(0, Number(s.costCoating) || 0);
        const totalCoatingCost = s.coatingMode === 'unit' ? coatingRate * jobQty : coatingRate;

        const foldingRate = Math.max(0, Number(s.costFolding) || 0);
        const totalFoldingCost = s.foldingMode === 'unit' ? foldingRate * jobQty : foldingRate;

        const customItemsEvaluated = s.customPostPressItems.map(item => {
            const total = item.mode === 'unit' ? item.price * jobQty : item.price;
            return { ...clone(item), total };
        });
        const totalCustomCost = customItemsEvaluated.reduce((acc, i) => acc + i.total, 0);
        const totalPostPressCost = costArtwork + totalCoatingCost + totalFoldingCost + totalCustomCost;

        if (!pressEval.valid) {
            return {
                valid: false,
                isAutoMachine,
                effJobW_cm,
                effJobL_cm,
                pressEval,
                optimization,
                alerts: pressEval.alerts || [],
                quoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้: ชิ้นงานไม่พอดีกับแผ่นพิมพ์หรือกระดาษโรงงานที่เลือก'
            };
        }

        const totalCost = pressEval.totalPaperCost + pressEval.totalPlateCost + pressEval.totalPressCost + totalPostPressCost;

        const pricing = PricingModel.calculate({
            totalCost,
            quantity: jobQty,
            profitPct: s.profitPct,
            profitMethod: s.profitMethod,
            welfarePct: s.welfarePct,
            vatMode: s.vatMode,
            vatRatePct: cfg.general.vatRatePct,
            vatInclusiveMode: cfg.general.vatInclusiveMode
        });

        const { internalText, customerText } = this._buildQuoteTexts({
            s,
            jobW,
            jobL,
            jobQty,
            sides,
            colorsFront,
            colorsBack: pressEval.colorsBack,
            pressEval,
            pricing,
            costArtwork,
            totalCoatingCost,
            totalFoldingCost,
            customItemsEvaluated,
            totalPostPressCost
        });

        return {
            valid: true,
            isAutoMachine,
            effJobW_cm,
            effJobL_cm,
            inkRate,
            pressEval,
            optimization,
            postPress: {
                costArtwork,
                coatingRate,
                totalCoatingCost,
                foldingRate,
                totalFoldingCost,
                customItems: customItemsEvaluated,
                totalCustomCost,
                totalPostPressCost
            },
            pricing,
            alerts: pressEval.alerts || [],
            quoteText: internalText,
            customerQuoteText: customerText
        };
    }

    _buildQuoteTexts({
        s, jobW, jobL, jobQty, sides, colorsFront, colorsBack, pressEval, pricing,
        costArtwork, totalCoatingCost, totalFoldingCost, customItemsEvaluated, totalPostPressCost
    }) {
        const sidesText = sides === 1
            ? `พิมพ์หน้าเดียว (${colorsFront} สี)`
            : `พิมพ์ 2 หน้า (หน้า ${colorsFront} สี / หลัง ${colorsBack} สี - ${pressEval.isWorkAndTurn ? 'กลับในตัว' : 'กลับนอก'})`;

        const postSpecLines = [];
        const postCostLines = [];
        if (costArtwork > 0) postCostLines.push(`Artwork ${formatMoney(costArtwork)}`);
        if (totalCoatingCost > 0) {
            postSpecLines.push(s.coatingDetail || 'เคลือบผิว');
            postCostLines.push(`${s.coatingDetail || 'เคลือบผิว'} ${formatMoney(totalCoatingCost)}`);
        }
        if (totalFoldingCost > 0) {
            postSpecLines.push(s.foldingDetail || 'ตัดเจี๊ยน/พับ');
            postCostLines.push(`${s.foldingDetail || 'พับ/ตัด'} ${formatMoney(totalFoldingCost)}`);
        }
        customItemsEvaluated.forEach(i => {
            if (i.total > 0) {
                postSpecLines.push(i.name);
                postCostLines.push(`${i.name} ${formatMoney(i.total)}`);
            }
        });

        const act = pricing.active;
        const vatPct = pricing.vatRatePct;
        const vatModeTitle = pricing.vatMode === 'none'
            ? `ราคา No VAT`
            : pricing.vatMode === 'add'
                ? `ราคา + VAT ${vatPct}%`
                : `ราคาภาษีในตัว VAT ${vatPct}%`;

        const priceLines = pricing.vatMode === 'none'
            ? [
                `• ยอดเสนอราคาสุทธิ: ${formatMoney(act.netTotal)} (ยังไม่รวม VAT ${vatPct}%)`,
                `• เฉลี่ยชิ้นละ: ${formatMoney(act.unitNet)}`
            ]
            : pricing.vatMode === 'add'
                ? [
                    `• ราคาก่อน VAT: ${formatMoney(act.preVat)} (ชิ้นละ ${formatMoney(act.unitPreVat)})`,
                    `• VAT ${vatPct}%: ${formatMoney(act.vatAmount)}`,
                    `• ยอดสุทธิรวม VAT: ${formatMoney(act.netTotal)} (ชิ้นละ ${formatMoney(act.unitNet)})`
                ]
                : [
                    `• ราคาก่อน VAT: ${formatMoney(act.preVat)} (ชิ้นละ ${formatMoney(act.unitPreVat)})`,
                    `• VAT ${vatPct}% (รวมในราคาแล้ว): ${formatMoney(act.vatAmount)}`,
                    `• ยอดสุทธิรวมทั้งสิ้น: ${formatMoney(act.netTotal)} (ชิ้นละ ${formatMoney(act.unitNet)})`
                ];

        const internalText = [
            `📋 สรุปประเมินราคาภายใน | OFFSET Print By TJ Print`,
            `(สำหรับออกใบเสนอราคา — ห้ามส่งส่วนต้นทุนให้ลูกค้า)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `📌 ข้อมูลงาน (สำหรับใส่ใบเสนอราคา)`,
            `• ชื่องาน: ${s.jobTitle || 'งานพิมพ์แผ่น'}`,
            `• ขนาดสำเร็จ: ${jobW} x ${jobL} ซม.`,
            `• จำนวนผลิต: ${formatInt(jobQty)} ชิ้น`,
            `• การพิมพ์: ${sidesText}`,
            `• กระดาษ: ${s.paperName || 'กระดาษมาตรฐาน'}`,
            ...(postSpecLines.length ? [`• งานหลังพิมพ์: ${postSpecLines.join(', ')}`] : []),
            `━━━━━━━━━━━━━━━━━━━━`,
            `🏭 ข้อมูลผลิต & ต้นทุนภายใน`,
            `• เครื่องพิมพ์: ${pressEval.machineName} | แผ่นตัด ${pressEval.pressW_in}×${pressEval.pressL_in}" (วาง ${pressEval.jobsPerPress} ชิ้น/แผ่น)`,
            `1. ค่ากระดาษ: ${formatMoney(pressEval.totalPaperCost)}`,
            `   └ พิมพ์จริง ${formatInt(pressEval.netPressSheets)} + เผื่อเสีย ${formatInt(pressEval.totalWasteSheets)} = ${formatInt(pressEval.totalPressSheets)} แผ่น (เบิก ${pressEval.billableReams.toFixed(2)} รีม @ ฿${formatInt(s.paperReamPrice)})`,
            `2. ค่าแม่พิมพ์ (Plate): ${formatMoney(pressEval.totalPlateCost)}`,
            `   └ ${pressEval.selectedPlate.name} × ${pressEval.totalPlates} แผ่น (@ ฿${formatInt(pressEval.plateUnitPrice)})`,
            `3. ค่าพิมพ์ OFFSET (Q = ${formatInt(pressEval.billableQ)} รอบ): ${formatMoney(pressEval.totalPressCost)}`,
            `   └ ตั้งเครื่อง ${formatMoney(pressEval.setupCost)} + วิ่ง ${formatMoney(pressEval.runningCost)} + หมึก ${formatMoney(pressEval.inkCost)}`,
            `4. งานหลังพิมพ์ & อื่นๆ: ${formatMoney(totalPostPressCost)}`,
            ...(postCostLines.length ? [`   └ ${postCostLines.join(' + ')}`] : []),
            `💵 รวมต้นทุนผลิต: ${formatMoney(pricing.totalCost)} (เฉลี่ย ${formatMoney(pricing.costPerUnit)} / ชิ้น)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `📊 โครงสร้างราคา (ภายใน)`,
            `• วิธีคิดกำไร: ${act.method === 'margin' ? 'Margin' : 'Markup'} ${pricing.profitPct}% -> กำไรสุทธิ +${formatMoney(act.profitAmount)}`,
            ...(pricing.welfarePct > 0 ? [`• สวัสดิการลูกค้า (${pricing.welfarePct}% จากก่อน VAT): ${formatMoney(act.welfareAmount)}`] : []),
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 ยอดสำหรับออกใบเสนอราคา (${vatModeTitle})`,
            ...priceLines
        ].join('\n');

        const customerText = [
            `📄 ใบประเมินราคาสิ่งพิมพ์ | OFFSET Print By TJ Print`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `• ชื่องาน: ${s.jobTitle || 'งานพิมพ์แผ่น'}`,
            `• ขนาดสำเร็จ: ${jobW} x ${jobL} ซม.`,
            `• รูปแบบการพิมพ์: ${sidesText}`,
            `• กระดาษ: ${s.paperName || 'กระดาษมาตรฐาน'}`,
            ...(postSpecLines.length ? [`• งานหลังพิมพ์: ${postSpecLines.join(', ')}`] : []),
            `• จำนวนผลิต: ${formatInt(jobQty)} ชิ้น`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 สรุปราคาเสนอขาย (${vatModeTitle})`,
            ...priceLines
        ].join('\n');

        return { internalText, customerText };
    }
}
