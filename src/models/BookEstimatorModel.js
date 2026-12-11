/**
 * BookEstimatorModel (MVC - Model Layer)
 * Manages state and calculation pipeline for Offset Book / Magazine / Catalog jobs:
 * - Spine calculation from dynamic Inner Sections[]
 * - Flat cover size & Cover press evaluation (with Auto Machine Optimization)
 * - Per-section signature decomposition & press evaluation (with independent Auto Machine Optimization)
 * - Folding, Binding (Saddle-stitch / Perfect bind / Thread sewn), Cover finishing, Artwork
 * - Unified Pricing (Margin vs Markup + Welfare Rebate + VAT) & LINE Quotation generator
 */

import { ImpositionModel } from './ImpositionModel.js';
import { PressCostModel } from './PressCostModel.js';
import { PricingModel } from './PricingModel.js';
import { clone, formatMoney, formatInt, newId, parseSizeStr } from '../utils/formatters.js';

export class BookEstimatorModel {
    constructor(configModel) {
        this.configModel = configModel;
        this.state = this.createDefaultState();
    }

    createDefaultState() {
        const cfg = this.configModel.getConfig();
        const g = cfg.general;
        const coverPaper = cfg.paperCatalog.find(p => p.id === 'card_250') || cfg.paperCatalog[0];
        const innerPaper1 = cfg.paperCatalog.find(p => p.id === 'green_75') || cfg.paperCatalog[0];
        const { w: cfw, l: cfl } = parseSizeStr(coverPaper?.factorySize || '25x36', 25, 36);

        return {
            jobTitle: 'หนังสือพ็อกเก็ตบุ๊ค A5 (ไสกาว)',
            jobSizePreset: '14.8x21',
            jobW: 14.8,
            jobL: 21,
            jobQty: 1000,
            bleedAllowance: g.defaultBleedCm,
            bindingType: 'perfectBind', // 'saddleStitch' | 'perfectBind' | 'threadSewn'
            spineManualMm: null,        // null = auto-calculated from sections
            coverFlapCm: 0,

            gripperMarginCm: g.defaultGripperCm,
            gripperEdge: g.defaultGripperEdge,
            reamRoundMode: g.defaultReamRoundMode,
            inkCalcMode: 'min',
            runningCalcMode: 'min',

            // Cover component
            cover: {
                enabled: true,
                machineSelection: g.defaultMachineSelection || 'AUTO',
                pressW: 18,
                pressL: 25,
                printSides: 1,          // 1 = พิมพ์ปกนอกอย่างเดียว (4/0), 2 = พิมพ์ปกนอก+ปกใน
                turnMethod: 'workAndTurn',
                colorsFront: 4,
                colorsBack: 1,
                inkLevelId: 'ink1',
                paperCatalogId: coverPaper?.id || 'custom',
                paperName: coverPaper?.name || 'อาร์ตการ์ด 250 แกรม',
                paperReamPrice: coverPaper?.reamPrice ?? 2850,
                factoryW: cfw,
                factoryL: cfl,
                coatingWasteSheets: cfg.bookSettings.coverCoatingWasteSheets
            },

            // Dynamic Inner Sections Array
            sections: [
                this._buildSectionObject({
                    name: 'เนื้อในส่วนที่ 1 (ขาวดำ)',
                    pages: 128,
                    colors: 1,
                    inkLevelId: 'ink4',
                    paper: innerPaper1
                })
            ],

            // Selected canvas preview target: 'cover' or section.id
            activeCanvasTarget: 'cover',

            // Book Post-Press & Binding
            costArtwork: 0,
            coverCoatingDetail: 'เคลือบลามิเนตด้าน (ปกนอก)',
            coverCoatingMode: 'unit',   // 'lump' | 'unit'
            costCoverCoating: 1.5,

            foldingCalcMode: 'auto',    // 'auto' | 'lump' | 'unit'
            costFoldingManual: 0,

            bindingCalcMode: 'auto',    // 'auto' | 'lump' | 'unit'
            costBindingManual: 0,

            customPostPressItems: [],

            // Profit & VAT
            profitPct: g.defaultProfitPct,
            profitMethod: g.defaultProfitMethod,
            welfarePct: g.defaultWelfarePct,
            vatMode: 'add'
        };
    }

