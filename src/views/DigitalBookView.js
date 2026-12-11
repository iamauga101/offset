/**
 * DigitalBookView (MVC - View Layer)
 * Renders and updates the Digital Book (On-Demand) Estimator tab:
 * Cover + Dynamic multi-section Inner Pages[] (e.g., V3060 B&W + SC285 Color)
 * with component-grouped breakdown matching LINE summary 1-to-1 and Canvas preview.
 */

import { CanvasLayoutView } from './CanvasLayoutView.js';
import { DIGITAL_PRINT_MODES } from '../models/DigitalCostModel.js';
import { escapeHtml, formatBaht, formatMoney, formatInt } from '../utils/formatters.js';

export class DigitalBookView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
        this.lastCanvasPayload = null;
    }

    bind(handlers) { this.handlers = handlers; }

    _buildMachineOpts(selectedVal, config) {
        return `<option value="AUTO" ${selectedVal === 'AUTO' ? 'selected' : ''}>✨ เลือกเครื่อง Digital คุ้มสุดอัตโนมัติ</option>` +
            (config.digitalOrder || []).map(k => {
                const dm = config.digitalMachines[k];
                return `<option value="${escapeHtml(k)}" ${selectedVal === k ? 'selected' : ''}>⚡ ${escapeHtml(dm.name)}</option>`;
            }).join('');
    }

    _buildModeOpts(selectedId) {
        return Object.values(DIGITAL_PRINT_MODES)
            .map(m => `<option value="${m.id}" ${selectedId === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`)
            .join('');
    }

    _buildPaperOpts(selectedId, config, withThick = false) {
        return config.paperCatalog.map(p =>
            `<option value="${escapeHtml(p.id)}" ${selectedId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}${withThick ? ` • หนา ${p.thicknessMm} มม.` : ''} — ${p.factorySize}" — ฿${formatBaht(p.reamPrice)}/รีม</option>`
        ).join('') + `<option value="custom" ${selectedId === 'custom' ? 'selected' : ''}>✎ กำหนดกระดาษเอง</option>`;
    }

    renderForm(state, config) {
        const jobPresets = config.paperSizes.jobSizePresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.jobSizePreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.jobSizePreset === 'custom' ? 'selected' : ''}>กำหนดเอง</option>`;

        const bindingOpts = Object.entries(config.bookSettings.bindingTypes)
            .map(([k, bt]) => `<option value="${escapeHtml(k)}" ${state.bindingType === k ? 'selected' : ''}>${escapeHtml(bt.name)}</option>`)
            .join('');

        this.mountEl.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-7 space-y-6">
                <!-- 1. Book Spec -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold text-sm flex items-center justify-center">1</span>
                            <h2 class="text-base sm:text-lg font-bold">ข้อมูลรูปเล่ม Digital On-Demand & สันปก</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300">Digital Book</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium mb-1.5">ชื่อหนังสือ / คู่มือ / แคตตาล็อก</label>
                            <input type="text" id="db_jobTitle" value="${escapeHtml(state.jobTitle)}" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">ขนาดเล่มสำเร็จ</label>
                            <select id="db_jobSizePreset" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">${jobPresets}</select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">จำนวนสั่งผลิต (เล่ม)</label>
                            <input type="number" id="db_jobQty" value="${state.jobQty}" min="1" step="10" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold">
                        </div>
                        <div><label class="block text-sm font-medium mb-1.5">กว้างเล่ม (ซม.)</label><input type="number" id="db_jobW" value="${state.jobW}" min="3" step="0.1" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"></div>
                        <div><label class="block text-sm font-medium mb-1.5">ยาวเล่ม (ซม.)</label><input type="number" id="db_jobL" value="${state.jobL}" min="3" step="0.1" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"></div>
                        <div>
                            <label class="block text-sm font-medium mb-1.5">รูปแบบการเข้าเล่ม</label>
                            <select id="db_bindingType" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold">${bindingOpts}</select>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div><label class="block text-xs text-slate-500 mb-1.5">สันปก (มม.)</label><input type="number" id="db_spineManualMm" value="${state.spineManualMm ?? ''}" min="0" step="0.5" placeholder="ออโต้" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"></div>
                            <div><label class="block text-xs text-teal-700 dark:text-teal-300 mb-1.5">ขอบขาว (ซม./ด้าน)</label><input type="number" id="db_marginCm" value="${state.marginCm}" min="0" max="2" step="0.1" class="w-full rounded-xl border border-teal-400 dark:border-teal-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"></div>
                        </div>
                    </div>

                    <div class="mt-4 p-4 rounded-xl bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 grid grid-cols-3 gap-3 text-center">
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">หน้ารวมเนื้อใน</div><div id="db_statPages" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">ความหนาสันรวม</div><div id="db_statSpine" class="text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                        <div><div class="text-xs text-slate-600 dark:text-slate-300">ขนาดปกกางออก</div><div id="db_statCover" class="text-sm sm:text-base font-bold text-teal-700 dark:text-teal-300">-</div></div>
                    </div>
                    <div id="db_alertBox" class="hidden mt-4 space-y-2"></div>
                </section>

                <!-- 2. Cover -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <h2 class="text-base font-bold">2. ส่วนปก (Digital Max 13×19")</h2>
                        <label class="inline-flex items-center space-x-2 text-xs font-semibold cursor-pointer">
                            <input type="checkbox" id="db_coverEnabled" ${state.cover.enabled ? 'checked' : ''}><span>แยกพิมพ์ปก</span>
                        </label>
                    </div>
                    <div id="db_coverBody" class="space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div><label class="block text-xs font-medium mb-1">รูปแบบพิมพ์ปก</label><select id="db_covMode" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">${this._buildModeOpts(state.cover.printMode)}</select></div>
                            <div><label class="block text-xs font-medium mb-1">เครื่องพิมพ์ปก</label><select id="db_covMachine" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold"></select></div>
                            <div class="sm:col-span-2"><label class="block text-xs font-medium mb-1">กระดาษปก</label><select id="db_covPaper" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></select></div>
                            <div><label class="block text-xs text-slate-500 mb-1">ชื่อกระดาษปก</label><input type="text" id="db_covPaperName" value="${escapeHtml(state.cover.paperName)}" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></div>
                            <div><label class="block text-xs text-slate-500 mb-1">ราคา/รีม (บาท)</label><input type="number" id="db_covReamPrice" value="${state.cover.paperReamPrice}" min="0" step="10" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold"></div>
                        </div>
                        <div id="db_covSummary" class="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 text-xs"></div>
                    </div>
                </section>

                <!-- 3. Inner Sections -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div>
                            <h2 class="text-base font-bold">3. ส่วนเนื้อใน (รองรับผสมขาวดำ + สีในเล่มเดียว)</h2>
                            <p class="text-xs text-slate-500">เช่น เนื้อในขาวดำใช้ Fuji V3060 (0.32฿/คลิก) + แทรกสีใช้ Fuji SC285 (2.9฿/คลิก)</p>
                        </div>
                        <button type="button" id="db_addSecBtn" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"><i class="fa-solid fa-plus mr-1"></i>เพิ่มส่วนเนื้อใน</button>
                    </div>
                    <div id="db_sectionsContainer" class="space-y-4"></div>
                </section>

                <!-- 4. Post-Press & Binding -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3">
                    <h2 class="text-base font-bold border-b border-slate-100 dark:border-slate-800 pb-3">4. งานหลังพิมพ์ & การเข้าเล่ม</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-xs font-medium mb-1">ค่าเคลือบปก (ต่อเล่ม/เหมา)</label>
                            <div class="flex gap-1.5">
                                <select id="db_covCoatMode" class="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs"><option value="unit" ${state.coverCoatingMode === 'unit' ? 'selected' : ''}>ต่อเล่ม</option><option value="lump" ${state.coverCoatingMode === 'lump' ? 'selected' : ''}>เหมา</option></select>
                                <input type="number" id="db_costCovCoat" value="${state.costCoverCoating}" min="0" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium mb-1">ค่าเข้าเล่ม</label>
                            <div class="flex gap-1.5">
                                <select id="db_bindMode" class="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs"><option value="auto" ${state.bindingCalcMode === 'auto' ? 'selected' : ''}>ออโต้</option><option value="lump" ${state.bindingCalcMode === 'lump' ? 'selected' : ''}>เหมา</option><option value="unit" ${state.bindingCalcMode === 'unit' ? 'selected' : ''}>ต่อเล่ม</option></select>
                                <input type="number" id="db_costBindManual" value="${state.costBindingManual}" min="0" step="0.5" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold ${state.bindingCalcMode === 'auto' ? 'hidden' : ''}">
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium mb-1">ค่าออกแบบ/จัดหน้า (เหมา)</label>
                            <input type="number" id="db_costArtwork" value="${state.costArtwork}" min="0" step="100" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                        </div>
                    </div>
                    <div class="pt-2">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-semibold">งานพิเศษเพิ่มเติม (Spot UV, ซีลฟิล์ม)</span>
                            <button type="button" id="db_addCustomBtn" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"><i class="fa-solid fa-plus mr-1"></i>เพิ่มรายการ</button>
                        </div>
                        <div id="db_customList" class="space-y-2"></div>
                    </div>
                </section>

                <!-- 5. Profit & Welfare -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border-2 border-teal-200 dark:border-teal-800/80 p-5 sm:p-6">
                    <h2 class="text-base font-bold mb-4">5. การตั้งราคาขาย กำไร & สวัสดิการลูกค้า</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label class="block text-xs font-semibold mb-1">เปอร์เซ็นต์กำไร (%)</label>
                            <div class="flex items-center gap-2">
                                <input type="number" id="db_profitPct" value="${state.profitPct}" min="0" max="95" step="1" class="w-28 rounded-xl border-2 border-teal-500 bg-white dark:bg-slate-800 px-3 py-2 text-base font-extrabold text-teal-600">
                                <div class="flex gap-1">${[20, 30, 35, 40, 50].map(p => `<button type="button" data-db-profit="${p}" class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">${p}%</button>`).join('')}</div>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold mb-1">สวัสดิการลูกค้า (% จากก่อน VAT)</label>
                            <input type="number" id="db_welfarePct" value="${state.welfarePct}" min="0" max="70" step="1" class="w-28 rounded-xl border border-purple-400 bg-white dark:bg-slate-800 px-3 py-2 text-base font-bold text-purple-600">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div id="db_cardMargin" class="cursor-pointer rounded-2xl p-4 border-2 transition">
                            <div class="flex justify-between mb-1"><span class="font-bold text-sm">คิดแบบ Margin</span><span id="db_badgeMargin" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">เลือกใช้อยู่</span></div>
                            <div class="space-y-1 text-xs">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="db_mProfit" class="font-bold text-emerald-600">-</span></div>
                                <div class="flex justify-between text-sm font-bold"><span>ราคาสุทธิ:</span><span id="db_mNet" class="text-teal-600">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยเล่มละ:</span><span id="db_mUnit">-</span></div>
                            </div>
                        </div>
                        <div id="db_cardMarkup" class="cursor-pointer rounded-2xl p-4 border-2 transition">
                            <div class="flex justify-between mb-1"><span class="font-bold text-sm">คิดแบบ Markup</span><span id="db_badgeMarkup" class="hidden text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">เลือกใช้อยู่</span></div>
                            <div class="space-y-1 text-xs">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="db_kProfit" class="font-bold text-emerald-600">-</span></div>
                                <div class="flex justify-between text-sm font-bold"><span>ราคาสุทธิ:</span><span id="db_kNet" class="text-teal-600">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยเล่มละ:</span><span id="db_kUnit">-</span></div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- RIGHT COLUMN -->
            <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div class="bg-gradient-to-br from-teal-600 to-cyan-700 dark:from-teal-800 dark:to-cyan-950 p-5 sm:p-6 text-white">
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span id="db_profitBadge" class="text-xs font-medium px-2.5 py-1 rounded-full bg-white/20">Digital Book</span>
                            <select id="db_vatMode" class="rounded-lg border border-white/30 bg-white/15 text-white text-xs px-2 py-1">
                                <option value="none" class="text-slate-900" ${state.vatMode === 'none' ? 'selected' : ''}>ราคา No VAT</option>
                                <option value="add" class="text-slate-900" ${state.vatMode === 'add' ? 'selected' : ''}>ราคา + VAT</option>
                                <option value="inclusive" class="text-slate-900" ${state.vatMode === 'inclusive' ? 'selected' : ''}>ราคาภาษีในตัว</option>
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                            <div class="pr-3 border-r border-white/20">
                                <div class="text-xs text-teal-100">รวมต้นทุนผลิต</div>
                                <div id="db_totalCostTop" class="text-xl sm:text-2xl font-extrabold">฿0.00</div>
                                <div id="db_costPerBookTop" class="text-xs text-teal-100 mt-1">-</div>
                            </div>
                            <div class="text-right">
                                <div class="text-xs text-amber-200 font-semibold">ราคาเสนอขายสุทธิ</div>
                                <div id="db_grandTotalTop" class="text-2xl sm:text-3xl font-extrabold">฿0.00</div>
                                <div id="db_pricePerBookTop" class="text-xs text-teal-100 mt-1">-</div>
                            </div>
                        </div>
                    </div>

                    <div class="p-5 sm:p-6 space-y-4">
                        <h3 class="text-sm font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
                            <i class="fa-solid fa-layer-group text-teal-500 mr-2"></i>สรุปต้นทุนแยกตามชิ้นส่วน (DIGITAL)
                        </h3>
                        <div id="db_breakdownList" class="space-y-3 text-xs"></div>

                        <div class="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
                            <div class="flex justify-between"><span>รวมต้นทุน</span><span id="db_sumCost" class="font-semibold">-</span></div>
                            <div class="flex justify-between text-emerald-700 dark:text-emerald-400"><span id="db_sumProfitLabel">กำไรสุทธิ</span><span id="db_sumProfit" class="font-semibold">-</span></div>
                            <div id="db_sumWelfareRow" class="hidden flex justify-between text-purple-600 text-xs"><span id="db_sumWelfareLabel">สวัสดิการ</span><span id="db_sumWelfare">-</span></div>
                            <div class="flex justify-between font-semibold pt-1 border-t border-dashed border-slate-200 dark:border-slate-800"><span>ก่อน VAT</span><span id="db_sumPreVat">-</span></div>
                            <div class="flex justify-between text-xs text-slate-500"><span id="db_sumVatLabel">VAT</span><span id="db_sumVat">-</span></div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <button type="button" id="db_copyBtn" class="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-regular fa-copy"></i><span>คัดลอกสรุปส่งภายใน (LINE)</span>
                            </button>
                            <button type="button" id="db_previewBtn" class="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-solid fa-eye"></i><span>ดูข้อความสรุป</span>
                            </button>
                        </div>
                        <div id="db_copyToast" class="hidden p-3 rounded-xl bg-emerald-600 text-white text-xs font-medium text-center">คัดลอกสรุปประเมินราคา Digital Book เรียบร้อยแล้ว!</div>
                    </div>
                </div>

                <!-- Canvas -->
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold"><i class="fa-solid fa-border-all text-teal-500 mr-1.5"></i>จำลองวางแบบแผ่น Digital</h3>
                        <span id="db_dirTag" class="text-xs px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">-</span>
                    </div>
                    <div id="db_canvasTabs" class="flex flex-wrap gap-1.5 mb-3"></div>
                    <div class="w-full h-64 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center p-2">
                        <canvas id="db_canvas" class="w-full h-full"></canvas>
                    </div>
                    <div class="mt-2 flex justify-between text-xs text-slate-500">
                        <span id="db_canvasCaption">-</span>
                        <span id="db_effTag">-</span>
                    </div>
                </div>
            </div>
        </div>`;

        this.refreshConfigDropdowns(state, config);
        this.renderSectionsList(state, config);
        this.renderCustomList(state.customPostPressItems);
        this._bindEvents();
    }

    refreshConfigDropdowns(state, config) {
        const q = sel => this.mountEl.querySelector(sel);
        if (q('#db_covMachine')) q('#db_covMachine').innerHTML = this._buildMachineOpts(state.cover.machineSelection, config);
        if (q('#db_covPaper')) q('#db_covPaper').innerHTML = this._buildPaperOpts(state.cover.paperCatalogId, config, false);
    }

    renderSectionsList(state, config) {
        const box = this.mountEl.querySelector('#db_sectionsContainer');
        if (!box) return;
        box.innerHTML = state.sections.map((sec, idx) => `
            <div class="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3" data-dsec-id="${escapeHtml(sec.id)}">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                    <div class="flex items-center space-x-2 flex-1 min-w-[180px]">
                        <span class="px-2 py-0.5 rounded-lg bg-teal-600 text-white text-xs font-bold">Section ${idx + 1}</span>
                        <input type="text" data-dsec-field="name" value="${escapeHtml(sec.name)}" class="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1 text-sm font-semibold">
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" data-dsec-canvas="${escapeHtml(sec.id)}" class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 text-xs">ดูภาพวางแผ่น</button>
                        <button type="button" data-dsec-rm="${escapeHtml(sec.id)}" ${state.sections.length <= 1 ? 'disabled' : ''} class="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg disabled:opacity-30"><i class="fa-solid fa-trash-can text-xs"></i></button>
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><label class="block text-xs text-slate-500 mb-1">จำนวนหน้า</label><input type="number" data-dsec-field="pages" value="${sec.pages}" min="1" step="2" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-bold"></div>
                    <div><label class="block text-xs text-slate-500 mb-1">รูปแบบพิมพ์</label><select data-dsec-field="printMode" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold">${this._buildModeOpts(sec.printMode)}</select></div>
                    <div><label class="block text-xs text-slate-500 mb-1">เครื่องพิมพ์</label><select data-dsec-field="machineSelection" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold">${this._buildMachineOpts(sec.machineSelection, config)}</select></div>
                    <div class="sm:col-span-3"><label class="block text-xs text-slate-500 mb-1">กระดาษเนื้อใน</label><select data-dsec-paper class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs">${this._buildPaperOpts(sec.paperCatalogId, config, true)}</select></div>
                    <div><label class="block text-xs text-slate-500 mb-1">ชื่อกระดาษ</label><input type="text" data-dsec-field="paperName" value="${escapeHtml(sec.paperName)}" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"></div>
                    <div><label class="block text-xs text-slate-500 mb-1">หนา/แผ่น (มม.)</label><input type="number" data-dsec-field="thicknessMm" value="${sec.thicknessMm}" min="0.01" step="0.01" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"></div>
                    <div><label class="block text-xs text-slate-500 mb-1">ราคา/รีม (฿)</label><input type="number" data-dsec-field="paperReamPrice" value="${sec.paperReamPrice}" min="0" step="10" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"></div>
                </div>
                <div id="db_secSum_${escapeHtml(sec.id)}" class="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 text-xs"></div>
            </div>
        `).join('');

        box.querySelectorAll('[data-dsec-field]').forEach(el => {
            const id = el.closest('[data-dsec-id]').dataset.dsecId;
            const f = el.dataset.dsecField;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                const patch = { [f]: el.type === 'number' ? Number(el.value) : el.value };
                if (['paperName', 'thicknessMm', 'paperReamPrice'].includes(f)) patch.paperCatalogId = 'custom';
                this.handlers.onUpdateSection?.(id, patch);
            });
        });
        box.querySelectorAll('[data-dsec-paper]').forEach(sel => {
            const id = sel.closest('[data-dsec-id]').dataset.dsecId;
            sel.addEventListener('change', () => this.handlers.onSelectSectionPaper?.(id, sel.value));
        });
        box.querySelectorAll('[data-dsec-rm]').forEach(btn => btn.addEventListener('click', () => this.handlers.onRemoveSection?.(btn.dataset.dsecRm)));
        box.querySelectorAll('[data-dsec-canvas]').forEach(btn => btn.addEventListener('click', () => this.handlers.onSelectCanvasTarget?.(btn.dataset.dsecCanvas)));
    }

    renderCustomList(items = []) {
        const box = this.mountEl.querySelector('#db_customList');
        if (!box) return;
        if (!items.length) {
            box.innerHTML = `<div class="text-xs text-slate-400 italic py-2 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">ยังไม่มีรายการเพิ่มเติม</div>`;
            return;
        }
        box.innerHTML = items.map(item => `
            <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl bg-amber-50/40 dark:bg-slate-800/60 border border-amber-200/70 dark:border-slate-700" data-dbpp-id="${escapeHtml(item.id)}">
                <input type="text" data-dbpp-field="name" value="${escapeHtml(item.name)}" class="flex-1 min-w-[140px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                <select data-dbpp-field="mode" class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs">
                    <option value="lump" ${item.mode === 'lump' ? 'selected' : ''}>เหมา</option>
                    <option value="unit" ${item.mode === 'unit' ? 'selected' : ''}>ต่อเล่ม</option>
                </select>
                <input type="number" data-dbpp-field="price" value="${item.price}" min="0" step="0.5" class="w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold">
                <button type="button" data-dbpp-rm="${escapeHtml(item.id)}" class="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg"><i class="fa-solid fa-trash-can text-xs"></i></button>
            </div>
        `).join('');

        box.querySelectorAll('[data-dbpp-field]').forEach(el => {
            const id = el.closest('[data-dbpp-id]').dataset.dbppId;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => this.handlers.onUpdateCustom?.(id, el.dataset.dbppField, el.value));
        });
        box.querySelectorAll('[data-dbpp-rm]').forEach(btn => btn.addEventListener('click', () => this.handlers.onRemoveCustom?.(btn.dataset.dbppRm)));
    }

    _bindEvents() {
        const q = sel => this.mountEl.querySelector(sel);
        const bind = (sel, field, isNum = false) => {
            const el = q(sel);
            if (!el) return;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => this.handlers.onFieldChange?.(field, isNum ? Number(el.value) : el.value));
        };

        bind('#db_jobTitle', 'jobTitle');
        bind('#db_jobQty', 'jobQty', true);
        bind('#db_bindingType', 'bindingType');
        bind('#db_marginCm', 'marginCm', true);
        q('#db_jobSizePreset')?.addEventListener('change', e => this.handlers.onJobPresetChange?.(e.target.value));
        q('#db_jobW')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobW', Number(e.target.value)));
        q('#db_jobL')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobL', Number(e.target.value)));
        q('#db_spineManualMm')?.addEventListener('input', e => this.handlers.onFieldChange?.('spineManualMm', e.target.value.trim() === '' ? null : Number(e.target.value)));

        q('#db_coverEnabled')?.addEventListener('change', e => this.handlers.onCoverChange?.({ enabled: e.target.checked }));
        q('#db_covMode')?.addEventListener('change', e => this.handlers.onCoverChange?.({ printMode: e.target.value }));
        q('#db_covMachine')?.addEventListener('change', e => this.handlers.onCoverChange?.({ machineSelection: e.target.value }));
        q('#db_covPaper')?.addEventListener('change', e => this.handlers.onCoverPaperChange?.(e.target.value));
        q('#db_covPaperName')?.addEventListener('input', e => this.handlers.onCoverChange?.({ paperCatalogId: 'custom', paperName: e.target.value }));
        q('#db_covReamPrice')?.addEventListener('input', e => this.handlers.onCoverChange?.({ paperCatalogId: 'custom', paperReamPrice: Number(e.target.value) }));

        q('#db_addSecBtn')?.addEventListener('click', () => this.handlers.onAddSection?.());

        bind('#db_covCoatMode', 'coverCoatingMode');
        bind('#db_costCovCoat', 'costCoverCoating', true);
        q('#db_bindMode')?.addEventListener('change', e => {
            q('#db_costBindManual')?.classList.toggle('hidden', e.target.value === 'auto');
            this.handlers.onFieldChange?.('bindingCalcMode', e.target.value);
        });
        bind('#db_costBindManual', 'costBindingManual', true);
        bind('#db_costArtwork', 'costArtwork', true);
        q('#db_addCustomBtn')?.addEventListener('click', () => this.handlers.onAddCustom?.());

        bind('#db_profitPct', 'profitPct', true);
        bind('#db_welfarePct', 'welfarePct', true);
        bind('#db_vatMode', 'vatMode');
        this.mountEl.querySelectorAll('[data-db-profit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const p = Number(btn.dataset.dbProfit);
                if (q('#db_profitPct')) q('#db_profitPct').value = p;
                this.handlers.onFieldChange?.('profitPct', p);
            });
        });
        q('#db_cardMargin')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'margin'));
        q('#db_cardMarkup')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'markup'));
        q('#db_copyBtn')?.addEventListener('click', () => this.handlers.onCopyQuote?.(q('#db_copyToast')));
        q('#db_previewBtn')?.addEventListener('click', () => this.handlers.onPreviewQuote?.());
    }

    updateDisplay(result, state) {
        const q = sel => this.mountEl.querySelector(sel);
        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };

        setTxt('#db_statPages', `${formatInt(result.totalBookPages)} หน้า`);
        setTxt('#db_statSpine', `${result.effectiveSpineMm.toFixed(2)} มม.`);
        setTxt('#db_statCover', `${result.flatCover.coverW} × ${result.flatCover.coverL} ซม.`);
        q('#db_coverBody')?.classList.toggle('opacity-40', !state.cover.enabled);
        q('#db_coverBody')?.classList.toggle('pointer-events-none', !state.cover.enabled);

        const alertBox = q('#db_alertBox');
        if (alertBox) {
            if (!result.alerts?.length) { alertBox.classList.add('hidden'); alertBox.innerHTML = ''; }
            else {
                alertBox.classList.remove('hidden');
                alertBox.innerHTML = result.alerts.map(a => `<div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-xs text-rose-800 dark:text-rose-200">${a.text}</div>`).join('');
            }
        }

        const covSum = q('#db_covSummary');
        if (covSum) {
            const ce = result.coverResult?.eval;
            covSum.innerHTML = !state.cover.enabled ? 'ไม่แยกพิมพ์ปก'
                : !ce?.valid ? `<span class="text-rose-600 font-semibold">⚠️ ${escapeHtml(ce?.reason || 'ปกเกินขนาด 13×19"')}</span>`
                : `<div class="flex flex-wrap justify-between gap-2"><span><strong>${escapeHtml(ce.machineName)}</strong> (${ce.pressW_in}×${ce.pressL_in}") • วาง <strong>${ce.jobsPerPress} ปก/แผ่น</strong> • ${formatInt(ce.totalPressSheets)} แผ่น × ${ce.clickFormulaText}</span><span class="font-bold text-teal-700 dark:text-teal-300">${formatMoney(ce.componentTotalCost)}</span></div>`;
        }

        (result.sectionResults || []).forEach(sr => {
            const el = q(`#db_secSum_${sr.section.id}`);
            if (!el) return;
            const ev = sr.eval;
            el.innerHTML = !ev.valid
                ? `<span class="text-rose-600 font-semibold">⚠️ ${escapeHtml(ev.reason || 'คำนวณไม่ได้')}</span>`
                : `<div class="flex flex-wrap justify-between gap-2"><span><strong>${escapeHtml(ev.machineName)}</strong> (${ev.pressW_in}×${ev.pressL_in}") • <strong>${ev.pagesPerSheet} หน้า/แผ่น</strong> • ${formatInt(ev.totalPressSheets)} แผ่น × ${ev.clickFormulaText}</span><span class="font-bold text-teal-700 dark:text-teal-300">${formatMoney(ev.componentTotalCost)}</span></div>`;
        });

        const isMargin = state.profitMethod !== 'markup';
        const onCls = 'cursor-pointer rounded-2xl p-4 border-2 transition border-teal-600 bg-teal-50/50 dark:bg-teal-950/40';
        const offCls = 'cursor-pointer rounded-2xl p-4 border-2 transition border-slate-200 dark:border-slate-700';
        if (q('#db_cardMargin')) q('#db_cardMargin').className = isMargin ? onCls : offCls;
        if (q('#db_cardMarkup')) q('#db_cardMarkup').className = !isMargin ? onCls : offCls;
        q('#db_badgeMargin')?.classList.toggle('hidden', !isMargin);
        q('#db_badgeMarkup')?.classList.toggle('hidden', isMargin);

        this._renderCanvas(result, state);

        if (!result.valid) {
            ['#db_totalCostTop', '#db_grandTotalTop'].forEach(sel => setTxt(sel, '—'));
            return;
        }

        // Breakdown cards
        const cards = [];
        const ce = result.coverResult?.eval;
        if (state.cover.enabled && ce) {
            cards.push(`
                <div class="p-3 rounded-xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/60 space-y-1">
                    <div class="flex justify-between font-bold text-teal-900 dark:text-teal-200 text-sm"><span>▸ ส่วนปก (${ce.machineKey})</span><span>${formatMoney(ce.componentTotalCost)}</span></div>
                    <div class="flex justify-between text-[11px]"><span>1. ค่ากระดาษ (${ce.billableReams.toFixed(3)} รีม):</span><span>${formatMoney(ce.totalPaperCost)}</span></div>
                    <div class="flex justify-between text-[11px]"><span>2. ค่าพิมพ์ (${formatInt(ce.totalPressSheets)} แผ่น × ${ce.clickFormulaText}):</span><span>${formatMoney(ce.totalPressCost)}</span></div>
                </div>`);
        }
        result.sectionResults.forEach((sr, i) => {
            const ev = sr.eval;
            cards.push(`
                <div class="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 space-y-1">
                    <div class="flex justify-between font-bold text-emerald-900 dark:text-emerald-200 text-sm"><span>▸ เนื้อใน #${i + 1}: ${escapeHtml(sr.section.name)} (${ev.machineKey})</span><span>${formatMoney(ev.componentTotalCost)}</span></div>
                    <div class="flex justify-between text-[11px]"><span>1. ค่ากระดาษ (${ev.billableReams.toFixed(3)} รีม):</span><span>${formatMoney(ev.totalPaperCost)}</span></div>
                    <div class="flex justify-between text-[11px]"><span>2. ค่าพิมพ์ (${formatInt(ev.totalPressSheets)} แผ่น × ${ev.clickFormulaText}):</span><span>${formatMoney(ev.totalPressCost)}</span></div>
                </div>`);
        });

        const pp = result.postPress;
        const postRows = [];
        if (pp.costArtwork > 0) postRows.push(`<div class="flex justify-between"><span>• ค่าออกแบบ:</span><span>${formatMoney(pp.costArtwork)}</span></div>`);
        if (pp.totalCoverCoatingCost > 0) postRows.push(`<div class="flex justify-between"><span>• ค่าเคลือบปก:</span><span>${formatMoney(pp.totalCoverCoatingCost)}</span></div>`);
        if (pp.totalBindingCost > 0) postRows.push(`<div class="flex justify-between"><span>• ค่าเข้าเล่ม (${escapeHtml(result.bindingSpec.name)}):</span><span>${formatMoney(pp.totalBindingCost)}</span></div>`);
        pp.customItems.forEach(ci => { if (ci.total > 0) postRows.push(`<div class="flex justify-between"><span>• ${escapeHtml(ci.name)}:</span><span>${formatMoney(ci.total)}</span></div>`); });
        cards.push(`
            <div class="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
                <div class="flex justify-between font-bold text-amber-900 dark:text-amber-200 text-sm"><span>▸ 3. งานหลังพิมพ์ & เข้าเล่ม</span><span>${formatMoney(pp.total)}</span></div>
                ${postRows.join('')}
            </div>`);
        if (q('#db_breakdownList')) q('#db_breakdownList').innerHTML = cards.join('');

        const pr = result.pricing;
        const act = pr.active;
        setTxt('#db_mProfit', '+' + formatMoney(pr.margin.profitAmount));
        setTxt('#db_mNet', formatMoney(pr.margin.netTotal));
        setTxt('#db_mUnit', `${formatMoney(pr.margin.unitNet)} / เล่ม`);
        setTxt('#db_kProfit', '+' + formatMoney(pr.markup.profitAmount));
        setTxt('#db_kNet', formatMoney(pr.markup.netTotal));
        setTxt('#db_kUnit', `${formatMoney(pr.markup.unitNet)} / เล่ม`);

        setTxt('#db_profitBadge', act.label);
        setTxt('#db_totalCostTop', formatMoney(pr.totalCost));
        setTxt('#db_costPerBookTop', `เฉลี่ยเล่มละ ${formatMoney(pr.costPerUnit)}`);
        setTxt('#db_grandTotalTop', formatMoney(act.netTotal));
        setTxt('#db_pricePerBookTop', `เฉลี่ยเล่มละ ${formatMoney(act.unitNet)}`);

        setTxt('#db_sumCost', formatMoney(pr.totalCost));
        setTxt('#db_sumProfitLabel', `กำไรสุทธิ (${act.method === 'margin' ? 'Margin' : 'Markup'} ${pr.profitPct}%)`);
        setTxt('#db_sumProfit', '+' + formatMoney(act.profitAmount));
        q('#db_sumWelfareRow')?.classList.toggle('hidden', pr.welfarePct <= 0);
        setTxt('#db_sumWelfareLabel', `สวัสดิการ (${pr.welfarePct}%)`);
        setTxt('#db_sumWelfare', '+' + formatMoney(act.welfareAmount));
        setTxt('#db_sumPreVat', formatMoney(act.preVat));
        setTxt('#db_sumVatLabel', `VAT ${pr.vatRatePct}%`);
        setTxt('#db_sumVat', formatMoney(act.vatAmount));
    }

    _renderCanvas(result, state) {
        const q = sel => this.mountEl.querySelector(sel);
        const tabsWrap = q('#db_canvasTabs');
        if (!tabsWrap) return;

        const targets = [];
        if (state.cover.enabled && result.coverResult?.eval?.jobCut) {
            targets.push({ id: 'cover', label: 'ปกกางออก', layout: result.coverResult.eval.jobCut, pressW: result.coverResult.eval.pressW_in, pressL: result.coverResult.eval.pressL_in, machineName: result.coverResult.eval.machineName, isBookCover: true, spineCm: result.flatCover.spineCm });
        }
        (result.sectionResults || []).forEach((sr, i) => {
            if (sr.eval?.jobCut) targets.push({ id: sr.section.id, label: `เนื้อใน #${i + 1}`, layout: sr.eval.jobCut, pressW: sr.eval.pressW_in, pressL: sr.eval.pressL_in, machineName: sr.eval.machineName, isBookCover: false, spineCm: 0 });
        });
        if (!targets.length) return;

        const active = targets.find(t => t.id === state.activeCanvasTarget) || targets[0];
        tabsWrap.innerHTML = targets.map(t => `<button type="button" data-db-ctab="${escapeHtml(t.id)}" class="px-2.5 py-1 rounded-lg text-xs font-medium ${t.id === active.id ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}">${escapeHtml(t.label)}</button>`).join('');
        tabsWrap.querySelectorAll('[data-db-ctab]').forEach(b => b.addEventListener('click', () => this.handlers.onSelectCanvasTarget?.(b.dataset.dbCtab)));

        this.lastCanvasPayload = active;
        CanvasLayoutView.draw(q('#db_canvas'), active.layout, { isBookCover: active.isBookCover, spineCm: active.spineCm });
        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };
        setTxt('#db_dirTag', `${active.layout.rotated ? 'สลับ 90°' : 'ปกติ 0°'} (${active.layout.count} ชิ้น/ด้าน)`);
        setTxt('#db_canvasCaption', `${active.label}: แผ่น ${active.pressW}×${active.pressL}" (${active.machineName})`);
        setTxt('#db_effTag', `พื้นที่ใช้งาน ${active.layout.efficiencyPct.toFixed(1)}%`);
    }

    redrawCanvas() {
        const canvas = this.mountEl.querySelector('#db_canvas');
        if (canvas && this.lastCanvasPayload) {
            CanvasLayoutView.draw(canvas, this.lastCanvasPayload.layout, {
                isBookCover: this.lastCanvasPayload.isBookCover,
                spineCm: this.lastCanvasPayload.spineCm
            });
        }
    }
}
