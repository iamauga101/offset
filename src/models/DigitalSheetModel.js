/**
 * DigitalSheetModel (MVC - Model Layer)
 * Manages state and calculation pipeline for Digital Sheet printing jobs
 * (นามบัตร, การ์ดเชิญ, โปสการ์ด, ใบปลิวจำนวนน้อย, เมนู, โปสเตอร์ A3)
 */

import { DigitalCostModel } from './DigitalCostModel.js';
import { PricingModel } from './PricingModel.js';
import { clone, formatMoney, formatInt, newId, parseSizeStr } from '../utils/formatters.js';

export class DigitalSheetModel {
    constructor(configModel) {
        this.configModel = configModel;
        this.state = this.createDefaultState();
    }

    createDefaultState() {
        const cfg = this.configModel.getConfig();
        const g = cfg.general;
        const ds = cfg.digitalSettings;
        const defaultPaper = cfg.paperCatalog.find(p => p.id === 'card_250') || cfg.paperCatalog[0];
        const { w: fw, l: fl } = parseSizeStr(defaultPaper?.factorySize || '25x36', 25, 36);

        return {
            jobTitle: 'นามบัตร / การ์ดสี Digital (2 หน้า)',
            jobSizePreset: '9x5.5',
            jobW: 9,
            jobL: 5.5,
            jobQty: 500,
            bleedAllowance: 0.4,

            machineSelection: 'AUTO', // 'AUTO' | 'SC285' | 'V180' | 'V3060'
            printMode: 'color_color', // 'color_1' | 'color_color' | 'color_bw' | 'bw_bw' | 'bw_1'

            paperCatalogId: defaultPaper?.id || 'custom',
            paperName: defaultPaper?.name || 'อาร์ตการ์ด 250 แกรม',
            paperReamPrice: defaultPaper?.reamPrice ?? 2850,
            factoryPaperPreset: defaultPaper?.factorySize || '25x36',
            factoryW: fw,
            factoryL: fl,
            pressPaperPreset: '12x18',
            pressW: 12,
            pressL: 18,

            marginCm: ds.defaultMarginCm,
            setupWasteManual: null,
            wastePctManual: null,
            extraPostPressWasteSheets: 0,
            reamRoundMode: ds.defaultReamRoundMode || 'exact',

            costArtwork: 0,
            coatingDetail: 'เคลือบลามิเนตด้าน',
            coatingMode: 'lump',
            costCoating: 0,
            cuttingDetail: 'ค่าตัดเจี๊ยน / ตัดปลีก',
            cuttingMode: 'lump',
            costCutting: 100,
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

    selectMachine(val) {
        this.state.machineSelection = val;
        this.state.setupWasteManual = null;
        this.state.wastePctManual = null;
    }

    addCustomPostPress(name = '', mode = 'lump', price = 0) {
        const idx = this.state.customPostPressItems.length + 1;
        this.state.customPostPressItems.push({
            id: newId('dpp'),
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
        this.state = this.createDefaultState();
        if (key === 'namecard') {
            this.updateState({
                jobTitle: 'นามบัตร 4 สี หน้า-หลัง (500 ใบ)',
                jobSizePreset: '9x5.5',
                jobW: 9,
                jobL: 5.5,
                jobQty: 500,
                printMode: 'color_color',
                costCutting: 100
            });
            this.selectPaperFromCatalog('card_250');
        } else if (key === 'flyerA4Digital') {
            this.updateState({
                jobTitle: 'ใบปลิว A4 ด่วน 200 แผ่น (สี+สี)',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 200,
                printMode: 'color_color',
                costCutting: 50
            });
            this.selectPaperFromCatalog('art_130');
        } else if (key === 'bwDocA4') {
            this.updateState({
                jobTitle: 'เอกสาร A4 ขาวดำ หน้า-หลัง (500 แผ่น)',
                jobSizePreset: '21x29.7',
                jobW: 21,
                jobL: 29.7,
                jobQty: 500,
                printMode: 'bw_bw',
                costCutting: 50
            });
            this.selectPaperFromCatalog('bond_80');
        }
    }

    calculate() {
        const cfg = this.configModel.getConfig();
        const s = this.state;

        const jobQty = Math.max(1, Math.round(Number(s.jobQty) || 1));
        const jobW = Math.max(0.5, Number(s.jobW) || 9);
        const jobL = Math.max(0.5, Number(s.jobL) || 5.5);
        const bleed = Math.max(0, Number(s.bleedAllowance) || 0);
        const effJobW_cm = +(jobW + bleed).toFixed(2);
        const effJobL_cm = +(jobL + bleed).toFixed(2);

        const baseParams = {
            factoryW_in: Math.max(1, Number(s.factoryW) || 25),
            factoryL_in: Math.max(1, Number(s.factoryL) || 36),
            paperReamPrice: Math.max(0, Number(s.paperReamPrice) || 0),
            reamRoundMode: s.reamRoundMode,
            effJobW_cm,
            effJobL_cm,
            jobQty,
            printMode: s.printMode,
            marginCm: Math.max(0, Number(s.marginCm) || 0),
            extraPostPressWasteSheets: Math.max(0, Number(s.extraPostPressWasteSheets) || 0)
        };

        const optimization = DigitalCostModel.optimizeDigitalSheet(baseParams, cfg);
        const isAutoMachine = s.machineSelection === 'AUTO' || !cfg.digitalMachines[s.machineSelection];

        let pressEval;
        if (isAutoMachine) {
            if (optimization.bestOption) {
                pressEval = (s.setupWasteManual !== null || s.wastePctManual !== null)
                    ? DigitalCostModel.evaluateSheetOnDigital({
                        ...baseParams,
                        machineKey: optimization.bestOption.machineKey,
                        pressW_in: optimization.bestOption.pressW_in,
                        pressL_in: optimization.bestOption.pressL_in,
                        setupWasteOverride: s.setupWasteManual,
                        wastePctOverride: s.wastePctManual
                    }, cfg)
                    : optimization.bestOption;
            } else {
                pressEval = DigitalCostModel.evaluateSheetOnDigital({
                    ...baseParams,
                    machineKey: cfg.digitalOrder[0],
                    pressW_in: Number(s.pressW) || 13,
                    pressL_in: Number(s.pressL) || 19
                }, cfg);
            }
        } else {
            pressEval = DigitalCostModel.evaluateSheetOnDigital({
                ...baseParams,
                machineKey: s.machineSelection,
                pressW_in: Math.max(1, Number(s.pressW) || 13),
                pressL_in: Math.max(1, Number(s.pressL) || 19),
                setupWasteOverride: s.setupWasteManual,
                wastePctOverride: s.wastePctManual
            }, cfg);
        }

        // Post-Press
        const costArtwork = Math.max(0, Number(s.costArtwork) || 0);
        const coatingRate = Math.max(0, Number(s.costCoating) || 0);
        const totalCoatingCost = s.coatingMode === 'unit' ? coatingRate * jobQty : coatingRate;
        const cuttingRate = Math.max(0, Number(s.costCutting) || 0);
        const totalCuttingCost = s.cuttingMode === 'unit' ? cuttingRate * jobQty : cuttingRate;

        const customItemsEvaluated = s.customPostPressItems.map(item => ({
            ...clone(item),
            total: item.mode === 'unit' ? item.price * jobQty : item.price
        }));
        const totalCustomCost = customItemsEvaluated.reduce((acc, i) => acc + i.total, 0);
        const totalPostPressCost = costArtwork + totalCoatingCost + totalCuttingCost + totalCustomCost;

        if (!pressEval.valid) {
            return {
                valid: false,
                isAutoMachine,
                effJobW_cm,
                effJobL_cm,
                pressEval,
                optimization,
                alerts: pressEval.alerts || [],
                quoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้: กรุณาตรวจสอบขนาดงานหรือเครื่องพิมพ์ Digital ที่เลือก',
                customerQuoteText: '⚠️ ยังออกใบประเมินราคาไม่ได้'
            };
        }

        const totalCost = pressEval.totalPaperCost + pressEval.totalPressCost + totalPostPressCost;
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

        const postPress = {
            costArtwork,
            coatingRate,
            totalCoatingCost,
            cuttingRate,
            totalCuttingCost,
            customItems: customItemsEvaluated,
            totalCustomCost,
            totalPostPressCost
        };

        const { internalText, customerText } = this._buildQuoteTexts({
            s, jobW, jobL, jobQty, pressEval, postPress, pricing
        });

        return {
            valid: true,
            isAutoMachine,
            effJobW_cm,
            effJobL_cm,
            pressEval,
            optimization,
            postPress,
            pricing,
            alerts: pressEval.alerts || [],
            quoteText: internalText,
            customerQuoteText: customerText
        };
    }

    _buildQuoteTexts({ s, jobW, jobL, jobQty, pressEval, postPress, pricing }) {
        const postSpecLines = [];
        const postDetailLines = [];
        if (postPress.costArtwork > 0) postDetailLines.push(`   • ค่าออกแบบ / จัดอาร์ตเวิร์ค: ${formatMoney(postPress.costArtwork)}`);
        if (postPress.totalCoatingCost > 0) {
            postSpecLines.push(s.coatingDetail || 'เคลือบผิว');
            postDetailLines.push(`   • ค่าเคลือบ (${s.coatingDetail || 'เคลือบผิว'}): ${formatMoney(postPress.totalCoatingCost)}`);
        }
        if (postPress.totalCuttingCost > 0) {
            postSpecLines.push(s.cuttingDetail || 'ตัดเจี๊ยน');
            postDetailLines.push(`   • ค่าตัด/พับ (${s.cuttingDetail || 'ตัดเจี๊ยน'}): ${formatMoney(postPress.totalCuttingCost)}`);
        }
        postPress.customItems.forEach(i => {
            if (i.total > 0) {
                postSpecLines.push(i.name);
                const u = i.mode === 'unit' ? ` (${formatMoney(i.price)} × ${formatInt(jobQty)} ชิ้น)` : '';
                postDetailLines.push(`   • ${i.name}${u}: ${formatMoney(i.total)}`);
            }
        });

        const act = pricing.active;
        const vatPct = pricing.vatRatePct;
        const vatModeTitle = pricing.vatMode === 'none'
            ? 'ราคา No VAT'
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
            `⚡ สรุปประเมินราคาภายใน (DIGITAL งานแผ่น) | OFFSET Print By TJ Print`,
            `(สำหรับออกใบเสนอราคา — ห้ามส่งส่วนต้นทุนให้ลูกค้า)`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `📌 ข้อมูลงาน (สำหรับใส่ใบเสนอราคา)`,
            `• ชื่องาน: ${s.jobTitle || 'งานพิมพ์ดิจิทัล'}`,
            `• ขนาดสำเร็จ: ${jobW} x ${jobL} ซม.`,
            `• จำนวนผลิต: ${formatInt(jobQty)} ชิ้น`,
            `• รูปแบบพิมพ์: ${pressEval.printModeLabel}`,
            `• กระดาษ: ${s.paperName}`,
            ...(postSpecLines.length ? [`• งานหลังพิมพ์: ${postSpecLines.join(', ')}`] : []),
            `━━━━━━━━━━━━━━━━━━━━`,
            `🏭 ข้อมูลผลิต & ต้นทุนภายใน (DIGITAL)`,
            `• เครื่องพิมพ์: ${pressEval.machineName}`,
            `• กระดาษ: ${s.paperName} (โรงงาน ${s.factoryW}×${s.factoryL}" → แผ่น Digital ${pressEval.pressW_in}×${pressEval.pressL_in}" | วาง ${pressEval.jobsPerPress} ชิ้น/แผ่น)`,
            `1. ค่ากระดาษ: ${formatMoney(pressEval.totalPaperCost)}`,
            `   └ พิมพ์จริง ${formatInt(pressEval.netPressSheets)} + เผื่อเสีย ${formatInt(pressEval.totalWasteSheets)} = ${formatInt(pressEval.totalPressSheets)} แผ่น (${pressEval.billableReams.toFixed(3)} รีม @ ฿${formatInt(s.paperReamPrice)})`,
            `2. ค่าพิมพ์ DIGITAL (ไม่มีเพลท): ${formatMoney(pressEval.totalPressCost)}`,
            `   └ ${formatInt(pressEval.totalPressSheets)} แผ่น × ${pressEval.clickFormulaText}`,
            `3. งานหลังพิมพ์ & อื่นๆ: ${formatMoney(postPress.totalPostPressCost)}`,
            ...postDetailLines,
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
            `📄 ใบประเมินราคาสิ่งพิมพ์ (Digital) | OFFSET Print By TJ Print`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `• ชื่องาน: ${s.jobTitle || 'งานพิมพ์ดิจิทัล'}`,
            `• ขนาดสำเร็จ: ${jobW} x ${jobL} ซม.`,
            `• รูปแบบการพิมพ์: ${pressEval.printModeLabel}`,
            `• กระดาษ: ${s.paperName}`,
            ...(postSpecLines.length ? [`• งานหลังพิมพ์: ${postSpecLines.join(', ')}`] : []),
            `• จำนวนผลิต: ${formatInt(jobQty)} ชิ้น`,
            `━━━━━━━━━━━━━━━━━━━━`,
            `💰 สรุปราคาเสนอขาย (${vatModeTitle})`,
            ...priceLines
        ].join('\n');

        return { internalText, customerText };
    }
}
