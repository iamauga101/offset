/**
 * DigitalBookModel (MVC - Model Layer)
 * Manages state and calculation pipeline for Digital On-Demand Book printing:
 * - Spine calculation + Flat Cover on max 13x19" Digital sheets
 * - Dynamic multi-section Inner Pages[] (e.g. V3060 B&W + SC285 Color inserts in one book!)
 * - Zero plate cost, exact per-sheet paper costing, low waste (2-3%)
 * - Component-grouped breakdown & LINE quotation summary
 */

import { ImpositionModel } from './ImpositionModel.js';
import { DigitalCostModel } from './DigitalCostModel.js';
import { PricingModel } from './PricingModel.js';
import { clone, formatMoney, formatInt, newId, parseSizeStr } from '../utils/formatters.js';

export class DigitalBookModel {
    constructor(configModel) {
        this.configModel = configModel;
        this.state = this.createDefaultState();
    }

    createDefaultState() {
        const cfg = this.configModel.getConfig();
        const g = cfg.general;
        const ds = cfg.digitalSettings;
        const coverPaper = cfg.paperCatalog.find(p => p.id === 'card_250') || cfg.paperCatalog[0];
        const innerPaper1 = cfg.paperCatalog.find(p => p.id === 'green_75') || cfg.paperCatalog[0];
        const { w: cfw, l: cfl } = parseSizeStr(coverPaper?.factorySize || '25x36', 25, 36);

        return {
            jobTitle: 'หนังสือ On-Demand A5 (Digital ไสกาว)',
            jobSizePreset: '14.8x21',
            jobW: 14.8,
            jobL: 21,
            jobQty: 100,
            bleedAllowance: 0.4,
            bindingType: 'perfectBind',
            spineManualMm: null,
            coverFlapCm: 0,

            marginCm: ds.defaultMarginCm,
            reamRoundMode: ds.defaultReamRoundMode || 'exact',

            cover: {
                enabled: true,
                machineSelection: 'AUTO',
                pressW: 13,
                pressL: 19,
                printMode: 'color_1', // ปกนอกสีด้านเดียว (หรือ color_color / color_bw)
                paperCatalogId: coverPaper?.id || 'custom',
                paperName: coverPaper?.name || 'อาร์ตการ์ด 250 แกรม',
                paperReamPrice: coverPaper?.reamPrice ?? 2850,
                factoryW: cfw,
                factoryL: cfl,
                coatingWasteSheets: 10
            },

            sections: [
                this._buildSectionObject({
                    name: 'เนื้อในส่วนที่ 1 (ขาวดำ)',
                    pages: 120,
                    printMode: 'bw_bw',
                    paper: innerPaper1
                })
            ],

            activeCanvasTarget: 'cover',

            costArtwork: 0,
            coverCoatingDetail: 'เคลือบลามิเนตด้าน (ปกนอก)',
            coverCoatingMode: 'unit',
            costCoverCoating: 2.0,

            bindingCalcMode: 'auto',
            costBindingManual: 0,
            customPostPressItems: [],

            profitPct: g.defaultProfitPct,
            profitMethod: g.defaultProfitMethod,
            welfarePct: g.defaultWelfarePct,
            vatMode: 'add'
        };
    }

