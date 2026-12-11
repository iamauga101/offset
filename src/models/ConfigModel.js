/**
 * ConfigModel (MVC - Model Layer)
 * Manages loading config/default-config.json, validating schema,
 * merging browser localStorage overrides, and Import/Export JSON.
 */

import {
    clone,
    newId,
    parsePlateMm,
    SIZE_STR_RE,
    isValidNonNegativeNumber
} from '../utils/formatters.js';

export const STORAGE_KEY = 'offsetEstimatorConfig_v2';

export const FALLBACK_CONFIG = {
    version: '2.1.0',
    general: {
        vatRatePct: 7,
        vatInclusiveMode: 'preserveProfit',
        defaultMachineSelection: 'AUTO',
        defaultProfitPct: 35,
        defaultProfitMethod: 'margin',
        defaultWelfarePct: 0,
        defaultBleedCm: 0.6,
        defaultGripperCm: 1.0,
        defaultGripperEdge: 'long',
        defaultReamRoundMode: 'full'
    },
    digitalOrder: ['SC285', 'V180', 'V3060'],
    digitalMachines: {
        SC285: {
            no: 1,
            name: 'Fuji SC285 (สี - ขาวดำ)',
            period: 'ปี 2569-2573',
            supportsColor: true,
            colorClickRate: 2.9,
            bwClickRate: 0.34,
            maxSheetW: 13,
            maxSheetL: 19,
            defaultPressSize: '13x19',
            defaultWastePct: 2.5,
            defaultSetupWasteSheets: 5
        },
        V180: {
            no: 2,
            name: 'Fuji V180 (สี - ขาวดำ)',
            period: 'ปี 2569-2570',
            supportsColor: true,
            colorClickRate: 3.8,
            bwClickRate: 0.43,
            maxSheetW: 13,
            maxSheetL: 19,
            defaultPressSize: '13x19',
            defaultWastePct: 2.5,
            defaultSetupWasteSheets: 5
        },
        V3060: {
            no: 3,
            name: 'Fuji V3060 (ขาวดำล้วน)',
            period: 'ปี 2569-2570',
            supportsColor: false,
            colorClickRate: 0,
            bwClickRate: 0.32,
            maxSheetW: 13,
            maxSheetL: 19,
            defaultPressSize: '13x19',
            defaultWastePct: 2.0,
            defaultSetupWasteSheets: 5
        }
    },
    digitalSettings: {
        defaultMarginCm: 0.4,
        defaultReamRoundMode: 'exact',
        defaultBindingWasteSheets: 10,
        pressPresets: [
            { value: '13x19', label: '13 x 19 นิ้ว (ใหญ่สุด Digital - ตัด 4 จาก 31×43)' },
            { value: '12x18', label: '12 x 18 นิ้ว (ตัด 4 จาก 25×36)' },
            { value: '12.6x17.7', label: 'SRA3 (12.6 x 17.7 นิ้ว)' },
            { value: '11.7x16.5', label: 'A3 (11.7 x 16.5 นิ้ว)' }
        ]
    },
    machineOrder: ['MOV', 'ROLAND', 'MO', 'GTO'],
    machines: {
        MOV: {
            no: 1,
            name: 'เครื่อง MOV ตัด 4 (4 สี)',
            isFourColorPress: true,
            setupRate: 1200,
            setupRatePerColorUnder4: 300,
            runningRate: 450,
            minRuns: 3000,
            defaultPressSize: '18x25',
            maxSheetW: 18,
            maxSheetL: 25,
            inkRefW: 18,
            inkRefL: 25,
            plateMarginMm: 0,
            defaultSetupWasteFlat: 180,
            defaultSetupWastePerColorUnder4: 65,
            defaultRunningWastePct: 3,
            plates: [
                { id: 'mov_std', name: 'Plate ตัด 4 (650x550 mm)', price: 250, wMm: 650, lMm: 550 },
                { id: 'mov_sp', name: 'Plate ตัด 4 พิเศษ (670x560 mm)', price: 250, wMm: 670, lMm: 560 }
            ]
        },
        ROLAND: {
            no: 2,
            name: 'เครื่อง ROLAND ตัด 2 (1 สี)',
            isFourColorPress: false,
            setupRate: 500,
            runningRate: 300,
            minRuns: 3000,
            defaultPressSize: '25x36',
            maxSheetW: 25,
            maxSheetL: 36,
            inkRefW: 25,
            inkRefL: 36,
            plateMarginMm: 0,
            defaultSetupWastePerColor: 120,
            defaultRunningWastePct: 4,
            plates: [
                { id: 'r_std', name: 'Plate ตัด 2 (925x740 mm)', price: 600, wMm: 925, lMm: 740 },
                { id: 'r_sp', name: 'Plate ตัด 2 พิเศษ (1,040x800 mm)', price: 600, wMm: 1040, lMm: 800 }
            ]
        },
        MO: {
            no: 3,
            name: 'เครื่อง MO ตัด 4 (1 สี)',
            isFourColorPress: false,
            setupRate: 350,
            runningRate: 180,
            minRuns: 2000,
            defaultPressSize: '18x25',
            maxSheetW: 18,
            maxSheetL: 25,
            inkRefW: 18,
            inkRefL: 25,
            plateMarginMm: 0,
            defaultSetupWastePerColor: 75,
            defaultRunningWastePct: 2.5,
            plates: [
                { id: 'mo_std', name: 'Plate ตัด 4 (650x550 mm)', price: 250, wMm: 650, lMm: 550 },
                { id: 'mo_sp', name: 'Plate ตัด 4 พิเศษ (670x560 mm)', price: 250, wMm: 670, lMm: 560 }
            ]
        },
        GTO: {
            no: 4,
            name: 'เครื่อง GTO ตัด 5 (1 สี)',
            isFourColorPress: false,
            setupRate: 200,
            runningRate: 120,
            minRuns: 1000,
            defaultPressSize: '15x22',
            maxSheetW: 15,
            maxSheetL: 22,
            inkRefW: 15,
            inkRefL: 22,
            plateMarginMm: 0,
            defaultSetupWastePerColor: 40,
            defaultRunningWastePct: 2,
            plates: [
                { id: 'gto_5', name: 'Plate ตัด 5 (450x380 mm)', price: 200, wMm: 450, lMm: 380 },
                { id: 'gto_5sp', name: 'Plate ตัด 5 พิเศษ (525x459 mm)', price: 200, wMm: 525, lMm: 459 },
                { id: 'gto_8', name: 'Plate ตัด 8 (456x279 mm)', price: 150, wMm: 456, lMm: 279 },
                { id: 'gto_11', name: 'Plate ตัด 11 (381x254 mm)', price: 100, wMm: 381, lMm: 254 }
            ]
        }
    },
    inkLevels: [
        { id: 'ink1', name: 'งานพื้นทึบ 70-100% - ปก, โปสเตอร์, กล่อง', rate: 60 },
        { id: 'ink2', name: 'งานมีรูปภาพปานกลาง 30-70% - แผ่นพับ, ใบปลิว, แคตตาล็อก', rate: 40 },
        { id: 'ink3', name: 'งานมีรูปภาพเล็กน้อย 10-30%', rate: 25 },
        { id: 'ink4', name: 'งานตัวหนังสือล้วน - เนื้อในหนังสือ', rate: 15 }
    ],
    paperCatalog: [
        { id: 'art_105', name: 'อาร์ตมัน/ด้าน 105 แกรม', gsm: 105, thicknessMm: 0.095, factorySize: '25x36', reamPrice: 1200 },
        { id: 'art_120', name: 'อาร์ตมัน/ด้าน 120 แกรม', gsm: 120, thicknessMm: 0.11, factorySize: '25x36', reamPrice: 1350 },
        { id: 'art_130', name: 'อาร์ตมัน/ด้าน 130 แกรม', gsm: 130, thicknessMm: 0.12, factorySize: '25x36', reamPrice: 1450 },
        { id: 'art_160', name: 'อาร์ตมัน/ด้าน 160 แกรม', gsm: 160, thicknessMm: 0.15, factorySize: '25x36', reamPrice: 1850 },
        { id: 'card_210', name: 'อาร์ตการ์ด 210 แกรม', gsm: 210, thicknessMm: 0.23, factorySize: '25x36', reamPrice: 2400 },
        { id: 'card_250', name: 'อาร์ตการ์ด 250 แกรม', gsm: 250, thicknessMm: 0.28, factorySize: '25x36', reamPrice: 2850 },
        { id: 'card_300', name: 'อาร์ตการ์ด 300 แกรม', gsm: 300, thicknessMm: 0.35, factorySize: '25x36', reamPrice: 3400 },
        { id: 'green_75', name: 'ถนอมสายตา (Green Read) 75 แกรม', gsm: 75, thicknessMm: 0.10, factorySize: '24x35', reamPrice: 980 },
        { id: 'bond_70', name: 'ปอนด์ขาว 70 แกรม', gsm: 70, thicknessMm: 0.09, factorySize: '24x35', reamPrice: 850 },
        { id: 'bond_80', name: 'ปอนด์ขาว 80 แกรม', gsm: 80, thicknessMm: 0.10, factorySize: '24x35', reamPrice: 950 },
        { id: 'bond_100', name: 'ปอนด์ขาว 100 แกรม', gsm: 100, thicknessMm: 0.125, factorySize: '24x35', reamPrice: 1180 }
    ],
    paperSizes: {
        jobSizePresets: [
            { value: '21x29.7', label: 'A4 (21 x 29.7 ซม.)' },
            { value: '14.8x21', label: 'A5 (14.8 x 21 ซม.)' },
            { value: '18.2x25.7', label: 'B5 (18.2 x 25.7 ซม.)' },
            { value: '19x26', label: 'หนังสือ 8 หน้ายกพิเศษ (19 x 26 ซม.)' },
            { value: '29.7x42', label: 'A3 (29.7 x 42 ซม.)' },
            { value: '42x59.4', label: 'A2 (42 x 59.4 ซม.)' },
            { value: '9x5.5', label: 'นามบัตร (9 x 5.5 ซม.)' }
        ],
        factoryPresets: [
            { value: '25x36', label: '25 x 36 นิ้ว (มาตรฐานตัด 4 / ตัด 2)' },
            { value: '24x35', label: '24 x 35 นิ้ว (มาตรฐานกระดาษปอนด์/ถนอมสายตา)' },
            { value: '31x43', label: '31 x 43 นิ้ว (แผ่นใหญ่)' },
            { value: '28x40', label: '28 x 40 นิ้ว' }
        ],
        pressPresets: [
            { value: '18x25', label: 'ตัด 4 (18 x 25 นิ้ว) - MOV / MO' },
            { value: '17.5x24', label: 'ตัด 4 (17.5 x 24 นิ้ว) - MOV / MO' },
            { value: '21.5x31', label: 'ตัด 4 พิเศษ (21.5 x 31 นิ้ว)' },
            { value: '25x36', label: 'ตัด 2 (25 x 36 นิ้ว) - ROLAND' },
            { value: '24x35', label: 'ตัด 2 (24 x 35 นิ้ว) - ROLAND' },
            { value: '15x22', label: 'ตัด 5 / ตัด 6 (15 x 22 นิ้ว) - GTO' },
            { value: '12x18', label: 'ตัด 6 (12 x 18 นิ้ว) - GTO' }
        ]
    },
    bookSettings: {
        coverCoatingWasteSheets: 50,
        sectionSetupWastePerSig: 50,
        bindingWastePerSig: 40,
        foldingRatePerSigPer1000: 150,
        foldingMinCharge: 300,
        bindingTypes: {
            saddleStitch: { name: 'เย็บมุงหลังคา', hasSpine: false, ratePerBook: 1.5, minCharge: 500 },
            perfectBind: { name: 'ไสกาว', hasSpine: true, ratePerBook: 4.0, minCharge: 1500 },
            threadSewn: { name: 'เย็บกี่ไสกาว', hasSpine: true, ratePerBook: 8.0, minCharge: 3000 },
            spiralBind: { name: 'เข้าเล่มสันห่วง / สันเกลียว', hasSpine: false, ratePerBook: 12.0, minCharge: 300 }
        }
    }
};