    _buildSectionObject({ name, pages = 64, colors = 1, inkLevelId = 'ink4', paper = null } = {}) {
        const cfg = this.configModel.getConfig();
        const p = paper || cfg.paperCatalog.find(item => item.id === 'green_75') || cfg.paperCatalog[0];
        const { w: fw, l: fl } = parseSizeStr(p?.factorySize || '24x35', 24, 35);

        return {
            id: newId('sec'),
            name: name || 'ส่วนเนื้อในใหม่',
            pages,
            machineSelection: cfg.general.defaultMachineSelection || 'AUTO',
            pressW: 18,
            pressL: 25,
            colors,
            inkLevelId,
            paperCatalogId: p?.id || 'custom',
            paperName: p?.name || 'ถนอมสายตา 75 แกรม',
            thicknessMm: p?.thicknessMm ?? 0.10,
            paperReamPrice: p?.reamPrice ?? 980,
            factoryW: fw,
            factoryL: fl
        };
    }

    resetState() {
        this.state = this.createDefaultState();
        return this.state;
    }

    updateState(patch) {
        Object.assign(this.state, patch);
    }

    updateCover(patch) {
        Object.assign(this.state.cover, patch);
        if (Number(this.state.cover.printSides) === 2 && this.state.cover.turnMethod === 'workAndTurn') {
            this.state.cover.colorsBack = this.state.cover.colorsFront;
        }
    }

    selectCoverPaper(paperId) {
        const cfg = this.configModel.getConfig();
        if (paperId === 'custom') {
            this.state.cover.paperCatalogId = 'custom';
            return;
        }
        const found = cfg.paperCatalog.find(p => p.id === paperId);
        if (!found) return;
        const { w, l } = parseSizeStr(found.factorySize, 25, 36);
        Object.assign(this.state.cover, {
            paperCatalogId: found.id,
            paperName: found.name,
            paperReamPrice: found.reamPrice,
            factoryW: w,
            factoryL: l
        });
    }

    selectCoverMachine(machineSelection) {
        const cfg = this.configModel.getConfig();
        this.state.cover.machineSelection = machineSelection;
        if (machineSelection !== 'AUTO' && cfg.machines[machineSelection]) {
            const { w, l } = parseSizeStr(cfg.machines[machineSelection].defaultPressSize, 18, 25);
            this.state.cover.pressW = w;
            this.state.cover.pressL = l;
        }
    }

    addSection(presetOpts = {}) {
        const cfg = this.configModel.getConfig();
        const idx = this.state.sections.length + 1;
        const artPaper = cfg.paperCatalog.find(p => p.id === 'art_120') || cfg.paperCatalog[0];
        const sec = this._buildSectionObject({
            name: presetOpts.name || `เนื้อในส่วนที่ ${idx}`,
            pages: presetOpts.pages ?? 16,
            colors: presetOpts.colors ?? 4,
            inkLevelId: presetOpts.inkLevelId || 'ink2',
            paper: presetOpts.paper || artPaper
        });
        this.state.sections.push(sec);
        return sec;
    }

    removeSection(sectionId) {
        if (this.state.sections.length <= 1) return false;
        this.state.sections = this.state.sections.filter(s => s.id !== sectionId);
        if (this.state.activeCanvasTarget === sectionId) {
            this.state.activeCanvasTarget = 'cover';
        }
        return true;
    }

    updateSection(sectionId, patch) {
        const sec = this.state.sections.find(s => s.id === sectionId);
        if (!sec) return;
        Object.assign(sec, patch);
    }