    _buildSectionObject({ name, pages = 64, printMode = 'bw_bw', paper = null } = {}) {
        const cfg = this.configModel.getConfig();
        const p = paper || cfg.paperCatalog.find(i => i.id === 'green_75') || cfg.paperCatalog[0];
        const { w: fw, l: fl } = parseSizeStr(p?.factorySize || '24x35', 24, 35);

        return {
            id: newId('dsec'),
            name: name || 'ส่วนเนื้อในใหม่',
            pages,
            machineSelection: 'AUTO',
            pressW: 13,
            pressL: 19,
            printMode,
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

    updateState(patch) { Object.assign(this.state, patch); }
    updateCover(patch) { Object.assign(this.state.cover, patch); }

    selectCoverPaper(paperId) {
        if (paperId === 'custom') { this.state.cover.paperCatalogId = 'custom'; return; }
        const cfg = this.configModel.getConfig();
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

    addSection(presetOpts = {}) {
        const cfg = this.configModel.getConfig();
        const idx = this.state.sections.length + 1;
        const artPaper = cfg.paperCatalog.find(p => p.id === 'art_120') || cfg.paperCatalog[0];
        const sec = this._buildSectionObject({
            name: presetOpts.name || `เนื้อในส่วนที่ ${idx} (หน้าสี)`,
            pages: presetOpts.pages ?? 16,
            printMode: presetOpts.printMode || 'color_color',
            paper: presetOpts.paper || artPaper
        });
        this.state.sections.push(sec);
        return sec;
    }

    removeSection(secId) {
        if (this.state.sections.length <= 1) return false;
        this.state.sections = this.state.sections.filter(s => s.id !== secId);
        if (this.state.activeCanvasTarget === secId) this.state.activeCanvasTarget = 'cover';
        return true;
    }

    updateSection(secId, patch) {
        const sec = this.state.sections.find(s => s.id === secId);
        if (sec) Object.assign(sec, patch);
    }

    selectSectionPaper(secId, paperId) {
        const sec = this.state.sections.find(s => s.id === secId);
        if (!sec) return;
        if (paperId === 'custom') { sec.paperCatalogId = 'custom'; return; }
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

    addCustomPostPress(name = '', mode = 'lump', price = 0) {
        const idx = this.state.customPostPressItems.length + 1;
        this.state.customPostPressItems.push({
            id: newId('dbpp'),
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

    loadPreset(key) {
        const cfg = this.configModel.getConfig();
        this.state = this.createDefaultState();
        if (key === 'manualA4') {
            const bond80 = cfg.paperCatalog.find(p => p.id === 'bond_80') || cfg.paperCatalog[0];
            this.updateState({
                jobTitle: 'คู่มืออบรม A4 สันเกลียว 60 หน้า (50 เล่ม)',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 50,
                bindingType: 'spiralBind',
                costCoverCoating: 2.0
            });
            this.selectCoverPaper('card_250');
            this.updateCover({ printMode: 'color_1' });
            this.state.sections = [
                this._buildSectionObject({ name: 'เนื้อในขาวดำ', pages: 60, printMode: 'bw_bw', paper: bond80 })
            ];
        } else if (key === 'onDemandA5') {
            const green75 = cfg.paperCatalog.find(p => p.id === 'green_75') || cfg.paperCatalog[0];
            const art120 = cfg.paperCatalog.find(p => p.id === 'art_120') || cfg.paperCatalog[0];
            this.updateState({
                jobTitle: 'หนังสือพ็อกเก็ตบุ๊ค A5 On-Demand (150 เล่ม • ผสมขาวดำ+สี)',
                jobSizePreset: '14.8x21',
                jobW: 14.8,
                jobL: 21,
                jobQty: 150,
                bindingType: 'perfectBind'
            });
            this.selectCoverPaper('card_250');
            this.state.sections = [
                this._buildSectionObject({ name: 'เนื้อในหลัก (ขาวดำ)', pages: 128, printMode: 'bw_bw', paper: green75 }),
                this._buildSectionObject({ name: 'หน้าแทรกภาพสี', pages: 16, printMode: 'color_color', paper: art120 })
            ];
        }
    }

    calculate() {
        const cfg = this.configModel.getConfig();
        const s = this.state;
        const bs = cfg.bookSettings;
        const ds = cfg.digitalSettings;

        const bookQty = Math.max(1, Math.round(Number(s.jobQty) || 1));
        const jobW = Math.max(2, Number(s.jobW) || 14.8);
        const jobL = Math.max(2, Number(s.jobL) || 21);
        const bleed = Math.max(0, Number(s.bleedAllowance) || 0);
        const bindingSpec = bs.bindingTypes[s.bindingType] || bs.bindingTypes.perfectBind;

        const autoSpineMm = ImpositionModel.calculateBookSpineMm(s.sections, bindingSpec.hasSpine);
        const effectiveSpineMm = bindingSpec.hasSpine
            ? (s.spineManualMm !== null && s.spineManualMm !== '' ? Math.max(0, Number(s.spineManualMm) || 0) : autoSpineMm)
            : 0;
        const flatCover = ImpositionModel.calculateFlatCoverSize(jobW, jobL, effectiveSpineMm, s.coverFlapCm);
        const effCoverW_cm = +(flatCover.coverW + bleed).toFixed(2);
        const effCoverL_cm = +(flatCover.coverL + bleed).toFixed(2);

        const allAlerts = [];

        // 1. Cover on Digital
        let coverResult = null;
        if (s.cover.enabled) {
            const cov = s.cover;
            const covParams = {
                factoryW_in: Math.max(1, Number(cov.factoryW) || 25),
                factoryL_in: Math.max(1, Number(cov.factoryL) || 36),
                paperReamPrice: Math.max(0, Number(cov.paperReamPrice) || 0),
                reamRoundMode: s.reamRoundMode,
                effJobW_cm: effCoverW_cm,
                effJobL_cm: effCoverL_cm,
                jobQty: bookQty,
                printMode: cov.printMode,
                marginCm: Math.max(0, Number(s.marginCm) || 0),
                extraPostPressWasteSheets: Math.max(0, Number(cov.coatingWasteSheets) || 0)
            };

            const covOpt = DigitalCostModel.optimizeDigitalSheet(covParams, cfg);
            const isAuto = cov.machineSelection === 'AUTO' || !cfg.digitalMachines[cov.machineSelection];
            const covEval = isAuto
                ? (covOpt.bestOption || DigitalCostModel.evaluateSheetOnDigital({ ...covParams, machineKey: cfg.digitalOrder[0], pressW_in: 13, pressL_in: 19 }, cfg))
                : DigitalCostModel.evaluateSheetOnDigital({ ...covParams, machineKey: cov.machineSelection, pressW_in: cov.pressW, pressL_in: cov.pressL }, cfg);

            (covEval.alerts || []).forEach(a => allAlerts.push({ level: a.level, text: `[ส่วนปก] ${a.text}` }));
            coverResult = { enabled: true, eval: covEval, optimization: covOpt };
        }

        // 2. Inner Sections on Digital
        const effPageW_cm = +(jobW + bleed).toFixed(2);
        const effPageL_cm = +(jobL + bleed).toFixed(2);

        const sectionResults = s.sections.map((sec, idx) => {
            const secParams = {
                factoryW_in: Math.max(1, Number(sec.factoryW) || 24),
                factoryL_in: Math.max(1, Number(sec.factoryL) || 35),
                paperReamPrice: Math.max(0, Number(sec.paperReamPrice) || 0),
                reamRoundMode: s.reamRoundMode,
                effPageW_cm,
                effPageL_cm,
                pages: Math.max(1, Math.round(Number(sec.pages) || 1)),
                bookQty,
                printMode: sec.printMode,
                marginCm: Math.max(0, Number(s.marginCm) || 0),
                bindingWasteSheets: ds.defaultBindingWasteSheets
            };

            const secOpt = DigitalCostModel.optimizeDigitalBookSection(secParams, cfg);
            const isAuto = sec.machineSelection === 'AUTO' || !cfg.digitalMachines[sec.machineSelection];
            const secEval = isAuto
                ? (secOpt.bestOption || DigitalCostModel.evaluateBookSectionOnDigital({ ...secParams, machineKey: cfg.digitalOrder[0], pressW_in: 13, pressL_in: 19 }, cfg))
                : DigitalCostModel.evaluateBookSectionOnDigital({ ...secParams, machineKey: sec.machineSelection, pressW_in: sec.pressW, pressL_in: sec.pressL }, cfg);

            if (!secEval.valid) {
                allAlerts.push({ level: 'error', text: `[${sec.name || `เนื้อใน #${idx + 1}`}] ${secEval.reason || 'คำนวณไม่ได้'}` });
            }
            return { section: clone(sec), index: idx, eval: secEval, optimization: secOpt };
        });

        const valid = (!s.cover.enabled || coverResult?.eval?.valid) && sectionResults.every(r => r.eval.valid);
        const totalBookPages = s.sections.reduce((acc, sec) => acc + Math.max(0, Number(sec.pages) || 0), 0);

        const autoBindingCost = Math.max(Number(bindingSpec.minCharge) || 0, bookQty * (Number(bindingSpec.ratePerBook) || 0));
        let totalBindingCost = autoBindingCost;
        if (s.bindingCalcMode === 'lump') totalBindingCost = Math.max(0, Number(s.costBindingManual) || 0);
        else if (s.bindingCalcMode === 'unit') totalBindingCost = Math.max(0, Number(s.costBindingManual) || 0) * bookQty;

        const costArtwork = Math.max(0, Number(s.costArtwork) || 0);
        const coverCoatingRate = s.cover.enabled ? Math.max(0, Number(s.costCoverCoating) || 0) : 0;
        const totalCoverCoatingCost = s.coverCoatingMode === 'unit' ? coverCoatingRate * bookQty : coverCoatingRate;

        const customItemsEvaluated = s.customPostPressItems.map(item => ({
            ...clone(item),
            total: item.mode === 'unit' ? item.price * bookQty : item.price
        }));
        const totalCustomCost = customItemsEvaluated.reduce((acc, i) => acc + i.total, 0);
        const totalPostPressCost = costArtwork + totalCoverCoatingCost + totalBindingCost + totalCustomCost;

        if (!valid) {
            return {
                valid: false,
                bookQty,
                bindingSpec,
                autoSpineMm,
                effectiveSpineMm,
                flatCover,
                totalBookPages,
                coverResult,
                sectionResults,
                alerts: allAlerts,
                quoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้: กรุณาตรวจสอบคำเตือนด้านบน',
                customerQuoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้'
            };
        }

        const coverTotal = coverResult ? coverResult.eval.componentTotalCost : 0;
        const sectionsTotal = sectionResults.reduce((acc, r) => acc + r.eval.componentTotalCost, 0);
        const totalCost = coverTotal + sectionsTotal + totalPostPressCost;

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

        const postPress = {
            costArtwork,
            totalCoverCoatingCost,
            autoBindingCost,
            totalBindingCost,
            customItems: customItemsEvaluated,
            totalCustomCost,
            total: totalPostPressCost
        };

        const { internalText, customerText } = this._buildQuoteTexts({
            s, jobW, jobL, bookQty, bindingSpec, effectiveSpineMm, totalBookPages,
            coverResult, sectionResults, postPress, pricing
        });

        return {
            valid: true,
            bookQty,
            bindingSpec,
            autoSpineMm,
            effectiveSpineMm,
            flatCover,
            totalBookPages,
            coverResult,
            sectionResults,
            postPress,
            pricing,
            alerts: allAlerts,
            quoteText: internalText,
            customerQuoteText: customerText
        };
    }

    _buildQuoteTexts({ s, jobW, jobL, bookQty, bindingSpec, effectiveSpineMm, totalBookPages, coverResult, sectionResults, postPress, pricing }) {
        const covLine = s.cover.enabled && coverResult?.eval
            ? `• ปก: ${s.cover.paperName} (${coverResult.eval.printModeLabel}${postPress.totalCoverCoatingCost > 0 ? `, ${s.coverCoatingDetail}` : ''})`
            : `• ปก: ไม่แยกปก`;

        const secLines = sectionResults.map((r, i) =>
            `• เนื้อใน #${i + 1} (${r.section.name}): ${r.section.pages} หน้า | ${r.eval.printModeLabel} | ${r.section.paperName}`
        );
        const customSpecNames = postPress.customItems.filter(ci => ci.total > 0).map(ci => ci.name);
        const spineText = bindingSpec.hasSpine ? ` (สัน ~${effectiveSpineMm.toFixed(1)} มม.)` : '';

        const blocks = [];
        if (s.cover.enabled && coverResult?.eval) {
            const ce = coverResult.eval;
            blocks.push([
                `▸ [ส่วนปก — DIGITAL]`,
                `• เครื่องพิมพ์: ${ce.machineName}`,
                `• กระดาษ: ${s.cover.paperName} (โรงงาน ${s.cover.factoryW}×${s.cover.factoryL}" → แผ่น Digital ${ce.pressW_in}×${ce.pressL_in}" | วาง ${ce.jobsPerPress} ปก/แผ่น)`,
                `1. ค่ากระดาษ: ${formatMoney(ce.totalPaperCost)}`,
                `   └ พิมพ์จริง ${formatInt(ce.netPressSheets)} + เผื่อเสีย ${formatInt(ce.totalWasteSheets)} = ${formatInt(ce.totalPressSheets)} แผ่น (${ce.billableReams.toFixed(3)} รีม @ ฿${formatInt(s.cover.paperReamPrice)})`,
                `2. ค่าพิมพ์ DIGITAL (ไม่มีเพลท): ${formatMoney(ce.totalPressCost)}`,
                `   └ ${formatInt(ce.totalPressSheets)} แผ่น × ${ce.clickFormulaText}`,
                `• รวมต้นทุนส่วนปก: ${formatMoney(ce.componentTotalCost)}`
            ].join('\n'));
        }

        sectionResults.forEach((sr, i) => {
            const ev = sr.eval;
            const sec = sr.section;
            blocks.push([
                `▸ [เนื้อใน #${i + 1}: ${sec.name} — ${sec.pages} หน้า | DIGITAL]`,
                `• เครื่องพิมพ์: ${ev.machineName}`,
                `• กระดาษ: ${sec.paperName} (โรงงาน ${sec.factoryW}×${sec.factoryL}" → แผ่น Digital ${ev.pressW_in}×${ev.pressL_in}" | ${ev.pagesPerSheet} หน้า/แผ่น)`,
                `1. ค่ากระดาษ: ${formatMoney(ev.totalPaperCost)}`,
                `   └ พิมพ์จริง ${formatInt(ev.totalNetPressSheets)} + เผื่อเสีย/เข้าเล่ม ${formatInt(ev.totalWasteSheets)} = ${formatInt(ev.totalPressSheets)} แผ่น (${ev.billableReams.toFixed(3)} รีม @ ฿${formatInt(sec.paperReamPrice)})`,
                `2. ค่าพิมพ์ DIGITAL (ไม่มีเพลท): ${formatMoney(ev.totalPressCost)}`,
                `   └ ${formatInt(ev.totalPressSheets)} แผ่น × ${ev.clickFormulaText}`,
                `• รวมต้นทุนเนื้อใน #${i + 1}: ${formatMoney(ev.componentTotalCost)}`
            ].join('\n'));
        });

        const postLines = [];
        if (postPress.costArtwork > 0) postLines.push(`   • ค่าออกแบบ / จัดอาร์ตเวิร์ค: ${formatMoney(postPress.costArtwork)}`);
        if (postPress.totalCoverCoatingCost > 0) postLines.push(`   • ค่าเคลือบปก (${s.coverCoatingDetail}): ${formatMoney(postPress.totalCoverCoatingCost)}`);
        if (postPress.totalBindingCost > 0) postLines.push(`   • ค่าเข้าเล่ม (${bindingSpec.name}): ${formatMoney(postPress.totalBindingCost)}`);
        postPress.customItems.forEach(ci => {
            if (ci.total > 0) {
                const u = ci.mode === 'unit' ? ` (${formatMoney(ci.price)} × ${formatInt(bookQty)} เล่ม)` : '';
                postLines.push(`   • ${ci.name}${u}: ${formatMoney(ci.total)}`);
            }
        });
        blocks.push([
            `▸ [งานหลังพิมพ์ & เข้าเล่ม]`,
            `3. รวมงานหลังพิมพ์ & อื่นๆ: ${formatMoney(postPress.total)}`,
            ...postLines
        ].join('\n'));

        const act = pricing.active;
        const vatPct = pricing.vatRatePct;
        const vatModeTitle = pricing.vatMode === 'none'
            ? 'ราคา No VAT'
            : pricing.vatMode === 'add'
                ? `ราคา + VAT ${vatPct}%`
                : `ราคาภาษีในตัว VAT ${vatPct}%`;

        const priceLines = pricing.vatMode === 'none'
            ? [`• ยอดเสนอราคาสุทธิ: ${formatMoney(act.netTotal)} (ยังไม่รวม VAT ${vatPct}%)`, `• เฉลี่ยเล่มละ: ${formatMoney(act.unitNet)}`]
            : pricing.vatMode === 'add'
                ? [`• ราคาก่อน VAT: ${formatMoney(act.preVat)} (เล่มละ ${formatMoney(act.unitPreVat)})`, `• VAT ${vatPct}%: ${formatMoney(act.vatAmount)}`, `• ยอดสุทธิรวม VAT: ${formatMoney(act.netTotal)} (เล่มละ ${formatMoney(act.unitNet)})`]
                : [`• ราคาก่อน VAT: ${formatMoney(act.preVat)} (เล่มละ ${formatMoney(act.unitPreVat)})`, `• VAT ${vatPct}% (รวมในราคาแล้ว): ${formatMoney(act.vatAmount)}`, `• ยอดสุทธิรวมทั้งสิ้น: ${formatMoney(act.netTotal)} (เล่มละ ${formatMoney(act.unitNet)})`];

        const internalText = [
            `⚡ สรุปประเมินราคาภายใน (DIGITAL งานเล่ม) | OFFSET Print By TJ Print`,
            `(สำหรับออกใบเสนอราคา — ห้ามส่งส่วนต้นทุนให้ลูกค้า)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `📌 ข้อมูลงาน (สำหรับใส่ใบเสนอราคา)`,
            `• ชื่องาน: ${s.jobTitle}`,
            `• ขนาดรูปเล่ม: ${jobW} x ${jobL} ซม. | เข้าเล่ม: ${bindingSpec.name}${spineText}`,
            `• จำนวนผลิต: ${formatInt(bookQty)} เล่ม | เนื้อในรวม: ${totalBookPages} หน้า`,
            covLine,
            ...secLines,
            ...(customSpecNames.length ? [`• งานพิเศษเพิ่มเติม: ${customSpecNames.join(', ')}`] : []),
            `━━━━━━━━━━━━━━━━━━━━`,
            `🏭 ข้อมูลผลิต & ต้นทุนภายใน (DIGITAL)`,
            '',
            blocks.join('\n\n'),
            '',
            `💵 รวมต้นทุนผลิตทั้งหมด: ${formatMoney(pricing.totalCost)} (เฉลี่ย ${formatMoney(pricing.costPerUnit)} / เล่ม)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `📊 โครงสร้างราคา (ภายใน)`,
            `• วิธีคิดกำไร: ${act.method === 'margin' ? 'Margin' : 'Markup'} ${pricing.profitPct}% -> กำไรสุทธิ +${formatMoney(act.profitAmount)}`,
            ...(pricing.welfarePct > 0 ? [`• สวัสดิการลูกค้า (${pricing.welfarePct}% จากก่อน VAT): ${formatMoney(act.welfareAmount)}`] : []),
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 ยอดสำหรับออกใบเสนอราคา (${vatModeTitle})`,
            ...priceLines
        ].join('\n');

        const customerText = [
            `📚 ใบประเมินราคาสิ่งพิมพ์ (Digital แบบเล่ม) | OFFSET Print By TJ Print`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `• ชื่องาน: ${s.jobTitle}`,
            `• ขนาดรูปเล่ม: ${jobW} x ${jobL} ซม.`,
            `• การเข้าเล่ม: ${bindingSpec.name}${spineText}`,
            `• จำนวนหน้ารวมเนื้อใน: ${totalBookPages} หน้า`,
            covLine,
            ...secLines,
            ...(customSpecNames.length ? [`• งานพิเศษเพิ่มเติม: ${customSpecNames.join(', ')}`] : []),
            `• จำนวนผลิต: ${formatInt(bookQty)} เล่ม`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 สรุปราคาเสนอขาย (${vatModeTitle})`,
            ...priceLines
        ].join('\n');

        return { internalText, customerText };
    }
}