export class ConfigModel {
    constructor(initialBase = FALLBACK_CONFIG) {
        this.baseConfig = clone(initialBase);
        this.config = clone(initialBase);
        this.listeners = new Set();
        this.storageAvailable = typeof localStorage !== 'undefined';
        this.loadedFromJsonFile = false;
    }

    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    notify() {
        for (const fn of this.listeners) {
            fn(this.config);
        }
    }

    getConfig() {
        return this.config;
    }

    async init(jsonUrl = './config/default-config.json') {
        if (typeof fetch === 'function') {
            try {
                const res = await fetch(jsonUrl, { cache: 'no-cache' });
                if (res.ok) {
                    const parsed = await res.json();
                    const baseMerged = clone(FALLBACK_CONFIG);
                    this._mergeInto(baseMerged, parsed);
                    this.baseConfig = clone(baseMerged);
                    this.config = clone(baseMerged);
                    this.loadedFromJsonFile = true;
                }
            } catch (_) {
                // Offline or file:// fallback uses FALLBACK_CONFIG
            }
        }

        this.loadFromStorage();
        return this.config;
    }

    loadFromStorage() {
        if (!this.storageAvailable) return false;
        try {
            const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('offsetEstimatorSettings_v1');
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return this.applyPartialConfig(parsed, false);
        } catch (_) {
            return false;
        }
    }

