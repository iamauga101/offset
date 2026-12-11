/**
 * SettingsView (MVC - View Layer)
 * Full Configuration & JSON Setup management UI for machines, plates,
 * paper catalog (with spine thickness mm), ink rates, book binding rates, and VAT.
 */

import { escapeHtml } from '../utils/formatters.js';

const INPUT_BASE = 'rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none min-w-0';
const INPUT_CLS = `w-full ${INPUT_BASE}`;
const LABEL_CLS = 'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1 truncate';

export class SettingsView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
    }

    bind(handlers) {
        this.handlers = handlers;
    }

    setStatus(msg, isWarn = false) {
        const el = this.mountEl.querySelector('#st_saveStatus');
        if (!el) return;
        el.textContent = msg;
        el.className = 'text-xs mt-1 font-medium ' + (isWarn ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400');
    }

    updateJsonPreview(jsonStr) {
        const ta = this.mountEl.querySelector('#st_jsonPreviewArea');
        if (ta) ta.value = jsonStr;
    }

    render(config, loadedFromJsonFile = true, jsonPreviewStr = '') {
        const pressOptions = config.paperSizes.pressPresets || [];
        const factoryOptions = config.paperSizes.factoryPresets || [];

        const machineCardsHtml = config.machineOrder.map(key => {
            const m = config.machines[key];
            if (!m) return '';
            const four = m.isFourColorPress;
            const opts = [...pressOptions];
            if (!opts.some(o => o.value === m.defaultPressSize)) {
                opts.push({ value: m.defaultPressSize, label: `${m.defaultPressSize} นิ้ว` });
            }

            const plateRows = m.plates.map((pl, idx) => `
                <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70 space-y-2" data-plate-key="${escapeHtml(key)}" data-plate-idx="${idx}">
                    <div class="flex items-center gap-2">
                        <input type="text" data-plate-field="name" value="${escapeHtml(pl.name)}" class="${INPUT_CLS} flex-1" placeholder="ชื่อ/ขนาดเพลท">
                        <button type="button" data-remove-plate="${escapeHtml(key)}:${idx}" ${m.plates.length <= 1 ? 'disabled' : ''}
                            class="p-2 shrink-0 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 disabled:opacity-30 transition" title="ลบเพลท">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                    <div class="grid grid-cols-3 gap-2 items-center">
                        <div class="relative">
                            <input type="number" min="0" step="1" data-plate-field="wMm" value="${pl.wMm || 0}" class="${INPUT_CLS} pr-10" title="กว้าง (มม.)" placeholder="กว้าง">
                            <span class="absolute right-2.5 top-2.5 text-[10px] text-slate-400 pointer-events-none">กว้าง มม.</span>
                        </div>
                        <div class="relative">
                            <input type="number" min="0" step="1" data-plate-field="lMm" value="${pl.lMm || 0}" class="${INPUT_CLS} pr-10" title="ยาว (มม.)" placeholder="ยาว">
                            <span class="absolute right-2.5 top-2.5 text-[10px] text-slate-400 pointer-events-none">ยาว มม.</span>
                        </div>
                        <div class="relative">
                            <input type="number" min="0" step="10" data-plate-field="price" value="${pl.price}" class="${INPUT_CLS} pr-12" title="ราคาต่อแผ่น">
                            <span class="absolute right-2.5 top-2.5 text-[10px] text-slate-400 pointer-events-none">฿/แผ่น</span>
                        </div>
                    </div>
                </div>
            `).join('');

            return `
            <section class="min-w-0 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6" data-mach-key="${escapeHtml(key)}">
                <div class="flex items-center justify-between mb-3">
                    <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">เครื่อง ${escapeHtml(key)}</h3>
                    <span class="text-[11px] px-2.5 py-0.5 rounded-full ${four ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}">
                        ${four ? 'เครื่อง 4 สี (วิ่งรอบเดียว)' : 'เครื่อง 1 สี (คูณจำนวนสี)'}
                    </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="sm:col-span-2">
                        <label class="${LABEL_CLS}">ชื่อเครื่อง</label>
                        <input type="text" data-mach-field="name" value="${escapeHtml(m.name)}" class="${INPUT_CLS}">
                    </div>
                    ${this._numField(four ? 'ค่าตั้งเครื่อง 4 สี (เหมา)' : 'ค่าตั้งเครื่อง (ต่อสี)', 'data-mach-field="setupRate"', m.setupRate, 10, four ? 'บาท/ชุด' : 'บาท/สี')}
                    ${four ? this._numField('ค่าตั้งเครื่องเมื่อพิมพ์ 1-3 สี', 'data-mach-field="setupRatePerColorUnder4"', m.setupRatePerColorUnder4 || 300, 10, 'บาท/สี') : ''}
                    ${this._numField(four ? 'ค่าวิ่ง (เหมาทุกสี)' : 'ค่าวิ่ง (ต่อสี)', 'data-mach-field="runningRate"', m.runningRate, 10, 'บาท/พันรอบ')}
                    ${this._numField('ขั้นต่ำรอบพิมพ์', 'data-mach-field="minRuns"', m.minRuns, 100, 'รอบ')}
                    <div>
                        <label class="${LABEL_CLS}">ขนาดแผ่นเข้าแท่นเริ่มต้น</label>
                        <select data-mach-field="defaultPressSize" class="${INPUT_CLS}">
                            ${opts.map(o => `<option value="${escapeHtml(o.value)}" ${o.value === m.defaultPressSize ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
                        </select>
                    </div>
                    ${this._numField('แผ่นสูงสุด (กว้าง)', 'data-mach-field="maxSheetW"', m.maxSheetW, 0.5, 'นิ้ว')}
                    ${this._numField('แผ่นสูงสุด (ยาว)', 'data-mach-field="maxSheetL"', m.maxSheetL, 0.5, 'นิ้ว')}
                    ${this._numField('แผ่นอ้างอิงหมึก (กว้าง)', 'data-mach-field="inkRefW"', m.inkRefW, 0.5, 'นิ้ว')}
                    ${this._numField('แผ่นอ้างอิงหมึก (ยาว)', 'data-mach-field="inkRefL"', m.inkRefL, 0.5, 'นิ้ว')}
                    ${this._numField('ขอบเพลทพิมพ์ไม่ได้/ด้าน', 'data-mach-field="plateMarginMm"', m.plateMarginMm || 0, 1, 'มม.')}
                    ${four
                        ? this._numField('เผื่อตั้งเครื่อง 4 สี (ต่อชุด)', 'data-mach-field="defaultSetupWasteFlat"', m.defaultSetupWasteFlat, 10, 'แผ่น')
                        : this._numField('เผื่อตั้งเครื่อง (ต่อสี)', 'data-mach-field="defaultSetupWastePerColor"', m.defaultSetupWastePerColor, 10, 'แผ่น')}
                    ${this._numField('เผื่อวิ่งพิมพ์', 'data-mach-field="defaultRunningWastePct"', m.defaultRunningWastePct, 0.5, '%')}
                </div>

                <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-semibold text-slate-700 dark:text-slate-200">ขนาดเพลท & ราคา</span>
                        <button type="button" data-add-plate="${escapeHtml(key)}" class="px-2.5 py-1 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300">
                            <i class="fa-solid fa-plus mr-1"></i> เพิ่มขนาดเพลท
                        </button>
                    </div>
                    <div class="space-y-2">${plateRows}</div>
                </div>
            </section>`;
        }).join('');

        const paperRowsHtml = config.paperCatalog.map((p, idx) => `
            <div class="grid grid-cols-2 lg:grid-cols-12 gap-2.5 items-end p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70" data-paper-idx="${idx}">
                <div class="col-span-2 lg:col-span-4 min-w-0">
                    <label class="block text-[10px] text-slate-400 mb-0.5">ชื่อกระดาษ</label>
                    <input type="text" data-paper-field="name" value="${escapeHtml(p.name)}" class="${INPUT_CLS}">
                </div>
                <div class="col-span-1 lg:col-span-2 min-w-0">
                    <label class="block text-[10px] text-slate-400 mb-0.5">แกรม (GSM)</label>
                    <input type="number" min="30" step="5" data-paper-field="gsm" value="${p.gsm}" class="${INPUT_CLS}">
                </div>
                <div class="col-span-1 lg:col-span-2 min-w-0">
                    <label class="block text-[10px] text-slate-400 mb-0.5">หนา/แผ่น (มม.)</label>
                    <input type="number" min="0.01" step="0.005" data-paper-field="thicknessMm" value="${p.thicknessMm}" class="${INPUT_CLS}">
                </div>
                <div class="col-span-1 lg:col-span-2 min-w-0">
                    <label class="block text-[10px] text-slate-400 mb-0.5">ไซส์โรงงาน</label>
                    <select data-paper-field="factorySize" class="${INPUT_CLS}">
                        ${factoryOptions.map(fo => `<option value="${escapeHtml(fo.value)}" ${fo.value === p.factorySize ? 'selected' : ''}>${escapeHtml(fo.value)}"</option>`).join('')}
                    </select>
                </div>
                <div class="col-span-1 lg:col-span-2 flex items-end gap-1.5 min-w-0">
                    <div class="flex-1 min-w-0">
                        <label class="block text-[10px] text-slate-400 mb-0.5">ราคา/รีม (฿)</label>
                        <input type="number" min="0" step="10" data-paper-field="reamPrice" value="${p.reamPrice}" class="${INPUT_CLS}">
                    </div>
                    <button type="button" data-remove-paper="${idx}" ${config.paperCatalog.length <= 1 ? 'disabled' : ''}
                        class="p-2 shrink-0 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 disabled:opacity-30">
                        <i class="fa-solid fa-trash-can text-xs"></i>
                    </button>
                </div>
            </div>
        `).join('');

        const inkRowsHtml = config.inkLevels.map((lv, idx) => `
            <div class="flex flex-wrap sm:flex-nowrap items-center gap-2" data-ink-idx="${idx}">
                <span class="w-6 shrink-0 text-xs font-bold text-slate-400 text-center">${idx + 1}</span>
                <input type="text" data-ink-field="name" value="${escapeHtml(lv.name)}" class="${INPUT_CLS} flex-1 min-w-[180px]">
                <div class="relative w-44 shrink-0">
                    <input type="number" min="0" step="1" data-ink-field="rate" value="${lv.rate}" class="${INPUT_CLS} pr-20">
                    <span class="absolute right-3 top-2.5 text-[11px] text-slate-400 pointer-events-none">บาท/พันรอบ</span>
                </div>
                <button type="button" data-remove-ink="${idx}" ${config.inkLevels.length <= 1 ? 'disabled' : ''}
                    class="p-2 shrink-0 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 disabled:opacity-30">
                    <i class="fa-solid fa-trash-can text-xs"></i>
                </button>
            </div>
        `).join('');

        const bs = config.bookSettings;
        const bindingRowsHtml = Object.entries(bs.bindingTypes).map(([bKey, bt]) => `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center" data-bind-key="${escapeHtml(bKey)}">
                <div class="font-semibold text-sm">${escapeHtml(bt.name)} <span class="text-xs font-normal text-slate-500">(${bt.hasSpine ? 'มีสัน' : 'ไม่มีสัน'})</span></div>
                ${this._numField('เรทต่อเล่ม', 'data-bind-field="ratePerBook"', bt.ratePerBook, 0.25, 'บาท/เล่ม')}
                ${this._numField('ค่าเข้าเล่มขั้นต่ำ', 'data-bind-field="minCharge"', bt.minCharge, 50, 'บาท')}
            </div>
        `).join('');

        this.mountEl.innerHTML = `
            <!-- Header & Import/Export JSON Bar -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-file-code text-blue-600 dark:text-blue-400 mr-1.5"></i> จัดการไฟล์ตั้งค่าระบบ (Setup Configuration JSON)
                        </h2>
                        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            แหล่งข้อมูลหลัก: <code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">config/default-config.json</code> (${loadedFromJsonFile ? 'โหลดสำเร็จ ✓' : 'โหมด Offline Fallback'}) • แก้ไขแล้วบันทึกลงเบราว์เซอร์อัตโนมัติ หรือกด Export เพื่อนำไปวางทับไฟล์ใน GitHub
                        </p>
                        <p id="st_saveStatus" class="text-xs mt-1 text-emerald-600 dark:text-emerald-400"></p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" id="st_exportJsonBtn" class="px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition">
                            <i class="fa-solid fa-download mr-1"></i> Export default-config.json
                        </button>
                        <button type="button" id="st_importJsonBtn" class="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                            <i class="fa-solid fa-upload mr-1"></i> Import JSON
                        </button>
                        <button type="button" id="st_resetDefaultBtn" class="px-3.5 py-2 text-xs font-medium rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">
                            <i class="fa-solid fa-rotate-left mr-1"></i> คืนค่าจาก default-config.json
                        </button>
                        <input type="file" id="st_importFileInput" accept="application/json,.json" class="hidden">
                    </div>
                </div>

                <details class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <summary class="cursor-pointer text-xs font-semibold text-blue-600 dark:text-blue-400 select-none">
                        <i class="fa-solid fa-code mr-1"></i> ดูโค้ด JSON ปัจจุบัน (สำหรับนำไปอัปเดตไฟล์ config/default-config.json บน GitHub)
                    </summary>
                    <textarea id="st_jsonPreviewArea" rows="10" readonly
                        class="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono p-3 focus:outline-none">${escapeHtml(jsonPreviewStr)}</textarea>
                </details>
            </section>

            <!-- General & VAT -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-3">ตั้งค่าทั่วไป ภาษีมูลค่าเพิ่ม (VAT) & ค่าเริ่มต้น</h3>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    ${this._numField('อัตราภาษีมูลค่าเพิ่ม (VAT)', 'id="st_vatRatePct"', config.general.vatRatePct, 0.5, '%')}
                    <div>
                        <label class="${LABEL_CLS}">วิธีคิดโหมด "ราคาภาษีในตัว (VAT ใน)"</label>
                        <select id="st_vatInclusiveMode" class="${INPUT_CLS}">
                            <option value="preserveProfit" ${config.general.vatInclusiveMode === 'preserveProfit' ? 'selected' : ''}>รักษากำไรเต็ม (ก่อน VAT × 1.07 ตาม Spec .txt)</option>
                            <option value="absorbVat" ${config.general.vatInclusiveMode === 'absorbVat' ? 'selected' : ''}>ถอด VAT ออกข้างใน (กำไรลดลง ตาม .html เดิม)</option>
                        </select>
                    </div>
                    <div>
                        <label class="${LABEL_CLS}">เครื่องพิมพ์เริ่มต้นเมื่อเปิดหน้าเว็บ</label>
                        <select id="st_defaultMachineSelection" class="${INPUT_CLS}">
                            <option value="AUTO" ${config.general.defaultMachineSelection === 'AUTO' ? 'selected' : ''}>✨ Auto-Optimize (เลือกเครื่องคุ้มสุดอัตโนมัติ)</option>
                            ${config.machineOrder.map(k => `<option value="${escapeHtml(k)}" ${config.general.defaultMachineSelection === k ? 'selected' : ''}>${escapeHtml(config.machines[k].name)}</option>`).join('')}
                        </select>
                    </div>
                </div>
            </section>

            <!-- Machines Grid -->
            <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
                ${machineCardsHtml}
            </div>

            <!-- Digital Machines Settings -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border-2 border-teal-200 dark:border-teal-800/70 p-5 sm:p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-bolt text-teal-600 dark:text-teal-400 mr-1.5"></i>ตั้งค่าเครื่องพิมพ์ DIGITAL & ค่ามิเตอร์ประจำปี (บาท/คลิก)
                        </h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400">แก้ไขค่าคลิกสี/ขาวดำ และขนาดแผ่นสูงสุด (13×19") มีผลกับโหมด Digital และ Hybrid Book ทันที</p>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    ${(config.digitalOrder || []).map(dKey => {
                        const dm = config.digitalMachines[dKey];
                        if (!dm) return '';
                        return `
                        <div class="min-w-0 p-4 rounded-xl bg-teal-50/40 dark:bg-slate-800/50 border border-teal-200/80 dark:border-slate-700 space-y-3" data-dm-key="${escapeHtml(dKey)}">
                            <div class="flex items-center justify-between gap-2">
                                <span class="font-bold text-sm text-teal-900 dark:text-teal-200">${escapeHtml(dKey)}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded-full ${dm.supportsColor ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}">${dm.supportsColor ? 'สี + ขาวดำ' : 'ขาวดำล้วน'}</span>
                            </div>
                            <div>
                                <label class="${LABEL_CLS}">ชื่อเครื่องพิมพ์</label>
                                <input type="text" data-dm-field="name" value="${escapeHtml(dm.name)}" class="${INPUT_CLS}">
                            </div>
                            <div class="grid grid-cols-2 gap-2">
                                ${dm.supportsColor ? this._numField('ค่าคลิกสี', 'data-dm-field="colorClickRate"', dm.colorClickRate, 0.05, '฿/คลิก') : '<div><label class="' + LABEL_CLS + '">ค่าคลิกสี</label><div class="py-2 text-xs text-slate-400">ไม่รองรับสี</div></div>'}
                                ${this._numField('ค่าคลิกขาวดำ', 'data-dm-field="bwClickRate"', dm.bwClickRate, 0.01, '฿/คลิก')}
                                ${this._numField('สูงสุด (กว้าง)', 'data-dm-field="maxSheetW"', dm.maxSheetW, 0.5, 'นิ้ว')}
                                ${this._numField('สูงสุด (ยาว)', 'data-dm-field="maxSheetL"', dm.maxSheetL, 0.5, 'นิ้ว')}
                                ${this._numField('เผื่อเสียวิ่ง', 'data-dm-field="defaultWastePct"', dm.defaultWastePct, 0.5, '%')}
                                ${this._numField('เผื่อเทสต์สี', 'data-dm-field="defaultSetupWasteSheets"', dm.defaultSetupWasteSheets, 1, 'แผ่น')}
                            </div>
                        </div>`;
                    }).join('')}
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    ${this._numField('ขอบพิมพ์ไม่ได้เริ่มต้น (ต่อด้าน)', 'data-ds-field="defaultMarginCm"', config.digitalSettings.defaultMarginCm, 0.1, 'ซม.')}
                    ${this._numField('เผื่อเสียเข้าเล่ม Digital', 'data-ds-field="defaultBindingWasteSheets"', config.digitalSettings.defaultBindingWasteSheets, 1, 'แผ่น')}
                    <div>
                        <label class="${LABEL_CLS}">การคิดกระดาษ Digital เริ่มต้น</label>
                        <select data-ds-field="defaultReamRoundMode" class="${INPUT_CLS}">
                            <option value="exact" ${config.digitalSettings.defaultReamRoundMode === 'exact' ? 'selected' : ''}>คิดตามแผ่นจริง (หาร 500)</option>
                            <option value="half" ${config.digitalSettings.defaultReamRoundMode === 'half' ? 'selected' : ''}>ปัดทีละ 0.5 รีม</option>
                            <option value="full" ${config.digitalSettings.defaultReamRoundMode === 'full' ? 'selected' : ''}>ปัดเต็มรีม</option>
                        </select>
                    </div>
                </div>
            </section>

            <!-- Paper Catalog -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                <div class="flex items-center justify-between mb-1">
                    <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">แคตตาล็อกกระดาษ ราคาต่อรีม & ความหนาสันหนังสือ</h3>
                    <button type="button" id="st_addPaperBtn" class="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition">
                        <i class="fa-solid fa-plus mr-1"></i> เพิ่มกระดาษ
                    </button>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">ค่า "หนา/แผ่น (มม.)" ใช้สำหรับคำนวณความหนาสันหนังสืออัตโนมัติในโหมดงานเล่ม (ไสกาว / เย็บกี่)</p>
                <div class="space-y-2">${paperRowsHtml}</div>
            </section>

            <!-- Ink Rates -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                <div class="flex items-center justify-between mb-1">
                    <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">ความหนาแน่นสี & เรทค่าหมึก</h3>
                    <button type="button" id="st_addInkBtn" class="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition">
                        <i class="fa-solid fa-plus mr-1"></i> เพิ่มระดับหมึก
                    </button>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">เรทบาท ต่อ 1,000 รอบ ต่อ 1 สี</p>
                <div class="space-y-2">${inkRowsHtml}</div>
            </section>

            <!-- Book & Binding Settings -->
            <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
                <div>
                    <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">ตั้งค่ามาตรฐานงานเล่ม (พับยก เข้าเล่ม & กระดาษเผื่อเสีย)</h3>
                    <p class="text-xs text-slate-500 dark:text-slate-400">ใช้เป็นเรทคำนวณอัตโนมัติในแท็บงานพิมพ์แบบเล่ม (Book)</p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    ${this._numField('เผื่อเคลือบปก', 'data-book-field="coverCoatingWasteSheets"', bs.coverCoatingWasteSheets, 10, 'แผ่น')}
                    ${this._numField('เผื่อตั้งเครื่อง/ยก', 'data-book-field="sectionSetupWastePerSig"', bs.sectionSetupWastePerSig, 10, 'แผ่น/ยก')}
                    ${this._numField('เผื่อพับ+เข้าเล่ม/ยก', 'data-book-field="bindingWastePerSig"', bs.bindingWastePerSig, 10, 'แผ่น/ยก')}
                    ${this._numField('เรทค่าพับเนื้อใน', 'data-book-field="foldingRatePerSigPer1000"', bs.foldingRatePerSigPer1000, 10, '฿/พันยก')}
                    ${this._numField('ค่าพับขั้นต่ำ', 'data-book-field="foldingMinCharge"', bs.foldingMinCharge, 50, 'บาท')}
                </div>

                <div class="space-y-2 pt-2">
                    ${bindingRowsHtml}
                </div>
            </section>
        `;

        this._bindEvents();
    }

    _numField(label, attr, value, step, unit) {
        return `
            <div class="min-w-0">
                <label class="${LABEL_CLS}" title="${escapeHtml(label)}">${label}</label>
                <div class="relative">
                    <input type="number" min="0" step="${step}" value="${escapeHtml(value)}" ${attr} class="${INPUT_CLS} pr-20">
                    <span class="absolute right-2.5 top-2.5 text-[11px] text-slate-400 pointer-events-none">${unit}</span>
                </div>
            </div>
        `;
    }

    _bindEvents() {
        const q = sel => this.mountEl.querySelector(sel);

        q('#st_exportJsonBtn')?.addEventListener('click', () => this.handlers.onExportJson?.());
        q('#st_importJsonBtn')?.addEventListener('click', () => q('#st_importFileInput')?.click());
        q('#st_importFileInput')?.addEventListener('change', e => {
            const file = e.target.files?.[0];
            if (file) this.handlers.onImportJsonFile?.(file);
            e.target.value = '';
        });
        q('#st_resetDefaultBtn')?.addEventListener('click', () => this.handlers.onResetDefault?.());

        q('#st_vatRatePct')?.addEventListener('input', e => this.handlers.onGeneralChange?.('vatRatePct', Number(e.target.value)));
        q('#st_vatInclusiveMode')?.addEventListener('change', e => this.handlers.onGeneralChange?.('vatInclusiveMode', e.target.value));
        q('#st_defaultMachineSelection')?.addEventListener('change', e => this.handlers.onGeneralChange?.('defaultMachineSelection', e.target.value));

        // Machine fields
        this.mountEl.querySelectorAll('[data-mach-field]').forEach(el => {
            const key = el.closest('[data-mach-key]').dataset.machKey;
            const field = el.dataset.machField;
            const isStr = field === 'name' || field === 'defaultPressSize';
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                this.handlers.onMachineFieldChange?.(key, field, isStr ? el.value : Number(el.value));
            });
        });

        // Plates
        this.mountEl.querySelectorAll('[data-plate-field]').forEach(el => {
            const row = el.closest('[data-plate-key]');
            const key = row.dataset.plateKey;
            const idx = Number(row.dataset.plateIdx);
            const field = el.dataset.plateField;
            el.addEventListener('input', () => {
                this.handlers.onPlateFieldChange?.(key, idx, field, field === 'name' ? el.value : Number(el.value));
            });
        });
        this.mountEl.querySelectorAll('[data-add-plate]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onAddPlate?.(btn.dataset.addPlate));
        });
        this.mountEl.querySelectorAll('[data-remove-plate]').forEach(btn => {
            btn.addEventListener('click', () => {
                const [key, idx] = btn.dataset.removePlate.split(':');
                this.handlers.onRemovePlate?.(key, Number(idx));
            });
        });

        // Papers
        this.mountEl.querySelectorAll('[data-paper-field]').forEach(el => {
            const idx = Number(el.closest('[data-paper-idx]').dataset.paperIdx);
            const field = el.dataset.paperField;
            const isStr = field === 'name' || field === 'factorySize';
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                this.handlers.onPaperFieldChange?.(idx, field, isStr ? el.value : Number(el.value));
            });
        });
        q('#st_addPaperBtn')?.addEventListener('click', () => this.handlers.onAddPaper?.());
        this.mountEl.querySelectorAll('[data-remove-paper]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemovePaper?.(Number(btn.dataset.removePaper)));
        });

        // Inks
        this.mountEl.querySelectorAll('[data-ink-field]').forEach(el => {
            const idx = Number(el.closest('[data-ink-idx]').dataset.inkIdx);
            const field = el.dataset.inkField;
            el.addEventListener('input', () => {
                this.handlers.onInkFieldChange?.(idx, field, field === 'name' ? el.value : Number(el.value));
            });
        });
        q('#st_addInkBtn')?.addEventListener('click', () => this.handlers.onAddInk?.());
        this.mountEl.querySelectorAll('[data-remove-ink]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemoveInk?.(Number(btn.dataset.removeInk)));
        });

        // Book settings
        this.mountEl.querySelectorAll('[data-book-field]').forEach(el => {
            el.addEventListener('input', () => {
                this.handlers.onBookSettingChange?.(el.dataset.bookField, Number(el.value));
            });
        });
        this.mountEl.querySelectorAll('[data-bind-field]').forEach(el => {
            const bKey = el.closest('[data-bind-key]').dataset.bindKey;
            el.addEventListener('input', () => {
                this.handlers.onBindingTypeChange?.(bKey, el.dataset.bindField, Number(el.value));
            });
        });

        // Digital machines & settings
        this.mountEl.querySelectorAll('[data-dm-field]').forEach(el => {
            const dKey = el.closest('[data-dm-key]').dataset.dmKey;
            const field = el.dataset.dmField;
            el.addEventListener('input', () => {
                this.handlers.onDigitalMachineChange?.(dKey, field, field === 'name' ? el.value : Number(el.value));
            });
        });
        this.mountEl.querySelectorAll('[data-ds-field]').forEach(el => {
            const field = el.dataset.dsField;
            const isSel = el.tagName === 'SELECT';
            el.addEventListener(isSel ? 'change' : 'input', () => {
                this.handlers.onDigitalSettingChange?.(field, isSel ? el.value : Number(el.value));
            });
        });
    }
}