    selectSectionPaper(sectionId, paperId) {
        const sec = this.state.sections.find(s => s.id === sectionId);
        if (!sec) return;
        if (paperId === 'custom') {
            sec.paperCatalogId = 'custom';
            return;
        }
        const cfg = this.configModel.getConfig();
        const found = cfg.paperCatalog.find(p => p.id === paperId);
        if (!found) return;
        const { w, l } = parseSizeStr(found.factorySize, 24, 35);
        Object.assign(sec, {
            paperCatalogId: found.id,
            paperName: found.name,
            thicknessMm: found.thicknessMm,
            paperReamPrice: found.reamPrice,
            factoryW: w,
            factoryL: l
        });
    }

    selectSectionMachine(sectionId, machineSelection) {
        const sec = this.state.sections.find(s => s.id === sectionId);
        if (!sec) return;
        const cfg = this.configModel.getConfig();
        sec.machineSelection = machineSelection;
        if (machineSelection !== 'AUTO' && cfg.machines[machineSelection]) {
            const { w, l } = parseSizeStr(cfg.machines[machineSelection].defaultPressSize, 18, 25);
            sec.pressW = w;
            sec.pressL = l;
        }
    }

    addCustomPostPress(name = '', mode = 'lump', price = 0) {
        const idx = this.state.customPostPressItems.length + 1;
        this.state.customPostPressItems.push({
            id: newId('bpp'),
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

        if (presetKey === 'magazineA4') {
            const art120 = cfg.paperCatalog.find(p => p.id === 'art_120') || cfg.paperCatalog[0];
            this.updateState({
                jobTitle: 'วารสาร / แคตตาล็อก A4 (เย็บมุงหลังคา 32 หน้า + ปก)',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 2000,
                bindingType: 'saddleStitch',
                coverCoatingDetail: 'อาบ UV เงาปกนอก',
                coverCoatingMode: 'unit',
                costCoverCoating: 0.8
            });
            this.selectCoverPaper('card_210');
            this.updateCover({ printSides: 2, turnMethod: 'workAndTurn', colorsFront: 4, colorsBack: 4 });
            this.state.sections = [
                this._buildSectionObject({
                    name: 'เนื้อในอาร์ตมัน 4 สี',
                    pages: 32,
                    colors: 4,
                    inkLevelId: 'ink2',
                    paper: art120
                })
            ];
        } else if (presetKey === 'pocketBook2Sec') {
            const green75 = cfg.paperCatalog.find(p => p.id === 'green_75') || cfg.paperCatalog[0];
            const art120 = cfg.paperCatalog.find(p => p.id === 'art_120') || cfg.paperCatalog[0];
            this.updateState({
                jobTitle: 'พ็อกเก็ตบุ๊ค A5 ไสกาว (เนื้อใน 2 ส่วน: ขาวดำ + แทรกสี)',
                jobSizePreset: '14.8x21',
                jobW: 14.8,
                jobL: 21,
                jobQty: 1500,
                bindingType: 'perfectBind',
                coverCoatingDetail: 'เคลือบลามิเนตด้านปกนอก',
                coverCoatingMode: 'unit',
                costCoverCoating: 1.5
            });
            this.selectCoverPaper('card_250');
            this.state.sections = [
                this._buildSectionObject({
                    name: 'ส่วนที่ 1: เนื้อหาหลัก (ขาวดำ)',
                    pages: 160,
                    colors: 1,
                    inkLevelId: 'ink4',
                    paper: green75
                }),
                this._buildSectionObject({
                    name: 'ส่วนที่ 2: หน้าแทรกภาพสี',
                    pages: 16,
                    colors: 4,
                    inkLevelId: 'ink2',
                    paper: art120
                })
            ];
        }
    }

    calculate() {
        const cfg = this.configModel.getConfig();
        const s = this.state;
        const bs = cfg.bookSettings;

        const bookQty = Math.max(1, Math.round(Number(s.jobQty) || 1));
        const jobW = Math.max(2, Number(s.jobW) || 14.8);
        const jobL = Math.max(2, Number(s.jobL) || 21);
        const bleed = Math.max(0, Number(s.bleedAllowance) || 0);
        const bindingSpec = bs.bindingTypes[s.bindingType] || bs.bindingTypes.perfectBind;

        // 1. Spine & Flat Cover Dimensions
        const autoSpineMm = ImpositionModel.calculateBookSpineMm(s.sections, bindingSpec.hasSpine);
        const effectiveSpineMm = bindingSpec.hasSpine
            ? (s.spineManualMm !== null && s.spineManualMm !== '' ? Math.max(0, Number(s.spineManualMm) || 0) : autoSpineMm)
            : 0;
        const flatCover = ImpositionModel.calculateFlatCoverSize(jobW, jobL, effectiveSpineMm, s.coverFlapCm);
        const effCoverW_cm = +(flatCover.coverW + bleed).toFixed(2);
        const effCoverL_cm = +(flatCover.coverL + bleed).toFixed(2);

        const allAlerts = [];

        // 2. Evaluate Cover
        let coverResult = null;
        if (s.cover.enabled) {
            const cov = s.cover;
            const covSides = Number(cov.printSides) === 2 ? 2 : 1;
            const covColorsFront = Math.max(1, Number(cov.colorsFront) || 4);
            const covColorsBack = covSides === 2
                ? (cov.turnMethod === 'workAndTurn' ? covColorsFront : Math.max(1, Number(cov.colorsBack) || 1))
                : 0;
            const covInk = cfg.inkLevels.find(l => l.id === cov.inkLevelId) || cfg.inkLevels[0];

            const covParams = {
                factoryW_in: Math.max(1, Number(cov.factoryW) || 25),
                factoryL_in: Math.max(1, Number(cov.factoryL) || 36),
                paperReamPrice: Math.max(0, Number(cov.paperReamPrice) || 0),
                reamRoundMode: s.reamRoundMode,
                effJobW_cm: effCoverW_cm,
                effJobL_cm: effCoverL_cm,
                jobQty: bookQty,
                sides: covSides,
                turnMethod: cov.turnMethod,
                colorsFront: covColorsFront,
                colorsBack: covColorsBack,
                inkRate: Number(covInk?.rate) || 60,
                inkCalcMode: s.inkCalcMode,
                runningCalcMode: s.runningCalcMode,
                gripperCm: Math.max(0, Number(s.gripperMarginCm) || 0),
                gripperEdge: s.gripperEdge,
                extraPostPressWasteSheets: Math.max(0, Number(cov.coatingWasteSheets) || 0)
            };

            const covOpt = PressCostModel.optimizeSheetMachine(covParams, cfg);
            const covIsAuto = cov.machineSelection === 'AUTO' || !cfg.machines[cov.machineSelection];

            let covEval;
            if (covIsAuto) {
                covEval = covOpt.bestOption || PressCostModel.evaluateSheetOnMachine({
                    ...covParams,
                    machineKey: cfg.machineOrder[0],
                    pressW_in: cov.pressW,
                    pressL_in: cov.pressL
                }, cfg);
            } else {
                covEval = PressCostModel.evaluateSheetOnMachine({
                    ...covParams,
                    machineKey: cov.machineSelection,
                    pressW_in: Math.max(1, Number(cov.pressW) || 18),
                    pressL_in: Math.max(1, Number(cov.pressL) || 25)
                }, cfg);
            }

            (covEval.alerts || []).forEach(a => {
                allAlerts.push({ level: a.level, text: `[ส่วนปก] ${a.text}` });
            });

            coverResult = {
                enabled: true,
                isAutoMachine: covIsAuto,
                effCoverW_cm,
                effCoverL_cm,
                eval: covEval,
                optimization: covOpt
            };
        }

        // 3. Evaluate Each Inner Section
        const effPageW_cm = +(jobW + bleed).toFixed(2);
        const effPageL_cm = +(jobL + bleed).toFixed(2);

        const sectionResults = s.sections.map((sec, idx) => {
            const inkObj = cfg.inkLevels.find(l => l.id === sec.inkLevelId) || cfg.inkLevels[3] || cfg.inkLevels[0];
            const secParams = {
                factoryW_in: Math.max(1, Number(sec.factoryW) || 24),
                factoryL_in: Math.max(1, Number(sec.factoryL) || 35),
                paperReamPrice: Math.max(0, Number(sec.paperReamPrice) || 0),
                reamRoundMode: s.reamRoundMode,
                effPageW_cm,
                effPageL_cm,
                pages: Math.max(2, Math.round(Number(sec.pages) || 16)),
                bookQty,
                bindingType: s.bindingType,
                colors: Math.max(1, Number(sec.colors) || 1),
                inkRate: Number(inkObj?.rate) || 15,
                inkCalcMode: s.inkCalcMode,
                runningCalcMode: s.runningCalcMode,
                gripperCm: Math.max(0, Number(s.gripperMarginCm) || 0),
                gripperEdge: s.gripperEdge
            };

            const secOpt = PressCostModel.optimizeBookSectionMachine(secParams, cfg);
            const secIsAuto = sec.machineSelection === 'AUTO' || !cfg.machines[sec.machineSelection];

            let secEval;
            if (secIsAuto) {
                secEval = secOpt.bestOption || PressCostModel.evaluateBookSectionOnMachine({
                    ...secParams,
                    machineKey: cfg.machineOrder[0],
                    pressW_in: sec.pressW,
                    pressL_in: sec.pressL
                }, cfg);
            } else {
                secEval = PressCostModel.evaluateBookSectionOnMachine({
                    ...secParams,
                    machineKey: sec.machineSelection,
                    pressW_in: Math.max(1, Number(sec.pressW) || 18),
                    pressL_in: Math.max(1, Number(sec.pressL) || 25)
                }, cfg);
            }

            (secEval.alerts || []).forEach(a => {
                allAlerts.push({ level: a.level, text: `[${sec.name || `เนื้อใน #${idx + 1}`}] ${a.text}` });
            });
            if (!secEval.valid) {
                allAlerts.push({
                    level: 'error',
                    text: `[${sec.name || `เนื้อใน #${idx + 1}`}] ${secEval.reason || 'คำนวณไม่ได้'}`
                });
            }

            return {
                section: clone(sec),
                index: idx,
                isAutoMachine: secIsAuto,
                eval: secEval,
                optimization: secOpt
            };
        });

        const coverValid = !s.cover.enabled || (coverResult && coverResult.eval.valid);
        const sectionsValid = sectionResults.every(r => r.eval.valid);
        const valid = coverValid && sectionsValid;

        // 4. Aggregate Folding, Binding, Post-Press
        const totalBookPages = s.sections.reduce((acc, sec) => acc + Math.max(0, Number(sec.pages) || 0), 0);
        const totalFoldingSigsPerBook = sectionResults.reduce(
            (acc, r) => acc + (r.eval.valid ? r.eval.sigPlan.totalFoldingSigsPerBook : 0),
            0
        );

        const autoFoldingRaw = totalFoldingSigsPerBook * (bookQty / 1000) * (Number(bs.foldingRatePerSigPer1000) || 150);
        const autoFoldingCost = totalFoldingSigsPerBook > 0
            ? Math.max(Number(bs.foldingMinCharge) || 300, autoFoldingRaw)
            : 0;

        let totalFoldingCost = autoFoldingCost;
        if (s.foldingCalcMode === 'lump') {
            totalFoldingCost = Math.max(0, Number(s.costFoldingManual) || 0);
        } else if (s.foldingCalcMode === 'unit') {
            totalFoldingCost = Math.max(0, Number(s.costFoldingManual) || 0) * bookQty;
        }

        const autoBindingRaw = bookQty * (Number(bindingSpec.ratePerBook) || 0);
        const autoBindingCost = Math.max(Number(bindingSpec.minCharge) || 0, autoBindingRaw);

        let totalBindingCost = autoBindingCost;
        if (s.bindingCalcMode === 'lump') {
            totalBindingCost = Math.max(0, Number(s.costBindingManual) || 0);
        } else if (s.bindingCalcMode === 'unit') {
            totalBindingCost = Math.max(0, Number(s.costBindingManual) || 0) * bookQty;
        }

        const costArtwork = Math.max(0, Number(s.costArtwork) || 0);
        const coverCoatingRate = s.cover.enabled ? Math.max(0, Number(s.costCoverCoating) || 0) : 0;
        const totalCoverCoatingCost = s.coverCoatingMode === 'unit' ? coverCoatingRate * bookQty : coverCoatingRate;

        const customItemsEvaluated = s.customPostPressItems.map(item => ({
            ...clone(item),
            total: item.mode === 'unit' ? item.price * bookQty : item.price
        }));
        const totalCustomCost = customItemsEvaluated.reduce((acc, i) => acc + i.total, 0);
        const totalPostPressCost = costArtwork + totalCoverCoatingCost + totalFoldingCost + totalBindingCost + totalCustomCost;

        if (!valid) {
            return {
                valid: false,
                autoSpineMm,
                effectiveSpineMm,
                flatCover,
                effCoverW_cm,
                effCoverL_cm,
                effPageW_cm,
                effPageL_cm,
                totalBookPages,
                totalFoldingSigsPerBook,
                coverResult,
                sectionResults,
                alerts: allAlerts,
                quoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้: กรุณาตรวจสอบขนาดเล่มหรือขนาดแผ่นพิมพ์ที่แจ้งเตือน'
            };
        }

        // 5. Sum 4 Core Cost Categories (per OFFSET_BOOK.txt Section 9.1)
        const coverPaperCost = coverResult ? coverResult.eval.totalPaperCost : 0;
        const innerPaperCost = sectionResults.reduce((acc, r) => acc + r.eval.totalPaperCost, 0);
        const totalPaperCost = coverPaperCost + innerPaperCost;

        const coverPlateCost = coverResult ? coverResult.eval.totalPlateCost : 0;
        const innerPlateCost = sectionResults.reduce((acc, r) => acc + r.eval.totalPlateCost, 0);
        const totalPlateCost = coverPlateCost + innerPlateCost;

        const coverPressCost = coverResult ? coverResult.eval.totalPressCost : 0;
        const innerPressCost = sectionResults.reduce((acc, r) => acc + r.eval.totalPressCost, 0);
        const totalPressCost = coverPressCost + innerPressCost;

        const totalCost = totalPaperCost + totalPlateCost + totalPressCost + totalPostPressCost;

        const pricing = PricingModel.calculate({
            totalCost,
            quantity: bookQty,
            profitPct: s.profitPct,
            profitMethod: s.profitMethod,
            welfarePct: s.welfarePct,
            vatMode: s.vatMode,
            vatRatePct: cfg.general.vatRatePct,
            vatInclusiveMode: cfg.general.vatInclusiveMode
        });

        const quoteText = this._buildBookQuoteText({
            s,
            jobW,
            jobL,
            bookQty,
            bindingSpec,
            effectiveSpineMm,
            totalBookPages,
            coverResult,
            sectionResults,
            totalCoverCoatingCost,
            pricing
        });

        return {
            valid: true,
            bookQty,
            bindingSpec,
            autoSpineMm,
            effectiveSpineMm,
            flatCover,
            effCoverW_cm,
            effCoverL_cm,
            effPageW_cm,
            effPageL_cm,
            totalBookPages,
            totalFoldingSigsPerBook,
            coverResult,
            sectionResults,
            categories: {
                paper: { cover: coverPaperCost, inner: innerPaperCost, total: totalPaperCost },
                plate: { cover: coverPlateCost, inner: innerPlateCost, total: totalPlateCost },
                press: { cover: coverPressCost, inner: innerPressCost, total: totalPressCost },
                postPress: {
                    costArtwork,
                    totalCoverCoatingCost,
                    autoFoldingCost,
                    totalFoldingCost,
                    autoBindingCost,
                    totalBindingCost,
                    customItems: customItemsEvaluated,
                    totalCustomCost,
                    total: totalPostPressCost
                }
            },
            pricing,
            alerts: allAlerts,
            quoteText
        };
    }

    _buildBookQuoteText({ s, jobW, jobL, bookQty, bindingSpec, effectiveSpineMm, totalBookPages, coverResult, sectionResults, totalCoverCoatingCost, pricing }) {
        const covLine = s.cover.enabled && coverResult
            ? `• ปก: ${s.cover.paperName} (${Number(s.cover.printSides) === 1 ? `พิมพ์หน้าเดียว ${s.cover.colorsFront} สี` : `พิมพ์หน้า-หลัง ${s.cover.colorsFront}/${coverResult.eval.colorsBack} สี`}${totalCoverCoatingCost > 0 ? `, ${s.coverCoatingDetail}` : ''})`
            : `• ปก: ไม่แยกปก (ปกในตัว)`;

        const secLines = sectionResults.map((r, i) =>
            `• เนื้อในส่วนที่ ${i + 1} (${r.section.name}): ${r.section.pages} หน้า | ${r.section.colors} สี | ${r.section.paperName}`
        );

        const spineText = bindingSpec.hasSpine ? ` (สันหนา ~${effectiveSpineMm.toFixed(1)} มม.)` : '';
        const act = pricing.active;
        const vatPct = pricing.vatRatePct;

        return [
            `📚 ใบประเมินราคาสิ่งพิมพ์ OFFSET (แบบเล่ม)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `• ชื่องาน: ${s.jobTitle || 'งานพิมพ์หนังสือ'}`,
            `• ขนาดรูปเล่ม: ${jobW} x ${jobL} ซม.`,
            `• การเข้าเล่ม: ${bindingSpec.name}${spineText}`,
            `• จำนวนหน้ารวมเนื้อใน: ${totalBookPages} หน้า`,
            covLine,
            ...secLines,
            `• จำนวนผลิต: ${formatInt(bookQty)} เล่ม`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 สรุปราคาเสนอขาย`,
            ...(pricing.vatMode === 'none'
                ? [
                    `• ยอดเสนอราคาสุทธิ: ${formatMoney(act.netTotal)} (ราคายังไม่รวม VAT ${vatPct}%)`,
                    `• เฉลี่ยเล่มละ: ${formatMoney(act.unitNet)}`
                ]
                : pricing.vatMode === 'add'
                    ? [
                        `• ราคาก่อนภาษี: ${formatMoney(act.preVat)}`,
                        `• VAT ${vatPct}%: ${formatMoney(act.vatAmount)}`,
                        `• ยอดสุทธิรวม VAT: ${formatMoney(act.netTotal)}`,
                        `• เฉลี่ยเล่มละ (ก่อน VAT): ${formatMoney(act.unitPreVat)}`,
                        `• เฉลี่ยเล่มละ (รวม VAT): ${formatMoney(act.unitNet)}`
                    ]
                    : [
                        `• ยอดสุทธิรวมทั้งสิ้น (รวม VAT ${vatPct}% ในตัวแล้ว): ${formatMoney(act.netTotal)}`,
                        `• เฉลี่ยเล่มละ (รวม VAT): ${formatMoney(act.unitNet)}`
                    ])
        ].join('\n');
    }
}