    saveToStorage() {
        if (!this.storageAvailable) return false;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
            return true;
        } catch (_) {
            return false;
        }
    }

    resetToDefault() {
        this.config = clone(this.baseConfig);
        if (this.storageAvailable) {
            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch (_) { /* ignore */ }
        }
        this.notify();
        return true;
    }

    exportJsonString() {
        return JSON.stringify(this.config, null, 2);
    }

    importJsonString(jsonText) {
        const parsed = JSON.parse(jsonText);
        const ok = this.applyPartialConfig(parsed, true);
        if (ok) {
            this.saveToStorage();
            this.notify();
        }
        return ok;
    }

    applyPartialConfig(obj, notifyListeners = true) {
        if (!obj || typeof obj !== 'object') return false;
        const applied = this._mergeInto(this.config, obj);
        if (applied && notifyListeners) {
            this.notify();
        }
        return applied;
    }

    _mergeInto(target, src) {
        let applied = false;

        // Legacy v1 top-level vatRatePct compatibility
        if (isValidNonNegativeNumber(src.vatRatePct) && Number(src.vatRatePct) <= 100) {
            target.general.vatRatePct = Number(src.vatRatePct);
            applied = true;
        }

        // 1. General
        if (src.general && typeof src.general === 'object') {
            const g = src.general;
            const numLimits = {
                vatRatePct: 100,
                defaultProfitPct: 95,
                defaultWelfarePct: 80,
                defaultBleedCm: 5,
                defaultGripperCm: 5
            };
            Object.entries(numLimits).forEach(([field, max]) => {
                if (isValidNonNegativeNumber(g[field]) && Number(g[field]) <= max) {
                    target.general[field] = Number(g[field]);
                    applied = true;
                }
            });
            if (['preserveProfit', 'absorbVat'].includes(g.vatInclusiveMode)) {
                target.general.vatInclusiveMode = g.vatInclusiveMode;
                applied = true;
            }
            if (typeof g.defaultMachineSelection === 'string' && g.defaultMachineSelection.trim()) {
                target.general.defaultMachineSelection = g.defaultMachineSelection.trim();
                applied = true;
            }
            if (['margin', 'markup'].includes(g.defaultProfitMethod)) {
                target.general.defaultProfitMethod = g.defaultProfitMethod;
                applied = true;
            }
            if (['long', 'short'].includes(g.defaultGripperEdge)) {
                target.general.defaultGripperEdge = g.defaultGripperEdge;
                applied = true;
            }
            if (['exact', 'half', 'full'].includes(g.defaultReamRoundMode)) {
                target.general.defaultReamRoundMode = g.defaultReamRoundMode;
                applied = true;
            }
        }

        // 2. Machines
        if (src.machines && typeof src.machines === 'object') {
            const numFields = [
                'setupRate',
                'setupRatePerColorUnder4',
                'runningRate',
                'minRuns',
                'defaultSetupWasteFlat',
                'defaultSetupWastePerColorUnder4',
                'defaultSetupWastePerColor',
                'defaultRunningWastePct',
                'maxSheetW',
                'maxSheetL',
                'inkRefW',
                'inkRefL',
                'plateMarginMm'
            ];

            const incomingKeys = Array.isArray(src.machineOrder)
                ? src.machineOrder.filter(k => src.machines[k])
                : Object.keys(src.machines);

            incomingKeys.forEach(key => {
                const mSrc = src.machines[key];
                if (!mSrc || typeof mSrc !== 'object') return;

                if (!target.machines[key]) {
                    // Support custom machine definitions from JSON
                    target.machines[key] = {
                        no: target.machineOrder.length + 1,
                        name: String(mSrc.name || key).trim().slice(0, 120),
                        isFourColorPress: Boolean(mSrc.isFourColorPress),
                        setupRate: 500,
                        setupRatePerColorUnder4: 300,
                        runningRate: 200,
                        minRuns: 1000,
                        defaultPressSize: '18x25',
                        maxSheetW: 18,
                        maxSheetL: 25,
                        inkRefW: 18,
                        inkRefL: 25,
                        plateMarginMm: 0,
                        defaultSetupWasteFlat: 150,
                        defaultSetupWastePerColorUnder4: 60,
                        defaultSetupWastePerColor: 60,
                        defaultRunningWastePct: 3,
                        plates: [{ id: newId('pl'), name: 'Plate มาตรฐาน', price: 250, wMm: 650, lMm: 550 }]
                    };
                    if (!target.machineOrder.includes(key)) {
                        target.machineOrder.push(key);
                    }
                }

                const m = target.machines[key];
                if (typeof mSrc.name === 'string' && mSrc.name.trim()) {
                    m.name = mSrc.name.trim().slice(0, 120);
                }
                if (typeof mSrc.isFourColorPress === 'boolean') {
                    m.isFourColorPress = mSrc.isFourColorPress;
                }
                numFields.forEach(f => {
                    if (isValidNonNegativeNumber(mSrc[f]) && (!/^(maxSheet|inkRef)/.test(f) || Number(mSrc[f]) > 0)) {
                        m[f] = f === 'minRuns' ? Math.round(Number(mSrc[f])) : Number(mSrc[f]);
                    }
                });
                if (typeof mSrc.defaultPressSize === 'string' && SIZE_STR_RE.test(mSrc.defaultPressSize)) {
                    m.defaultPressSize = mSrc.defaultPressSize;
                }
                if (Array.isArray(mSrc.plates)) {
                    const seen = new Set();
                    const plates = mSrc.plates
                        .filter(pl => pl && typeof pl.name === 'string' && pl.name.trim() && isValidNonNegativeNumber(pl.price))
                        .map(pl => {
                            let id = String(pl.id || '').replace(/[^A-Za-z0-9_-]/g, '');
                            if (!id || seen.has(id)) id = newId('p');
                            seen.add(id);
                            const dims = parsePlateMm(pl.name);
                            return {
                                id,
                                name: pl.name.trim().slice(0, 120),
                                price: Number(pl.price),
                                wMm: isValidNonNegativeNumber(pl.wMm) ? Number(pl.wMm) : dims.w,
                                lMm: isValidNonNegativeNumber(pl.lMm) ? Number(pl.lMm) : dims.l
                            };
                        });
                    if (plates.length > 0) {
                        m.plates = plates;
                    }
                }
                applied = true;
            });
        }

        // 3. Ink Levels
        if (Array.isArray(src.inkLevels)) {
            const seen = new Set();
            const levels = src.inkLevels
                .filter(l => l && typeof l.name === 'string' && l.name.trim() && isValidNonNegativeNumber(l.rate))
                .map(l => {
                    let id = String(l.id || '').replace(/[^A-Za-z0-9_-]/g, '');
                    if (!id || seen.has(id)) id = newId('ink');
                    seen.add(id);
                    return { id, name: l.name.trim().slice(0, 120), rate: Number(l.rate) };
                });
            if (levels.length > 0) {
                target.inkLevels = levels;
                applied = true;
            }
        }

        // 4. Paper Catalog
        if (Array.isArray(src.paperCatalog)) {
            const seen = new Set();
            const papers = src.paperCatalog
                .filter(p => p && typeof p.name === 'string' && p.name.trim() && isValidNonNegativeNumber(p.reamPrice))
                .map(p => {
                    let id = String(p.id || '').replace(/[^A-Za-z0-9_-]/g, '');
                    if (!id || seen.has(id)) id = newId('paper');
                    seen.add(id);
                    return {
                        id,
                        name: p.name.trim().slice(0, 120),
                        gsm: isValidNonNegativeNumber(p.gsm) ? Number(p.gsm) : 100,
                        thicknessMm: isValidNonNegativeNumber(p.thicknessMm) ? Number(p.thicknessMm) : 0.1,
                        factorySize: SIZE_STR_RE.test(String(p.factorySize || '')) ? p.factorySize : '25x36',
                        reamPrice: Number(p.reamPrice)
                    };
                });
            if (papers.length > 0) {
                target.paperCatalog = papers;
                applied = true;
            }
        }

        // 5. Book Settings
        if (src.bookSettings && typeof src.bookSettings === 'object') {
            const bs = src.bookSettings;
            const bFields = [
                'coverCoatingWasteSheets',
                'sectionSetupWastePerSig',
                'bindingWastePerSig',
                'foldingRatePerSigPer1000',
                'foldingMinCharge'
            ];
            bFields.forEach(f => {
                if (isValidNonNegativeNumber(bs[f])) {
                    target.bookSettings[f] = Number(bs[f]);
                    applied = true;
                }
            });
            if (bs.bindingTypes && typeof bs.bindingTypes === 'object') {
                Object.keys(target.bookSettings.bindingTypes).forEach(btKey => {
                    const bSrc = bs.bindingTypes[btKey];
                    if (!bSrc || typeof bSrc !== 'object') return;
                    const bt = target.bookSettings.bindingTypes[btKey];
                    if (typeof bSrc.name === 'string' && bSrc.name.trim()) bt.name = bSrc.name.trim();
                    if (typeof bSrc.hasSpine === 'boolean') bt.hasSpine = bSrc.hasSpine;
                    if (isValidNonNegativeNumber(bSrc.ratePerBook)) bt.ratePerBook = Number(bSrc.ratePerBook);
                    if (isValidNonNegativeNumber(bSrc.minCharge)) bt.minCharge = Number(bSrc.minCharge);
                    applied = true;
                });
            }
        }

        // 6. Digital Machines & Settings
        if (src.digitalMachines && typeof src.digitalMachines === 'object') {
            const dKeys = Array.isArray(src.digitalOrder)
                ? src.digitalOrder.filter(k => src.digitalMachines[k])
                : Object.keys(src.digitalMachines);
            const dNumFields = ['colorClickRate', 'bwClickRate', 'maxSheetW', 'maxSheetL', 'defaultWastePct', 'defaultSetupWasteSheets'];

            dKeys.forEach(key => {
                const dmSrc = src.digitalMachines[key];
                if (!dmSrc || typeof dmSrc !== 'object') return;
                if (!target.digitalMachines[key]) {
                    target.digitalMachines[key] = {
                        no: target.digitalOrder.length + 1,
                        name: String(dmSrc.name || key).trim().slice(0, 120),
                        period: String(dmSrc.period || '').trim().slice(0, 60),
                        supportsColor: Boolean(dmSrc.supportsColor),
                        colorClickRate: 0,
                        bwClickRate: 0.35,
                        maxSheetW: 13,
                        maxSheetL: 19,
                        defaultPressSize: '13x19',
                        defaultWastePct: 2.5,
                        defaultSetupWasteSheets: 5
                    };
                    if (!target.digitalOrder.includes(key)) target.digitalOrder.push(key);
                }
                const dm = target.digitalMachines[key];
                if (typeof dmSrc.name === 'string' && dmSrc.name.trim()) dm.name = dmSrc.name.trim().slice(0, 120);
                if (typeof dmSrc.period === 'string') dm.period = dmSrc.period.trim().slice(0, 60);
                if (typeof dmSrc.supportsColor === 'boolean') dm.supportsColor = dmSrc.supportsColor;
                if (typeof dmSrc.defaultPressSize === 'string' && SIZE_STR_RE.test(dmSrc.defaultPressSize)) {
                    dm.defaultPressSize = dmSrc.defaultPressSize;
                }
                dNumFields.forEach(f => {
                    if (isValidNonNegativeNumber(dmSrc[f]) && (!/^maxSheet/.test(f) || Number(dmSrc[f]) > 0)) {
                        dm[f] = Number(dmSrc[f]);
                    }
                });
                applied = true;
            });
        }

        if (src.digitalSettings && typeof src.digitalSettings === 'object') {
            const ds = src.digitalSettings;
            if (isValidNonNegativeNumber(ds.defaultMarginCm) && Number(ds.defaultMarginCm) <= 5) {
                target.digitalSettings.defaultMarginCm = Number(ds.defaultMarginCm);
                applied = true;
            }
            if (['exact', 'half', 'full'].includes(ds.defaultReamRoundMode)) {
                target.digitalSettings.defaultReamRoundMode = ds.defaultReamRoundMode;
                applied = true;
            }
            if (isValidNonNegativeNumber(ds.defaultBindingWasteSheets)) {
                target.digitalSettings.defaultBindingWasteSheets = Number(ds.defaultBindingWasteSheets);
                applied = true;
            }
        }

        return applied;
    }

    // --- Granular Mutators for SettingsController ---
    updateGeneral(field, value) {
        this.config.general[field] = value;
        this.saveToStorage();
        this.notify();
    }

    updateMachineField(key, field, value) {
        const m = this.config.machines[key];
        if (!m) return false;
        m[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    updatePlateField(key, idx, field, value) {
        const pl = this.config.machines[key]?.plates?.[idx];
        if (!pl) return false;
        pl[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    addPlate(key) {
        const m = this.config.machines[key];
        if (!m) return false;
        m.plates.push({ id: newId('p'), name: 'Plate ขนาดใหม่', price: 250, wMm: 650, lMm: 550 });
        this.saveToStorage();
        this.notify();
        return true;
    }

    removePlate(key, idx) {
        const m = this.config.machines[key];
        if (!m || m.plates.length <= 1) return false;
        m.plates.splice(idx, 1);
        this.saveToStorage();
        this.notify();
        return true;
    }

    updateInkField(idx, field, value) {
        const lv = this.config.inkLevels[idx];
        if (!lv) return false;
        lv[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    addInkLevel() {
        this.config.inkLevels.push({ id: newId('ink'), name: 'ระดับความหนาแน่นหมึกใหม่', rate: 30 });
        this.saveToStorage();
        this.notify();
    }

    removeInkLevel(idx) {
        if (this.config.inkLevels.length <= 1) return false;
        this.config.inkLevels.splice(idx, 1);
        this.saveToStorage();
        this.notify();
        return true;
    }

    updatePaperField(idx, field, value) {
        const p = this.config.paperCatalog[idx];
        if (!p) return false;
        p[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    addPaper() {
        this.config.paperCatalog.push({
            id: newId('paper'),
            name: 'กระดาษชนิดใหม่ 100 แกรม',
            gsm: 100,
            thicknessMm: 0.10,
            factorySize: '25x36',
            reamPrice: 1200
        });
        this.saveToStorage();
        this.notify();
    }

    removePaper(idx) {
        if (this.config.paperCatalog.length <= 1) return false;
        this.config.paperCatalog.splice(idx, 1);
        this.saveToStorage();
        this.notify();
        return true;
    }

    updateBookSetting(field, value) {
        if (!(field in this.config.bookSettings)) return false;
        this.config.bookSettings[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    updateBindingTypeField(typeKey, field, value) {
        const bt = this.config.bookSettings.bindingTypes[typeKey];
        if (!bt) return false;
        bt[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    updateDigitalMachineField(key, field, value) {
        const dm = this.config.digitalMachines[key];
        if (!dm) return false;
        dm[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }

    updateDigitalSetting(field, value) {
        if (!(field in this.config.digitalSettings)) return false;
        this.config.digitalSettings[field] = value;
        this.saveToStorage();
        this.notify();
        return true;
    }
}
