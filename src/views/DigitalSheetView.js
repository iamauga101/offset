/**
 * DigitalSheetView (MVC - View Layer)
 * Renders and updates the Digital Sheet Estimator tab (Fuji SC285 / V180 / V3060,
 * 5 print modes, max 13x19", adjustable 4-side margin, exact paper costing, Canvas preview).
 */

import { CanvasLayoutView } from './CanvasLayoutView.js';
import { DIGITAL_PRINT_MODES } from '../models/DigitalCostModel.js';
import { escapeHtml, formatBaht, formatMoney, formatInt } from '../utils/formatters.js';

export class DigitalSheetView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
        this.lastLayout = null;
    }

    bind(handlers) { this.handlers = handlers; }

    renderForm(state, config) {
        const jobPresets = config.paperSizes.jobSizePresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.jobSizePreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.jobSizePreset === 'custom' ? 'selected' : ''}>กำหนดขนาดเอง</option>`;

        const factoryPresets = config.paperSizes.factoryPresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.factoryPaperPreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.factoryPaperPreset === 'custom' ? 'selected' : ''}>กำหนดเอง</option>`;

        const digPressPresets = (config.digitalSettings?.pressPresets || [])
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.pressPaperPreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.pressPaperPreset === 'custom' ? 'selected' : ''}>กำหนดเอง (สูงสุด 13×19")</option>`;

        const modeOpts = Object.values(DIGITAL_PRINT_MODES)
            .map(m => `<option value="${m.id}" ${state.printMode === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`)
            .join('');

        this.mountEl.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-7 space-y-6">
                <!-- 1. Job Spec -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold text-sm flex items-center justify-center">1</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">ข้อมูลชิ้นงาน Digital & จำนวนผลิต</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300">Digital Sheet</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium mb-1.5">ชื่องาน / รายละเอียด</label>
                            <input type="text" id="ds_jobTitle" value="${escapeHtml(state.jobTitle)}"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">ขนาดมาตรฐาน</label>
                            <select id="ds_jobSizePreset" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">${jobPresets}</select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">จำนวนสั่งผลิต (ชิ้น/ใบ)</label>
                            <input type="number" id="ds_jobQty" value="${state.jobQty}" min="1" step="50"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">กว้างสำเร็จ (ซม.)</label>
                            <input type="number" id="ds_jobW" value="${state.jobW}" min="1" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">ยาวสำเร็จ (ซม.)</label>
                            <input type="number" id="ds_jobL" value="${state.jobL}" min="1" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium mb-1.5">เผื่อตัดตก 2 ด้าน (ซม.)</label>
                            <div class="flex items-center gap-3">
                                <input type="number" id="ds_bleed" value="${state.bleedAllowance}" min="0" max="2" step="0.1"
                                    class="w-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                                <span class="text-xs text-slate-500">ขนาดรวมตัดตก: <strong id="ds_calcJobSizeText" class="text-teal-600 dark:text-teal-400">-</strong></span>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 2. Digital Press & Print Mode -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold text-sm flex items-center justify-center">2</span>
                            <h2 class="text-base sm:text-lg font-bold">เครื่องพิมพ์ DIGITAL & รูปแบบการพิมพ์ (ไม่มีเพลท)</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300">Meter Click</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium mb-1.5">รูปแบบการพิมพ์ (5 แบบ)</label>
                            <select id="ds_printMode" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold">${modeOpts}</select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">เลือกเครื่องพิมพ์ Digital</label>
                            <select id="ds_machineSelection" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold"></select>
                        </div>
                        <div id="ds_machineCompareWrap" class="sm:col-span-2"></div>
                    </div>
                    <div id="ds_alertBox" class="hidden mt-4 space-y-2"></div>
                </section>

                <!-- 3. Paper & Margin -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-sm flex items-center justify-center">3</span>
                            <h2 class="text-base sm:text-lg font-bold">กระดาษ ขอบพิมพ์ไม่ได้ & เผื่อเสีย (2-3%)</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">Max 13×19"</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium mb-1.5">เลือกกระดาษมาตรฐาน</label>
                            <select id="ds_paperCatalogId" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"></select>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ชื่อกระดาษ</label>
                            <input type="text" id="ds_paperName" value="${escapeHtml(state.paperName)}" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ราคาต่อรีม 500 แผ่นใหญ่ (บาท)</label>
                            <input type="number" id="ds_paperReamPrice" value="${state.paperReamPrice}" min="0" step="10" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ขนาดกระดาษโรงงาน (นิ้ว)</label>
                            <select id="ds_factoryPaperPreset" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">${factoryPresets}</select>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div><label class="block text-xs text-slate-500 mb-1">กว้างโรงงาน</label><input type="number" id="ds_factoryW" value="${state.factoryW}" min="5" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></div>
                            <div><label class="block text-xs text-slate-500 mb-1">ยาวโรงงาน</label><input type="number" id="ds_factoryL" value="${state.factoryL}" min="5" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></div>
                        </div>

                        <div id="ds_pressPresetWrap">
                            <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ขนาดแผ่นเข้าเครื่อง Digital</label>
                            <select id="ds_pressPaperPreset" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">${digPressPresets}</select>
                        </div>
                        <div id="ds_pressDimsWrap" class="grid grid-cols-2 gap-2">
                            <div><label class="block text-xs text-slate-500 mb-1">กว้างเข้าเครื่อง"</label><input type="number" id="ds_pressW" value="${state.pressW}" min="5" step="0.1" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></div>
                            <div><label class="block text-xs text-slate-500 mb-1">ยาวเข้าเครื่อง"</label><input type="number" id="ds_pressL" value="${state.pressL}" min="5" step="0.1" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></div>
                        </div>

                        <div class="sm:col-span-2 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <label class="block text-xs font-medium text-teal-700 dark:text-teal-300 mb-1">ขอบพิมพ์ไม่ได้ (ซม./ด้าน)</label>
                                <input type="number" id="ds_marginCm" value="${state.marginCm}" min="0" max="2" step="0.1"
                                    class="w-full rounded-xl border border-teal-400 dark:border-teal-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                            </div>
                            <div>
                                <label class="block text-xs font-medium mb-1">เผื่อเทสต์สี (แผ่น)</label>
                                <input type="number" id="ds_setupWaste" value="5" min="0" step="1" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                            </div>
                            <div>
                                <label class="block text-xs font-medium mb-1">เผื่อเสียวิ่ง (%)</label>
                                <input type="number" id="ds_wastePct" value="2.5" min="0" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                            </div>
                            <div>
                                <label class="block text-xs font-medium mb-1">คิดกระดาษ</label>
                                <select id="ds_reamRoundMode" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                    <option value="exact" ${state.reamRoundMode === 'exact' ? 'selected' : ''}>ตามแผ่นจริง (÷500)</option>
                                    <option value="half" ${state.reamRoundMode === 'half' ? 'selected' : ''}>ปัดทีละ 0.5 รีม</option>
                                    <option value="full" ${state.reamRoundMode === 'full' ? 'selected' : ''}>ปัดเต็มรีม</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div class="mt-4 p-4 rounded-xl bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">ตัดได้/แผ่นใหญ่</div><div id="ds_statCut" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">วางงาน/แผ่น Digital</div><div id="ds_statUp" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">แผ่นพิมพ์สุทธิ</div><div id="ds_statSheets" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">กระดาษที่ใช้</div><div id="ds_statReams" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                    </div>
                </section>

                <!-- 4. Post-Press -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3">
                    <h2 class="text-base font-bold border-b border-slate-100 dark:border-slate-800 pb-3">4. งานหลังการพิมพ์ & ค่าออกแบบ</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div><label class="block text-xs font-medium mb-1">ค่า Artwork (เหมา)</label><input type="number" id="ds_costArtwork" value="${state.costArtwork}" min="0" step="50" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold"></div>
                        <div>
                            <label class="block text-xs font-medium mb-1">ค่าเคลือบผิว (เหมา/ต่อชิ้น)</label>
                            <div class="flex gap-1.5">
                                <select id="ds_coatingMode" class="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs"><option value="lump" ${state.coatingMode === 'lump' ? 'selected' : ''}>เหมา</option><option value="unit" ${state.coatingMode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option></select>
                                <input type="number" id="ds_costCoating" value="${state.costCoating}" min="0" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium mb-1">ค่าตัด/พับ (เหมา/ต่อชิ้น)</label>
                            <div class="flex gap-1.5">
                                <select id="ds_cuttingMode" class="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs"><option value="lump" ${state.cuttingMode === 'lump' ? 'selected' : ''}>เหมา</option><option value="unit" ${state.cuttingMode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option></select>
                                <input type="number" id="ds_costCutting" value="${state.costCutting}" min="0" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                            </div>
                        </div>
                    </div>
                    <div class="pt-2">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-semibold">งานหลังพิมพ์เพิ่มเติม (ไดคัท, พับ, ปั๊มมุมมน)</span>
                            <button type="button" id="ds_addCustomBtn" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"><i class="fa-solid fa-plus mr-1"></i>เพิ่มรายการ</button>
                        </div>
                        <div id="ds_customList" class="space-y-2"></div>
                    </div>
                </section>

                <!-- 5. Profit & Welfare -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border-2 border-teal-200 dark:border-teal-800/80 p-5 sm:p-6">
                    <h2 class="text-base font-bold mb-4">5. การตั้งราคาขาย กำไร & สวัสดิการลูกค้า</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label class="block text-xs font-semibold mb-1">เปอร์เซ็นต์กำไร (%)</label>
                            <div class="flex items-center gap-2">
                                <input type="number" id="ds_profitPct" value="${state.profitPct}" min="0" max="95" step="1" class="w-28 rounded-xl border-2 border-teal-500 bg-white dark:bg-slate-800 px-3 py-2 text-base font-extrabold text-teal-600">
                                <div class="flex gap-1">${[20, 30, 35, 40, 50].map(p => `<button type="button" data-ds-profit="${p}" class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">${p}%</button>`).join('')}</div>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold mb-1">สวัสดิการลูกค้า (% จากก่อน VAT)</label>
                            <input type="number" id="ds_welfarePct" value="${state.welfarePct}" min="0" max="70" step="1" class="w-28 rounded-xl border border-purple-400 bg-white dark:bg-slate-800 px-3 py-2 text-base font-bold text-purple-600">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div id="ds_cardMargin" class="cursor-pointer rounded-2xl p-4 border-2 transition">
                            <div class="flex justify-between mb-1"><span class="font-bold text-sm">คิดแบบ Margin</span><span id="ds_badgeMargin" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">เลือกใช้อยู่</span></div>
                            <div class="space-y-1 text-xs">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="ds_mProfit" class="font-bold text-emerald-600">-</span></div>
                                <div class="flex justify-between text-sm font-bold"><span>ราคาสุทธิ:</span><span id="ds_mNet" class="text-teal-600">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยชิ้นละ:</span><span id="ds_mUnit">-</span></div>
                            </div>
                        </div>
                        <div id="ds_cardMarkup" class="cursor-pointer rounded-2xl p-4 border-2 transition">
                            <div class="flex justify-between mb-1"><span class="font-bold text-sm">คิดแบบ Markup</span><span id="ds_badgeMarkup" class="hidden text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">เลือกใช้อยู่</span></div>
                            <div class="space-y-1 text-xs">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="ds_kProfit" class="font-bold text-emerald-600">-</span></div>
                                <div class="flex justify-between text-sm font-bold"><span>ราคาสุทธิ:</span><span id="ds_kNet" class="text-teal-600">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยชิ้นละ:</span><span id="ds_kUnit">-</span></div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- RIGHT COLUMN: Sticky Summary & Canvas -->
            <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div class="bg-gradient-to-br from-teal-600 to-emerald-700 dark:from-teal-700 dark:to-emerald-900 p-5 sm:p-6 text-white">
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span id="ds_profitBadge" class="text-xs font-medium px-2.5 py-1 rounded-full bg-white/20">Digital Sheet</span>
                            <select id="ds_vatMode" class="rounded-lg border border-white/30 bg-white/15 text-white text-xs px-2 py-1">
                                <option value="none" class="text-slate-900" ${state.vatMode === 'none' ? 'selected' : ''}>ราคา No VAT</option>
                                <option value="add" class="text-slate-900" ${state.vatMode === 'add' ? 'selected' : ''}>ราคา + VAT</option>
                                <option value="inclusive" class="text-slate-900" ${state.vatMode === 'inclusive' ? 'selected' : ''}>ราคาภาษีในตัว</option>
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                            <div class="pr-3 border-r border-white/20">
                                <div class="text-xs text-teal-100">รวมต้นทุนผลิต</div>
                                <div id="ds_totalCostTop" class="text-xl sm:text-2xl font-extrabold">฿0.00</div>
                                <div id="ds_costPerUnitTop" class="text-xs text-teal-100 mt-1">-</div>
                            </div>
                            <div class="text-right">
                                <div class="text-xs text-amber-200 font-semibold">ราคาเสนอขายสุทธิ</div>
                                <div id="ds_grandTotalTop" class="text-2xl sm:text-3xl font-extrabold">฿0.00</div>
                                <div id="ds_pricePerUnitTop" class="text-xs text-teal-100 mt-1">-</div>
                            </div>
                        </div>
                    </div>

                    <div class="p-5 sm:p-6 space-y-4">
                        <div class="space-y-3 text-sm">
                            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                                <div class="flex justify-between font-semibold"><span>1. ค่ากระดาษ (รวมเผื่อเสีย)</span><span id="ds_costPaper">฿0.00</span></div>
                                <p id="ds_descPaper" class="text-xs text-slate-500 mt-1">-</p>
                            </div>
                            <div class="p-3 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/60">
                                <div class="flex justify-between font-bold text-teal-900 dark:text-teal-200"><span id="ds_pressTitle">2. ค่าพิมพ์ DIGITAL (ไม่มีเพลท)</span><span id="ds_costPress">฿0.00</span></div>
                                <p id="ds_descPress" class="text-xs text-slate-600 dark:text-slate-300 mt-1">-</p>
                            </div>
                            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                                <div class="flex justify-between font-semibold"><span>3. งานหลังพิมพ์ & อาร์ตเวิร์ค</span><span id="ds_costPost">฿0.00</span></div>
                                <p id="ds_descPost" class="text-xs text-slate-500 mt-1">-</p>
                            </div>
                        </div>

                        <div class="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
                            <div class="flex justify-between"><span>รวมต้นทุน</span><span id="ds_sumCost" class="font-semibold">-</span></div>
                            <div class="flex justify-between text-emerald-700 dark:text-emerald-400"><span id="ds_sumProfitLabel">กำไรสุทธิ</span><span id="ds_sumProfit" class="font-semibold">-</span></div>
                            <div id="ds_sumWelfareRow" class="hidden flex justify-between text-purple-600 text-xs"><span id="ds_sumWelfareLabel">สวัสดิการ</span><span id="ds_sumWelfare">-</span></div>
                            <div class="flex justify-between font-semibold pt-1 border-t border-dashed border-slate-200 dark:border-slate-800"><span>ก่อน VAT</span><span id="ds_sumPreVat">-</span></div>
                            <div class="flex justify-between text-xs text-slate-500"><span id="ds_sumVatLabel">VAT</span><span id="ds_sumVat">-</span></div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <button type="button" id="ds_copyBtn" class="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-regular fa-copy"></i><span>คัดลอกสรุปส่งภายใน (LINE)</span>
                            </button>
                            <button type="button" id="ds_previewBtn" class="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-solid fa-eye"></i><span>ดูข้อความสรุป</span>
                            </button>
                        </div>
                        <div id="ds_copyToast" class="hidden p-3 rounded-xl bg-emerald-600 text-white text-xs font-medium text-center">คัดลอกสรุปประเมินราคา Digital เรียบร้อยแล้ว!</div>
                    </div>
                </div>

                <!-- Canvas -->
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="text-sm font-bold"><i class="fa-solid fa-border-all text-teal-500 mr-1.5"></i>จำลองวางชิ้นงานบนแผ่น Digital</h3>
                        <span id="ds_dirTag" class="text-xs px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">-</span>
                    </div>
                    <div class="w-full h-64 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center p-2">
                        <canvas id="ds_canvas" class="w-full h-full"></canvas>
                    </div>
                    <div class="mt-2 flex justify-between text-xs text-slate-500">
                        <span id="ds_canvasCaption">-</span>
                        <span id="ds_effTag">-</span>
                    </div>
                    <div id="ds_orientCompare" class="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]"></div>
                </div>
            </div>
        </div>`;

        this.refreshConfigDropdowns(state, config);
        this.renderCustomList(state.customPostPressItems);
        this._bindEvents();
    }

    refreshConfigDropdowns(state, config) {
        const mSel = this.mountEl.querySelector('#ds_machineSelection');
        if (mSel) {
            mSel.innerHTML = `<option value="AUTO" ${state.machineSelection === 'AUTO' ? 'selected' : ''}>✨ เลือกเครื่อง Digital คุ้มสุดอัตโนมัติ</option>` +
                (config.digitalOrder || []).map(k => {
                    const dm = config.digitalMachines[k];
                    const rates = dm.supportsColor ? `สี ฿${dm.colorClickRate} / ขาวดำ ฿${dm.bwClickRate}` : `ขาวดำ ฿${dm.bwClickRate}`;
                    return `<option value="${escapeHtml(k)}" ${state.machineSelection === k ? 'selected' : ''}>${dm.no}. ${escapeHtml(dm.name)} (${rates})</option>`;
                }).join('');
        }
        const pSel = this.mountEl.querySelector('#ds_paperCatalogId');
        if (pSel) {
            pSel.innerHTML = config.paperCatalog.map(p =>
                `<option value="${escapeHtml(p.id)}" ${state.paperCatalogId === p.id ? 'selected' : ''}>${escapeHtml(p.name)} — ${p.factorySize}" — ฿${formatBaht(p.reamPrice)}/รีม</option>`
            ).join('') + `<option value="custom" ${state.paperCatalogId === 'custom' ? 'selected' : ''}>✎ กำหนดกระดาษเอง</option>`;
        }
    }

    renderCustomList(items = []) {
        const box = this.mountEl.querySelector('#ds_customList');
        if (!box) return;
        if (!items.length) {
            box.innerHTML = `<div class="text-xs text-slate-400 italic py-2 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">ยังไม่มีรายการเพิ่มเติม</div>`;
            return;
        }
        box.innerHTML = items.map(item => `
            <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl bg-amber-50/40 dark:bg-slate-800/60 border border-amber-200/70 dark:border-slate-700" data-dpp-id="${escapeHtml(item.id)}">
                <input type="text" data-dpp-field="name" value="${escapeHtml(item.name)}" class="flex-1 min-w-[140px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                <select data-dpp-field="mode" class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs">
                    <option value="lump" ${item.mode === 'lump' ? 'selected' : ''}>เหมา</option>
                    <option value="unit" ${item.mode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option>
                </select>
                <input type="number" data-dpp-field="price" value="${item.price}" min="0" step="0.5" class="w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold">
                <button type="button" data-dpp-rm="${escapeHtml(item.id)}" class="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg"><i class="fa-solid fa-trash-can text-xs"></i></button>
            </div>
        `).join('');

        box.querySelectorAll('[data-dpp-field]').forEach(el => {
            const id = el.closest('[data-dpp-id]').dataset.dppId;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => this.handlers.onUpdateCustom?.(id, el.dataset.dppField, el.value));
        });
        box.querySelectorAll('[data-dpp-rm]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemoveCustom?.(btn.dataset.dppRm));
        });
    }

    _bindEvents() {
        const q = sel => this.mountEl.querySelector(sel);
        const bind = (sel, field, isNum = false) => {
            const el = q(sel);
            if (!el) return;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => this.handlers.onFieldChange?.(field, isNum ? Number(el.value) : el.value));
        };

        bind('#ds_jobTitle', 'jobTitle');
        bind('#ds_jobQty', 'jobQty', true);
        bind('#ds_bleed', 'bleedAllowance', true);
        q('#ds_jobSizePreset')?.addEventListener('change', e => this.handlers.onJobPresetChange?.(e.target.value));
        q('#ds_jobW')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobW', Number(e.target.value)));
        q('#ds_jobL')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobL', Number(e.target.value)));

        bind('#ds_printMode', 'printMode');
        q('#ds_machineSelection')?.addEventListener('change', e => this.handlers.onMachineChange?.(e.target.value));
        q('#ds_paperCatalogId')?.addEventListener('change', e => this.handlers.onPaperCatalogChange?.(e.target.value));
        q('#ds_paperName')?.addEventListener('input', e => { this.handlers.onFieldChange?.('paperCatalogId', 'custom'); this.handlers.onFieldChange?.('paperName', e.target.value); });
        q('#ds_paperReamPrice')?.addEventListener('input', e => { this.handlers.onFieldChange?.('paperCatalogId', 'custom'); this.handlers.onFieldChange?.('paperReamPrice', Number(e.target.value)); });
        q('#ds_factoryPaperPreset')?.addEventListener('change', e => this.handlers.onFactoryPresetChange?.(e.target.value));
        q('#ds_factoryW')?.addEventListener('input', e => this.handlers.onFactoryDimChange?.('factoryW', Number(e.target.value)));
        q('#ds_factoryL')?.addEventListener('input', e => this.handlers.onFactoryDimChange?.('factoryL', Number(e.target.value)));
        q('#ds_pressPaperPreset')?.addEventListener('change', e => this.handlers.onPressPresetChange?.(e.target.value));
        q('#ds_pressW')?.addEventListener('input', e => this.handlers.onPressDimChange?.('pressW', Number(e.target.value)));
        q('#ds_pressL')?.addEventListener('input', e => this.handlers.onPressDimChange?.('pressL', Number(e.target.value)));

        bind('#ds_marginCm', 'marginCm', true);
        q('#ds_setupWaste')?.addEventListener('input', e => this.handlers.onFieldChange?.('setupWasteManual', Number(e.target.value)));
        q('#ds_wastePct')?.addEventListener('input', e => this.handlers.onFieldChange?.('wastePctManual', Number(e.target.value)));
        bind('#ds_reamRoundMode', 'reamRoundMode');

        bind('#ds_costArtwork', 'costArtwork', true);
        bind('#ds_coatingMode', 'coatingMode');
        bind('#ds_costCoating', 'costCoating', true);
        bind('#ds_cuttingMode', 'cuttingMode');
        bind('#ds_costCutting', 'costCutting', true);
        q('#ds_addCustomBtn')?.addEventListener('click', () => this.handlers.onAddCustom?.());

        bind('#ds_profitPct', 'profitPct', true);
        bind('#ds_welfarePct', 'welfarePct', true);
        bind('#ds_vatMode', 'vatMode');
        this.mountEl.querySelectorAll('[data-ds-profit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const p = Number(btn.dataset.dsProfit);
                if (q('#ds_profitPct')) q('#ds_profitPct').value = p;
                this.handlers.onFieldChange?.('profitPct', p);
            });
        });
        q('#ds_cardMargin')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'margin'));
        q('#ds_cardMarkup')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'markup'));
        q('#ds_copyBtn')?.addEventListener('click', () => this.handlers.onCopyQuote?.(q('#ds_copyToast')));
        q('#ds_previewBtn')?.addEventListener('click', () => this.handlers.onPreviewQuote?.());
    }

    updateDisplay(result, state) {
        const q = sel => this.mountEl.querySelector(sel);
        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };

        setTxt('#ds_calcJobSizeText', `${result.effJobW_cm} x ${result.effJobL_cm} ซม.`);

        // Disable manual press size when AUTO
        const isAuto = result.isAutoMachine;
        ['#ds_pressPaperPreset', '#ds_pressW', '#ds_pressL'].forEach(sel => { const el = q(sel); if (el) el.disabled = isAuto; });
        q('#ds_pressPresetWrap')?.classList.toggle('opacity-60', isAuto);
        q('#ds_pressDimsWrap')?.classList.toggle('opacity-60', isAuto);

        // Machine rankings
        const compWrap = q('#ds_machineCompareWrap');
        if (compWrap && result.optimization?.rankings) {
            compWrap.innerHTML = `
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div class="text-[11px] font-semibold text-slate-600 dark:text-slate-300"><i class="fa-solid fa-bolt text-teal-500 mr-1"></i>เปรียบเทียบต้นทุนเครื่องพิมพ์ Digital (กระดาษ + ค่าคลิก)</div>
                    ${result.optimization.rankings.map((r, idx) => {
                        if (!r.valid) return `<div class="flex justify-between px-3 py-1.5 rounded-lg bg-slate-100/70 dark:bg-slate-800/40 text-[11px] text-slate-400"><span>${escapeHtml(r.machineName)}</span><span>✕ ${escapeHtml(r.reason)}</span></div>`;
                        const isBest = idx === 0;
                        const isChosen = result.pressEval?.machineKey === r.machineKey;
                        return `<div data-ds-pick="${escapeHtml(r.machineKey)}" class="cursor-pointer flex flex-wrap justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${isChosen ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/50 font-semibold' : 'border-slate-200 dark:border-slate-800'}">
                            <span>${isBest ? '<span class="px-1.5 py-0.5 rounded bg-teal-600 text-white text-[10px] mr-1">คุ้มสุด</span>' : ''}${escapeHtml(r.machineName)} (${r.pressW_in}×${r.pressL_in}" • ${r.jobsPerPress} ชิ้น/แผ่น)</span>
                            <span>${r.clickFormulaText} → <strong>${formatMoney(r.componentTotalCost)}</strong></span>
                        </div>`;
                    }).join('')}
                </div>`;
            compWrap.querySelectorAll('[data-ds-pick]').forEach(el => {
                el.addEventListener('click', () => {
                    if (q('#ds_machineSelection')) q('#ds_machineSelection').value = el.dataset.dsPick;
                    this.handlers.onMachineChange?.(el.dataset.dsPick);
                });
            });
        }

        // Alerts
        const alertBox = q('#ds_alertBox');
        if (alertBox) {
            if (!result.alerts?.length) { alertBox.classList.add('hidden'); alertBox.innerHTML = ''; }
            else {
                alertBox.classList.remove('hidden');
                alertBox.innerHTML = result.alerts.map(a => `<div class="p-3 rounded-xl ${a.level === 'error' ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-800 dark:text-rose-200' : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-900 dark:text-amber-200'} border text-xs">${a.text}</div>`).join('');
            }
        }

        const isMargin = state.profitMethod !== 'markup';
        const onCls = 'cursor-pointer rounded-2xl p-4 border-2 transition border-teal-600 bg-teal-50/50 dark:bg-teal-950/40';
        const offCls = 'cursor-pointer rounded-2xl p-4 border-2 transition border-slate-200 dark:border-slate-700';
        if (q('#ds_cardMargin')) q('#ds_cardMargin').className = isMargin ? onCls : offCls;
        if (q('#ds_cardMarkup')) q('#ds_cardMarkup').className = !isMargin ? onCls : offCls;
        q('#ds_badgeMargin')?.classList.toggle('hidden', !isMargin);
        q('#ds_badgeMarkup')?.classList.toggle('hidden', isMargin);

        const pe = result.pressEval;
        if (pe?.jobCut) {
            this.lastLayout = pe.jobCut;
            CanvasLayoutView.draw(q('#ds_canvas'), pe.jobCut);
            setTxt('#ds_dirTag', `${pe.jobCut.rotated ? 'สลับ 90°' : 'ปกติ 0°'} (${pe.jobCut.count} ชิ้น/แผ่น)`);
            setTxt('#ds_canvasCaption', `แผ่น Digital ${pe.pressW_in}×${pe.pressL_in}" (${pe.machineName})`);
            setTxt('#ds_effTag', `พื้นที่ใช้งาน ${pe.jobCut.efficiencyPct.toFixed(1)}%`);
            if (q('#ds_orientCompare')) q('#ds_orientCompare').innerHTML = CanvasLayoutView.buildOrientationCompareHtml(pe.jobCut, 'ชิ้น');
        }

        if (!result.valid) {
            ['#ds_statCut', '#ds_statUp', '#ds_statSheets', '#ds_statReams', '#ds_totalCostTop', '#ds_grandTotalTop'].forEach(sel => setTxt(sel, '—'));
            return;
        }

        if (isAuto) {
            if (q('#ds_pressW')) q('#ds_pressW').value = pe.pressW_in;
            if (q('#ds_pressL')) q('#ds_pressL').value = pe.pressL_in;
        }
        if (state.setupWasteManual === null && q('#ds_setupWaste')) q('#ds_setupWaste').value = pe.setupWasteSheets;
        if (state.wastePctManual === null && q('#ds_wastePct')) q('#ds_wastePct').value = pe.wastePct;

        setTxt('#ds_statCut', `${pe.pressPerFactory} แผ่น`);
        setTxt('#ds_statUp', `${pe.jobsPerPress} ชิ้น`);
        setTxt('#ds_statSheets', `${formatInt(pe.totalPressSheets)} แผ่น`);
        setTxt('#ds_statReams', `${pe.billableReams.toFixed(3)} รีม`);

        const pr = result.pricing;
        const act = pr.active;
        setTxt('#ds_mProfit', '+' + formatMoney(pr.margin.profitAmount));
        setTxt('#ds_mNet', formatMoney(pr.margin.netTotal));
        setTxt('#ds_mUnit', `${formatMoney(pr.margin.unitNet)} / ชิ้น`);
        setTxt('#ds_kProfit', '+' + formatMoney(pr.markup.profitAmount));
        setTxt('#ds_kNet', formatMoney(pr.markup.netTotal));
        setTxt('#ds_kUnit', `${formatMoney(pr.markup.unitNet)} / ชิ้น`);

        setTxt('#ds_profitBadge', `${act.label}`);
        setTxt('#ds_totalCostTop', formatMoney(pr.totalCost));
        setTxt('#ds_costPerUnitTop', `เฉลี่ยชิ้นละ ${formatMoney(pr.costPerUnit)}`);
        setTxt('#ds_grandTotalTop', formatMoney(act.netTotal));
        setTxt('#ds_pricePerUnitTop', `เฉลี่ยชิ้นละ ${formatMoney(act.unitNet)}`);

        setTxt('#ds_costPaper', formatMoney(pe.totalPaperCost));
        setTxt('#ds_descPaper', `พิมพ์จริง ${formatInt(pe.netPressSheets)} + เผื่อเสีย ${formatInt(pe.totalWasteSheets)} = ${formatInt(pe.totalPressSheets)} แผ่น (${pe.billableReams.toFixed(3)} รีม @ ฿${formatInt(state.paperReamPrice)})`);
        setTxt('#ds_pressTitle', `2. ค่าพิมพ์ DIGITAL (${pe.machineKey})`);
        setTxt('#ds_costPress', formatMoney(pe.totalPressCost));
        setTxt('#ds_descPress', `${pe.printModeLabel} • ${formatInt(pe.totalPressSheets)} แผ่น × ${pe.clickFormulaText} (ไม่มีเพลท)`);

        const pp = result.postPress;
        setTxt('#ds_costPost', formatMoney(pp.totalPostPressCost));
        setTxt('#ds_descPost', `Artwork ${formatMoney(pp.costArtwork)} + เคลือบ ${formatMoney(pp.totalCoatingCost)} + ตัด/พับ ${formatMoney(pp.totalCuttingCost)}` + (pp.totalCustomCost > 0 ? ` + อื่นๆ ${formatMoney(pp.totalCustomCost)}` : ''));

        setTxt('#ds_sumCost', formatMoney(pr.totalCost));
        setTxt('#ds_sumProfitLabel', `กำไรสุทธิ (${act.method === 'margin' ? 'Margin' : 'Markup'} ${pr.profitPct}%)`);
        setTxt('#ds_sumProfit', '+' + formatMoney(act.profitAmount));
        q('#ds_sumWelfareRow')?.classList.toggle('hidden', pr.welfarePct <= 0);
        setTxt('#ds_sumWelfareLabel', `สวัสดิการลูกค้า (${pr.welfarePct}%)`);
        setTxt('#ds_sumWelfare', '+' + formatMoney(act.welfareAmount));
        setTxt('#ds_sumPreVat', formatMoney(act.preVat));
        setTxt('#ds_sumVatLabel', `VAT ${pr.vatRatePct}%`);
        setTxt('#ds_sumVat', formatMoney(act.vatAmount));
    }

    redrawCanvas() {
        const canvas = this.mountEl.querySelector('#ds_canvas');
        if (canvas && this.lastLayout) CanvasLayoutView.draw(canvas, this.lastLayout);
    }
}
