/**
 * BookView (MVC - View Layer)
 * Renders and updates the Offset Book / Magazine / Catalog Estimator tab
 * supporting Cover + dynamic multi-section Inner Pages[] + Spine & Signature Imposition.
 */

import { CanvasLayoutView } from './CanvasLayoutView.js';
import { escapeHtml, formatBaht, formatMoney, formatInt } from '../utils/formatters.js';

export class BookView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
        this.lastCanvasPayload = null;
    }

    bind(handlers) {
        this.handlers = handlers;
    }

    renderForm(state, config) {
        const jobPresets = config.paperSizes.jobSizePresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.jobSizePreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.jobSizePreset === 'custom' ? 'selected' : ''}>กำหนดขนาดเล่มเอง (Custom)</option>`;

        const bindingOpts = Object.entries(config.bookSettings.bindingTypes)
            .map(([k, bt]) => `<option value="${escapeHtml(k)}" ${state.bindingType === k ? 'selected' : ''}>${escapeHtml(bt.name)} (${bt.hasSpine ? 'คิดความหนาสันปก' : 'ไม่มีสันปก'})</option>`)
            .join('');

        this.mountEl.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- LEFT COLUMN: 7 Cols -->
            <div class="lg:col-span-7 space-y-6">

                <!-- SECTION 1: Book Spec & Spine -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-sm flex items-center justify-center">1</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">ข้อมูลรูปเล่ม การเข้าเล่ม & สันหนังสือ</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">Book Spec</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ชื่อหนังสือ / วารสาร / แคตตาล็อก</label>
                            <input type="text" id="bk_jobTitle" value="${escapeHtml(state.jobTitle)}"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ขนาดรูปเล่มพับสำเร็จ</label>
                            <select id="bk_jobSizePreset"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                                ${jobPresets}
                            </select>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสั่งผลิต (เล่ม)</label>
                            <div class="relative">
                                <input type="number" id="bk_jobQty" value="${state.jobQty}" min="1" step="100"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 pr-12 text-sm font-semibold">
                                <span class="absolute right-3.5 top-2.5 text-xs text-slate-400">เล่ม</span>
                            </div>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความกว้างเล่ม (ซม.)</label>
                            <input type="number" id="bk_jobW" value="${state.jobW}" min="3" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความสูง/ยาวเล่ม (ซม.)</label>
                            <input type="number" id="bk_jobL" value="${state.jobL}" min="3" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">รูปแบบการเข้าเล่ม</label>
                            <select id="bk_bindingType"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold">
                                ${bindingOpts}
                            </select>
                        </div>

                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">สันปก (มม. - เว้นว่าง=ออโต้)</label>
                                <input type="number" id="bk_spineManualMm" value="${state.spineManualMm ?? ''}" min="0" step="0.5" placeholder="คำนวณออโต้"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">ปีกปกพับเข้า (ซม./ด้าน)</label>
                                <input type="number" id="bk_coverFlapCm" value="${state.coverFlapCm}" min="0" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm">
                            </div>
                        </div>

                        <div class="sm:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">เผื่อตัดตก 2 ด้าน (ซม.)</label>
                                <input type="number" id="bk_bleedAllowance" value="${state.bleedAllowance}" min="0" max="2" step="0.1"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-rose-600 dark:text-rose-400 mb-1">หักกริปเปอร์ (ซม.)</label>
                                <input type="number" id="bk_gripperMarginCm" value="${state.gripperMarginCm}" min="0" max="3" step="0.1"
                                    class="w-full rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-rose-600 dark:text-rose-400 mb-1">ด้านเข้ากริปเปอร์</label>
                                <select id="bk_gripperEdge"
                                    class="w-full rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                    <option value="long" ${state.gripperEdge === 'long' ? 'selected' : ''}>ด้านยาวเข้าแท่น</option>
                                    <option value="short" ${state.gripperEdge === 'short' ? 'selected' : ''}>ด้านสั้นเข้าแท่น</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ปัดรีมกระดาษ</label>
                                <select id="bk_reamRoundMode"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                    <option value="exact" ${state.reamRoundMode === 'exact' ? 'selected' : ''}>ตามจริง (÷500)</option>
                                    <option value="half" ${state.reamRoundMode === 'half' ? 'selected' : ''}>ทีละ 0.5 รีม</option>
                                    <option value="full" ${state.reamRoundMode === 'full' ? 'selected' : ''}>เต็มรีมเสมอ</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- Spine & Flat Cover Live Banner -->
                    <div class="mt-4 p-4 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div>
                            <div class="text-xs text-slate-600 dark:text-slate-300">หน้ารวมเนื้อใน</div>
                            <div id="bk_statTotalPages" class="text-base font-bold text-blue-700 dark:text-blue-300">-</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-600 dark:text-slate-300">ความหนาสันรวม</div>
                            <div id="bk_statSpineMm" class="text-base font-bold text-blue-700 dark:text-blue-300">-</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-600 dark:text-slate-300">ขนาดปกกางออก</div>
                            <div id="bk_statFlatCover" class="text-sm sm:text-base font-bold text-blue-700 dark:text-blue-300">-</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-600 dark:text-slate-300">จำนวนยกพับรวม/เล่ม</div>
                            <div id="bk_statTotalSigs" class="text-base font-bold text-blue-700 dark:text-blue-300">-</div>
                        </div>
                    </div>

                    <div id="bk_alertBox" class="hidden mt-4 space-y-2"></div>
                </section>

                <!-- SECTION 2: Cover Component -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center">2</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">ข้อมูลส่วนปก (Cover)</h2>
                        </div>
                        <label class="inline-flex items-center space-x-2 text-xs font-semibold cursor-pointer">
                            <input type="checkbox" id="bk_coverEnabled" ${state.cover.enabled ? 'checked' : ''} class="rounded text-blue-600">
                            <span>แยกพิมพ์ปก</span>
                        </label>
                    </div>

                    <div id="bk_coverBody" class="space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div class="sm:col-span-2">
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">เครื่องพิมพ์ส่วนปก</label>
                                <select id="bk_covMachine" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold"></select>
                            </div>

                            <div>
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ด้านพิมพ์ปก</label>
                                <select id="bk_covPrintSides" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                                    <option value="1" ${Number(state.cover.printSides) === 1 ? 'selected' : ''}>พิมพ์ปกนอกด้านเดียว (1 ด้าน)</option>
                                    <option value="2" ${Number(state.cover.printSides) === 2 ? 'selected' : ''}>พิมพ์ปกนอก + ปกใน (2 ด้าน)</option>
                                </select>
                            </div>

                            <div id="bk_covTurnWrap">
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">วิธีกลับกระดาษปก</label>
                                <select id="bk_covTurnMethod" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                                    <option value="workAndTurn" ${state.cover.turnMethod === 'workAndTurn' ? 'selected' : ''}>กลับในตัว (Work & Turn)</option>
                                    <option value="sheetwise" ${state.cover.turnMethod === 'sheetwise' ? 'selected' : ''}>กลับนอก (Sheetwise)</option>
                                </select>
                            </div>

                            <div>
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสีปกนอก</label>
                                <select id="bk_covColorsFront" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                                    ${[1, 2, 3, 4].map(c => `<option value="${c}" ${Number(state.cover.colorsFront) === c ? 'selected' : ''}>${c} สี</option>`).join('')}
                                </select>
                            </div>

                            <div id="bk_covColorsBackWrap">
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสีปกใน</label>
                                <select id="bk_covColorsBack" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm">
                                    ${[1, 2, 3, 4].map(c => `<option value="${c}" ${Number(state.cover.colorsBack) === c ? 'selected' : ''}>${c} สี</option>`).join('')}
                                </select>
                            </div>

                            <div class="sm:col-span-2">
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความหนาแน่นหมึกปก</label>
                                <select id="bk_covInkLevel" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"></select>
                            </div>

                            <div class="sm:col-span-2">
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">เลือกกระดาษปกจากแคตตาล็อก</label>
                                <select id="bk_covPaperCatalog" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"></select>
                            </div>

                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ชื่อกระดาษปก</label>
                                <input type="text" id="bk_covPaperName" value="${escapeHtml(state.cover.paperName)}"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                            </div>

                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ราคาต่อรีม (บาท)</label>
                                <input type="number" id="bk_covReamPrice" value="${state.cover.paperReamPrice}" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold">
                            </div>

                            <div class="grid grid-cols-2 gap-2">
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">กว้างโรงงาน (นิ้ว)</label>
                                    <input type="number" id="bk_covFactoryW" value="${state.cover.factoryW}" min="5" step="0.5"
                                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ยาวโรงงาน (นิ้ว)</label>
                                    <input type="number" id="bk_covFactoryL" value="${state.cover.factoryL}" min="5" step="0.5"
                                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                                </div>
                            </div>

                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">เผื่อเคลือบปก (แผ่นพิมพ์)</label>
                                <input type="number" id="bk_covCoatingWaste" value="${state.cover.coatingWasteSheets}" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                            </div>
                        </div>

                        <div id="bk_covSummaryBanner" class="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/70 text-xs text-slate-700 dark:text-slate-200"></div>
                    </div>
                </section>

                <!-- SECTION 3: Multi-Section Inner Pages -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-sm flex items-center justify-center">3</span>
                            <div>
                                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">ส่วนเนื้อใน (รองรับหลาย Section)</h2>
                                <p class="text-xs text-slate-500 dark:text-slate-400">แต่ละส่วนแยกชนิดกระดาษ จำนวนสี และเลือกเครื่องพิมพ์ที่คุ้มสุดแยกกันอัตโนมัติ</p>
                            </div>
                        </div>
                        <button type="button" id="bk_addSectionBtn"
                            class="inline-flex items-center px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition">
                            <i class="fa-solid fa-plus mr-1.5"></i> เพิ่มส่วนเนื้อใน
                        </button>
                    </div>

                    <div id="bk_sectionsContainer" class="space-y-5"></div>
                </section>

                <!-- SECTION 4: Book Post-Press & Binding -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-sm flex items-center justify-center">4</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">งานหลังพิมพ์ พับยก & การเข้าเล่ม</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">Binding & Finish</span>
                    </div>

                    <div class="space-y-4">
                        <!-- 1. Cover Coating -->
                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div class="flex-1">
                                    <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">1. ค่าเคลือบปก (UV / ลามิเนตมัน-ด้าน)</label>
                                    <input type="text" id="bk_coverCoatingDetail" value="${escapeHtml(state.coverCoatingDetail)}"
                                        class="w-full sm:w-64 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs">
                                </div>
                                <div class="flex items-center space-x-2 sm:w-72">
                                    <select id="bk_coverCoatingMode" class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                        <option value="unit" ${state.coverCoatingMode === 'unit' ? 'selected' : ''}>ต่อเล่ม</option>
                                        <option value="lump" ${state.coverCoatingMode === 'lump' ? 'selected' : ''}>ราคาเหมา</option>
                                    </select>
                                    <div class="relative flex-1">
                                        <input type="number" id="bk_costCoverCoating" value="${state.costCoverCoating}" min="0" step="0.25"
                                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-10 text-sm font-semibold">
                                        <span class="absolute right-3 top-2 text-xs text-slate-400">บาท</span>
                                    </div>
                                </div>
                            </div>
                            <div id="bk_covCoatingSubText" class="text-right text-xs text-slate-500 mt-1"></div>
                        </div>

                        <!-- 2. Inner Folding -->
                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100">2. ค่าพับยกเนื้อใน</label>
                                    <span id="bk_foldingAutoHint" class="text-xs text-slate-500 dark:text-slate-400">-</span>
                                </div>
                                <div class="flex items-center space-x-2 sm:w-80">
                                    <select id="bk_foldingCalcMode" class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                        <option value="auto" ${state.foldingCalcMode === 'auto' ? 'selected' : ''}>คำนวณตามยกอัตโนมัติ</option>
                                        <option value="lump" ${state.foldingCalcMode === 'lump' ? 'selected' : ''}>กำหนดราคาเหมา</option>
                                        <option value="unit" ${state.foldingCalcMode === 'unit' ? 'selected' : ''}>กำหนดต่อเล่ม</option>
                                    </select>
                                    <div id="bk_foldingManualWrap" class="relative flex-1 ${state.foldingCalcMode === 'auto' ? 'hidden' : ''}">
                                        <input type="number" id="bk_costFoldingManual" value="${state.costFoldingManual}" min="0" step="0.5"
                                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-sm font-semibold">
                                        <span class="absolute right-2.5 top-2 text-xs text-slate-400">฿</span>
                                    </div>
                                </div>
                            </div>
                            <div id="bk_foldingSubText" class="text-right text-xs text-slate-500 mt-1"></div>
                        </div>

                        <!-- 3. Binding -->
                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <label id="bk_bindingLabel" class="block text-sm font-semibold text-slate-800 dark:text-slate-100">3. ค่าเข้าเล่ม</label>
                                    <span id="bk_bindingAutoHint" class="text-xs text-slate-500 dark:text-slate-400">-</span>
                                </div>
                                <div class="flex items-center space-x-2 sm:w-80">
                                    <select id="bk_bindingCalcMode" class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs">
                                        <option value="auto" ${state.bindingCalcMode === 'auto' ? 'selected' : ''}>เรทมาตรฐานอัตโนมัติ</option>
                                        <option value="lump" ${state.bindingCalcMode === 'lump' ? 'selected' : ''}>กำหนดราคาเหมา</option>
                                        <option value="unit" ${state.bindingCalcMode === 'unit' ? 'selected' : ''}>กำหนดต่อเล่ม</option>
                                    </select>
                                    <div id="bk_bindingManualWrap" class="relative flex-1 ${state.bindingCalcMode === 'auto' ? 'hidden' : ''}">
                                        <input type="number" id="bk_costBindingManual" value="${state.costBindingManual}" min="0" step="0.5"
                                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-sm font-semibold">
                                        <span class="absolute right-2.5 top-2 text-xs text-slate-400">฿</span>
                                    </div>
                                </div>
                            </div>
                            <div id="bk_bindingSubText" class="text-right text-xs text-slate-500 mt-1"></div>
                        </div>

                        <!-- 4. Artwork -->
                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100">4. ค่าจัดหน้า / อาร์ตเวิร์ค</label>
                                <span class="text-xs text-slate-500 dark:text-slate-400">คิดราคาเป็นงานเหมา</span>
                            </div>
                            <div class="relative sm:w-56">
                                <input type="number" id="bk_costArtwork" value="${state.costArtwork}" min="0" step="100"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-10 text-sm font-semibold">
                                <span class="absolute right-3 top-2 text-xs text-slate-400">บาท</span>
                            </div>
                        </div>

                        <!-- 5. Custom Post-press -->
                        <div class="pt-2">
                            <div class="flex items-center justify-between mb-2">
                                <label class="text-sm font-semibold text-slate-800 dark:text-slate-100">5. งานพิเศษอื่นๆ (Spot UV ปก, ปั๊มเคทอง, ซีลฟิล์ม)</label>
                                <button type="button" id="bk_addCustomPostPressBtn"
                                    class="inline-flex items-center px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-sm transition">
                                    <i class="fa-solid fa-plus mr-1.5"></i> เพิ่มรายการ
                                </button>
                            </div>
                            <div id="bk_customPostPressList" class="space-y-2.5"></div>
                        </div>
                    </div>
                </section>

                <!-- SECTION 5: Profit & Welfare -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border-2 border-blue-200 dark:border-blue-800/80 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center">5</span>
                            <div>
                                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">การตั้งราคาขาย กำไร & สวัสดิการลูกค้า</h2>
                                <p class="text-xs text-slate-500 dark:text-slate-400">เปรียบเทียบ Margin vs Markup โดยสวัสดิการไม่กินเนื้อกำไร</p>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                        <div>
                            <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1.5">เปอร์เซ็นต์กำไร (%)</label>
                            <div class="flex items-center space-x-2">
                                <div class="relative w-32">
                                    <input type="number" id="bk_profitPct" value="${state.profitPct}" min="0" max="95" step="1"
                                        class="w-full rounded-xl border-2 border-blue-500 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-base font-extrabold text-blue-600 dark:text-blue-400">
                                    <span class="absolute right-3 top-2.5 text-sm font-bold text-slate-400">%</span>
                                </div>
                                <div class="flex flex-wrap gap-1">
                                    ${[20, 30, 35, 40, 50].map(p => `<button type="button" data-bk-profit="${p}" class="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium">${p}%</button>`).join('')}
                                </div>
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1.5">สวัสดิการลูกค้า (% จากยอดก่อน VAT)</label>
                            <div class="relative w-32">
                                <input type="number" id="bk_welfarePct" value="${state.welfarePct}" min="0" max="70" step="1"
                                    class="w-full rounded-xl border border-purple-400 dark:border-purple-700 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-base font-bold text-purple-600 dark:text-purple-300">
                                <span class="absolute right-3 top-2.5 text-sm font-bold text-slate-400">%</span>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div id="bk_cardMargin" class="cursor-pointer rounded-2xl p-4 border-2 transition relative">
                            <div class="flex items-center justify-between mb-2">
                                <span class="font-bold text-sm">คิดแบบ Margin</span>
                                <span id="bk_badgeMargin" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">เลือกใช้อยู่</span>
                            </div>
                            <div class="space-y-1 text-xs pt-1">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="bk_compMarginProfit" class="font-bold text-emerald-600 dark:text-emerald-400">-</span></div>
                                <div class="flex justify-between"><span>สวัสดิการลูกค้า:</span><span id="bk_compMarginWelfare" class="font-semibold text-purple-600 dark:text-purple-300">-</span></div>
                                <div class="flex justify-between text-sm pt-1"><span class="font-bold">ราคาสุทธิ:</span><span id="bk_compMarginNet" class="font-extrabold text-blue-600 dark:text-blue-400">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยเล่มละ:</span><span id="bk_compMarginUnit">-</span></div>
                            </div>
                        </div>

                        <div id="bk_cardMarkup" class="cursor-pointer rounded-2xl p-4 border-2 transition relative">
                            <div class="flex items-center justify-between mb-2">
                                <span class="font-bold text-sm">คิดแบบ Markup</span>
                                <span id="bk_badgeMarkup" class="hidden text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">เลือกใช้อยู่</span>
                            </div>
                            <div class="space-y-1 text-xs pt-1">
                                <div class="flex justify-between"><span>กำไรสุทธิ:</span><span id="bk_compMarkupProfit" class="font-bold text-emerald-600 dark:text-emerald-400">-</span></div>
                                <div class="flex justify-between"><span>สวัสดิการลูกค้า:</span><span id="bk_compMarkupWelfare" class="font-semibold text-purple-600 dark:text-purple-300">-</span></div>
                                <div class="flex justify-between text-sm pt-1"><span class="font-bold">ราคาสุทธิ:</span><span id="bk_compMarkupNet" class="font-extrabold text-blue-600 dark:text-blue-400">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยเล่มละ:</span><span id="bk_compMarkupUnit">-</span></div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- RIGHT COLUMN: 5 Cols Sticky Summary & Canvas -->
            <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div class="bg-gradient-to-br from-indigo-600 to-blue-700 dark:from-indigo-800 dark:to-blue-950 p-5 sm:p-6 text-white">
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span id="bk_activeProfitBadge" class="text-xs font-medium px-2.5 py-1 rounded-full bg-white/20 text-white truncate">สรุปราคาหนังสือ</span>
                            <select id="bk_vatMode" class="rounded-lg border border-white/30 bg-white/15 text-white text-xs px-2 py-1 focus:outline-none">
                                <option value="none" class="text-slate-900" ${state.vatMode === 'none' ? 'selected' : ''}>ราคา No VAT</option>
                                <option value="add" class="text-slate-900" ${state.vatMode === 'add' ? 'selected' : ''}>ราคา + VAT</option>
                                <option value="inclusive" class="text-slate-900" ${state.vatMode === 'inclusive' ? 'selected' : ''}>ราคาภาษีในตัว</option>
                            </select>
                        </div>

                        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                            <div class="pr-3 border-r border-white/20">
                                <div class="text-xs text-blue-100 font-medium mb-1">รวมต้นทุนทั้งสิ้น</div>
                                <div id="bk_totalCostTop" class="text-xl sm:text-2xl font-extrabold text-white">฿0.00</div>
                                <div id="bk_costPerBookTop" class="text-xs text-blue-100 mt-1">เฉลี่ยเล่มละ ฿0.00</div>
                            </div>
                            <div class="text-right pl-1">
                                <div class="text-xs text-amber-200 font-semibold mb-1">ราคาเสนอขายสุทธิ</div>
                                <div id="bk_grandTotalTop" class="text-2xl sm:text-3xl font-extrabold text-white">฿0.00</div>
                                <div id="bk_pricePerBookTop" class="text-xs text-blue-100 mt-1">เฉลี่ยเล่มละ ฿0.00</div>
                            </div>
                        </div>
                    </div>

                    <div class="p-5 sm:p-6 space-y-4">
                        <h3 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
                            <i class="fa-solid fa-layer-group text-indigo-500 mr-2"></i>สรุปต้นทุนแยกตามชิ้นส่วน (ปก / เนื้อใน / หลังพิมพ์)
                        </h3>

                        <div id="bk_componentBreakdownList" class="space-y-3 text-xs"></div>

                        <div class="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                            <div class="flex justify-between"><span>รวมต้นทุนทั้งสิ้น</span><span id="bk_sumCost" class="font-semibold">฿0.00</span></div>
                            <div class="flex justify-between text-emerald-700 dark:text-emerald-400"><span id="bk_sumProfitLabel">กำไรสุทธิ</span><span id="bk_sumProfit" class="font-semibold">+฿0.00</span></div>
                            <div id="bk_sumWelfareRow" class="hidden flex justify-between text-purple-700 dark:text-purple-300 text-xs">
                                <span id="bk_sumWelfareLabel">สวัสดิการลูกค้า</span><span id="bk_sumWelfare" class="font-semibold">+฿0.00</span>
                            </div>
                            <div class="flex justify-between font-semibold pt-1 border-t border-dashed border-slate-200 dark:border-slate-800">
                                <span>ราคาขายก่อน VAT</span><span id="bk_sumPreVat">฿0.00</span>
                            </div>
                            <div class="flex justify-between text-slate-500 text-xs"><span id="bk_sumVatLabel">VAT</span><span id="bk_sumVat">฿0.00</span></div>
                        </div>

                        <div class="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button type="button" id="bk_copyQuoteBtn" class="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-regular fa-copy"></i>
                                <span>คัดลอกสรุปส่งภายใน (LINE)</span>
                            </button>
                            <button type="button" id="bk_previewQuoteBtn" class="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-solid fa-eye"></i>
                                <span>ดูข้อความสรุป</span>
                            </button>
                        </div>

                        <div id="bk_copyToast" class="hidden p-3 rounded-xl bg-emerald-600 text-white text-xs font-medium text-center shadow-md">
                            <i class="fa-solid fa-circle-check mr-1"></i> คัดลอกสรุปประเมินราคาภายใน (งานเล่ม) เรียบร้อยแล้ว!
                        </div>
                    </div>
                </div>

                <!-- Interactive Component Imposition Canvas -->
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-border-all text-emerald-500 mr-1.5"></i> จำลองการลงแบบบนแผ่นพิมพ์
                        </h3>
                        <span id="bk_canvasDirTag" class="text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-medium">-</span>
                    </div>
                    <div id="bk_canvasTargetTabs" class="flex flex-wrap gap-1.5 mb-3"></div>
                    <div class="w-full h-64 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        <canvas id="bk_bookCanvas" class="w-full h-full"></canvas>
                    </div>
                    <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <span id="bk_canvasCaption">-</span>
                        <span id="bk_canvasEffTag" class="font-medium text-slate-500">-</span>
                    </div>
                    <div id="bk_orientationCompareBox" class="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]"></div>
                </div>
            </div>
        </div>
        `;

        this.refreshConfigDropdowns(state, config);
        this.renderSectionsList(state, config);
        this.renderCustomPostPressList(state.customPostPressItems);
        this._bindDomEvents();
    }

    _buildMachineOptionsHtml(selectedVal, config) {
        const autoHybrid = `<option value="AUTO" ${selectedVal === 'AUTO' ? 'selected' : ''}>✨ คุ้มสุดอัตโนมัติ (เทียบ Offset + Digital)</option>`;
        const autoOffset = `<option value="AUTO_OFFSET" ${selectedVal === 'AUTO_OFFSET' ? 'selected' : ''}>✨ คุ้มสุดเฉพาะ Offset</option>`;
        const offsetOpts = config.machineOrder.map(k => {
            const m = config.machines[k];
            return `<option value="${escapeHtml(k)}" ${selectedVal === k ? 'selected' : ''}>${m.no}. ${escapeHtml(m.name)}</option>`;
        }).join('');
        const digitalOpts = (config.digitalOrder || []).map(k => {
            const dm = config.digitalMachines?.[k];
            if (!dm) return '';
            const val = `DIG:${k}`;
            return `<option value="${escapeHtml(val)}" ${selectedVal === val ? 'selected' : ''}>⚡ ${escapeHtml(dm.name)}</option>`;
        }).join('');

        return `
            <optgroup label="เลือกอัตโนมัติ (Auto-Optimize)">${autoHybrid}${autoOffset}</optgroup>
            <optgroup label="เครื่องพิมพ์ OFFSET">${offsetOpts}</optgroup>
            <optgroup label="เครื่องพิมพ์ DIGITAL (ผสมในเล่มได้ — ไม่มีเพลท)">${digitalOpts}</optgroup>
        `;
    }

    _buildInkOptionsHtml(selectedId, config) {
        return config.inkLevels.map((lv, i) =>
            `<option value="${escapeHtml(lv.id)}" ${selectedId === lv.id ? 'selected' : ''}>${i + 1}. ${escapeHtml(lv.name)} (฿${formatBaht(lv.rate)}/พันรอบ)</option>`
        ).join('');
    }

    _buildPaperOptionsHtml(selectedId, config, includeThickness = false) {
        return config.paperCatalog.map(p => {
            const thk = includeThickness ? ` • หนา ${p.thicknessMm} มม.` : '';
            return `<option value="${escapeHtml(p.id)}" ${selectedId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}${thk} — ${p.factorySize}" — ฿${formatBaht(p.reamPrice)}/รีม</option>`;
        }).join('') + `<option value="custom" ${selectedId === 'custom' ? 'selected' : ''}>✎ กำหนดกระดาษเอง</option>`;
    }

    refreshConfigDropdowns(state, config) {
        const q = sel => this.mountEl.querySelector(sel);
        if (q('#bk_covMachine')) q('#bk_covMachine').innerHTML = this._buildMachineOptionsHtml(state.cover.machineSelection, config);
        if (q('#bk_covInkLevel')) q('#bk_covInkLevel').innerHTML = this._buildInkOptionsHtml(state.cover.inkLevelId, config);
        if (q('#bk_covPaperCatalog')) q('#bk_covPaperCatalog').innerHTML = this._buildPaperOptionsHtml(state.cover.paperCatalogId, config, false);
    }

    renderSectionsList(state, config) {
        const container = this.mountEl.querySelector('#bk_sectionsContainer');
        if (!container) return;

        container.innerHTML = state.sections.map((sec, idx) => `
            <div class="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3" data-sec-id="${escapeHtml(sec.id)}">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-700 pb-2.5">
                    <div class="flex items-center space-x-2 flex-1 min-w-[200px]">
                        <span class="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Section ${idx + 1}</span>
                        <input type="text" data-sec-field="name" value="${escapeHtml(sec.name)}"
                            class="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1 text-sm font-semibold">
                    </div>
                    <div class="flex items-center space-x-1.5">
                        <button type="button" data-sec-canvas="${escapeHtml(sec.id)}"
                            class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-medium hover:bg-blue-100 transition">
                            <i class="fa-solid fa-border-all mr-1"></i>ดูภาพวางแผ่น
                        </button>
                        <button type="button" data-sec-remove="${escapeHtml(sec.id)}" ${state.sections.length <= 1 ? 'disabled' : ''}
                            class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 disabled:opacity-30 disabled:cursor-not-allowed transition" title="ลบส่วนเนื้อในนี้">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">จำนวนหน้า (หน้า)</label>
                        <input type="number" data-sec-field="pages" value="${sec.pages}" min="2" step="4"
                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-bold">
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">จำนวนสีพิมพ์ (หน้า-หลัง)</label>
                        <select data-sec-field="colors" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                            ${[1, 2, 3, 4].map(c => `<option value="${c}" ${Number(sec.colors) === c ? 'selected' : ''}>${c} สี (${c}/${c})</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">เครื่องพิมพ์ส่วนนี้</label>
                        <select data-sec-machine class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold">
                            ${this._buildMachineOptionsHtml(sec.machineSelection, config)}
                        </select>
                    </div>

                    <div class="sm:col-span-3">
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ความหนาแน่นหมึก</label>
                        <select data-sec-field="inkLevelId" class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs">
                            ${this._buildInkOptionsHtml(sec.inkLevelId, config)}
                        </select>
                    </div>

                    <div class="sm:col-span-3">
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">เลือกกระดาษเนื้อใน (ดึงความหนาสัน + ราคาต่อรีมอัตโนมัติ)</label>
                        <select data-sec-paper class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs">
                            ${this._buildPaperOptionsHtml(sec.paperCatalogId, config, true)}
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ชื่อกระดาษ</label>
                        <input type="text" data-sec-field="paperName" value="${escapeHtml(sec.paperName)}"
                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs">
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ความหนา/แผ่น (มม.)</label>
                        <input type="number" data-sec-field="thicknessMm" value="${sec.thicknessMm}" min="0.01" max="2" step="0.01"
                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs">
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ราคาต่อรีม (บาท)</label>
                        <input type="number" data-sec-field="paperReamPrice" value="${sec.paperReamPrice}" min="0" step="10"
                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold">
                    </div>
                </div>

                <!-- Live Signature Imposition Summary for this section -->
                <div id="bk_secSummary_${escapeHtml(sec.id)}" class="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70 text-xs text-slate-700 dark:text-slate-200"></div>
            </div>
        `).join('');

        container.querySelectorAll('[data-sec-field]').forEach(el => {
            const secId = el.closest('[data-sec-id]').dataset.secId;
            const field = el.dataset.secField;
            const isNum = el.type === 'number' || field === 'colors';
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                const patch = { [field]: isNum ? Number(el.value) : el.value };
                if (['paperName', 'thicknessMm', 'paperReamPrice'].includes(field)) {
                    patch.paperCatalogId = 'custom';
                }
                this.handlers.onUpdateSection?.(secId, patch);
            });
        });

        container.querySelectorAll('[data-sec-paper]').forEach(sel => {
            const secId = sel.closest('[data-sec-id]').dataset.secId;
            sel.addEventListener('change', () => this.handlers.onSelectSectionPaper?.(secId, sel.value));
        });

        container.querySelectorAll('[data-sec-machine]').forEach(sel => {
            const secId = sel.closest('[data-sec-id]').dataset.secId;
            sel.addEventListener('change', () => this.handlers.onSelectSectionMachine?.(secId, sel.value));
        });

        container.querySelectorAll('[data-sec-remove]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemoveSection?.(btn.dataset.secRemove));
        });

        container.querySelectorAll('[data-sec-canvas]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onSelectCanvasTarget?.(btn.dataset.secCanvas));
        });
    }

    renderCustomPostPressList(items = []) {
        const container = this.mountEl.querySelector('#bk_customPostPressList');
        if (!container) return;

        if (!items.length) {
            container.innerHTML = `<div class="text-xs text-slate-400 italic py-2 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">ยังไม่มีรายการเพิ่มเติม</div>`;
            return;
        }

        container.innerHTML = items.map((item, idx) => `
            <div class="p-3 rounded-xl bg-amber-50/40 dark:bg-slate-800/60 border border-amber-200/80 dark:border-slate-700" data-bpp-id="${escapeHtml(item.id)}">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div class="flex items-center space-x-2 flex-1">
                        <span class="text-xs font-bold text-amber-700">5.${idx + 1}</span>
                        <input type="text" data-bpp-field="name" value="${escapeHtml(item.name)}"
                            class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                    </div>
                    <div class="flex items-center space-x-2 sm:w-80">
                        <select data-bpp-field="mode" class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                            <option value="lump" ${item.mode === 'lump' ? 'selected' : ''}>ราคาเหมา</option>
                            <option value="unit" ${item.mode === 'unit' ? 'selected' : ''}>ต่อเล่ม</option>
                        </select>
                        <div class="relative flex-1">
                            <input type="number" data-bpp-field="price" value="${item.price}" min="0" step="0.5"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 pr-8 text-sm font-semibold">
                            <span class="absolute right-2.5 top-1.5 text-xs text-slate-400">฿</span>
                        </div>
                        <button type="button" data-bpp-remove="${escapeHtml(item.id)}" class="p-2 rounded-lg text-rose-600 hover:bg-rose-100">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('[data-bpp-field]').forEach(el => {
            const id = el.closest('[data-bpp-id]').dataset.bppId;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                this.handlers.onUpdateCustomPostPress?.(id, el.dataset.bppField, el.value);
            });
        });
        container.querySelectorAll('[data-bpp-remove]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemoveCustomPostPress?.(btn.dataset.bppRemove));
        });
    }

    _bindDomEvents() {
        const q = sel => this.mountEl.querySelector(sel);
        const bindField = (sel, field, isNum = false) => {
            const el = q(sel);
            if (!el) return;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                this.handlers.onFieldChange?.(field, isNum ? Number(el.value) : el.value);
            });
        };

        bindField('#bk_jobTitle', 'jobTitle');
        bindField('#bk_jobQty', 'jobQty', true);
        bindField('#bk_bindingType', 'bindingType');
        bindField('#bk_coverFlapCm', 'coverFlapCm', true);
        bindField('#bk_bleedAllowance', 'bleedAllowance', true);
        bindField('#bk_gripperMarginCm', 'gripperMarginCm', true);
        bindField('#bk_gripperEdge', 'gripperEdge');
        bindField('#bk_reamRoundMode', 'reamRoundMode');

        q('#bk_jobSizePreset')?.addEventListener('change', e => this.handlers.onJobPresetChange?.(e.target.value));
        q('#bk_jobW')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobW', Number(e.target.value)));
        q('#bk_jobL')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobL', Number(e.target.value)));
        q('#bk_spineManualMm')?.addEventListener('input', e => {
            const v = e.target.value.trim();
            this.handlers.onFieldChange?.('spineManualMm', v === '' ? null : Number(v));
        });

        // Cover handlers
        q('#bk_coverEnabled')?.addEventListener('change', e => this.handlers.onCoverChange?.({ enabled: e.target.checked }));
        q('#bk_covMachine')?.addEventListener('change', e => this.handlers.onCoverMachineChange?.(e.target.value));
        q('#bk_covPrintSides')?.addEventListener('change', e => this.handlers.onCoverChange?.({ printSides: Number(e.target.value) }));
        q('#bk_covTurnMethod')?.addEventListener('change', e => this.handlers.onCoverChange?.({ turnMethod: e.target.value }));
        q('#bk_covColorsFront')?.addEventListener('change', e => this.handlers.onCoverChange?.({ colorsFront: Number(e.target.value) }));
        q('#bk_covColorsBack')?.addEventListener('change', e => this.handlers.onCoverChange?.({ colorsBack: Number(e.target.value) }));
        q('#bk_covInkLevel')?.addEventListener('change', e => this.handlers.onCoverChange?.({ inkLevelId: e.target.value }));
        q('#bk_covPaperCatalog')?.addEventListener('change', e => this.handlers.onCoverPaperCatalogChange?.(e.target.value));
        q('#bk_covPaperName')?.addEventListener('input', e => this.handlers.onCoverChange?.({ paperCatalogId: 'custom', paperName: e.target.value }));
        q('#bk_covReamPrice')?.addEventListener('input', e => this.handlers.onCoverChange?.({ paperCatalogId: 'custom', paperReamPrice: Number(e.target.value) }));
        q('#bk_covFactoryW')?.addEventListener('input', e => this.handlers.onCoverChange?.({ factoryW: Number(e.target.value) }));
        q('#bk_covFactoryL')?.addEventListener('input', e => this.handlers.onCoverChange?.({ factoryL: Number(e.target.value) }));
        q('#bk_covCoatingWaste')?.addEventListener('input', e => this.handlers.onCoverChange?.({ coatingWasteSheets: Number(e.target.value) }));

        q('#bk_addSectionBtn')?.addEventListener('click', () => this.handlers.onAddSection?.());

        // Post-press & Binding
        bindField('#bk_coverCoatingDetail', 'coverCoatingDetail');
        bindField('#bk_coverCoatingMode', 'coverCoatingMode');
        bindField('#bk_costCoverCoating', 'costCoverCoating', true);

        q('#bk_foldingCalcMode')?.addEventListener('change', e => {
            q('#bk_foldingManualWrap')?.classList.toggle('hidden', e.target.value === 'auto');
            this.handlers.onFieldChange?.('foldingCalcMode', e.target.value);
        });
        bindField('#bk_costFoldingManual', 'costFoldingManual', true);

        q('#bk_bindingCalcMode')?.addEventListener('change', e => {
            q('#bk_bindingManualWrap')?.classList.toggle('hidden', e.target.value === 'auto');
            this.handlers.onFieldChange?.('bindingCalcMode', e.target.value);
        });
        bindField('#bk_costBindingManual', 'costBindingManual', true);
        bindField('#bk_costArtwork', 'costArtwork', true);

        q('#bk_addCustomPostPressBtn')?.addEventListener('click', () => this.handlers.onAddCustomPostPress?.());

        // Profit & VAT
        bindField('#bk_profitPct', 'profitPct', true);
        bindField('#bk_welfarePct', 'welfarePct', true);
        bindField('#bk_vatMode', 'vatMode');

        this.mountEl.querySelectorAll('[data-bk-profit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const pct = Number(btn.dataset.bkProfit);
                if (q('#bk_profitPct')) q('#bk_profitPct').value = pct;
                this.handlers.onFieldChange?.('profitPct', pct);
            });
        });

        q('#bk_cardMargin')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'margin'));
        q('#bk_cardMarkup')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'markup'));

        q('#bk_copyQuoteBtn')?.addEventListener('click', () => this.handlers.onCopyQuote?.(q('#bk_copyToast')));
        q('#bk_previewQuoteBtn')?.addEventListener('click', () => this.handlers.onPreviewQuote?.());
    }

    updateDisplay(result, state, config) {
        const q = sel => this.mountEl.querySelector(sel);
        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };

        // Top spec banner
        setTxt('#bk_statTotalPages', `${formatInt(result.totalBookPages)} หน้า`);
        setTxt('#bk_statSpineMm', `${result.effectiveSpineMm.toFixed(2)} มม.`);
        setTxt('#bk_statFlatCover', `${result.flatCover.coverW} × ${result.flatCover.coverL} ซม.`);
        setTxt('#bk_statTotalSigs', `${result.totalFoldingSigsPerBook} ยก`);

        const spineInp = q('#bk_spineManualMm');
        if (spineInp) {
            spineInp.placeholder = `ออโต้ ${result.autoSpineMm.toFixed(2)} มม.`;
            spineInp.disabled = state.bindingType === 'saddleStitch';
        }

        // Cover visibility & lock
        q('#bk_coverBody')?.classList.toggle('opacity-40', !state.cover.enabled);
        q('#bk_coverBody')?.classList.toggle('pointer-events-none', !state.cover.enabled);
        const covTwoSides = Number(state.cover.printSides) === 2;
        q('#bk_covTurnWrap')?.classList.toggle('opacity-50', !covTwoSides);
        q('#bk_covTurnWrap')?.classList.toggle('pointer-events-none', !covTwoSides);
        q('#bk_covColorsBackWrap')?.classList.toggle('opacity-50', !covTwoSides);
        q('#bk_covColorsBackWrap')?.classList.toggle('pointer-events-none', !covTwoSides);
        if (covTwoSides && state.cover.turnMethod === 'workAndTurn' && q('#bk_covColorsBack')) {
            q('#bk_covColorsBack').value = String(state.cover.colorsFront);
            q('#bk_covColorsBack').disabled = true;
        } else if (q('#bk_covColorsBack')) {
            q('#bk_covColorsBack').disabled = false;
        }

        // Alerts
        const alertBox = q('#bk_alertBox');
        if (alertBox) {
            if (!result.alerts?.length) {
                alertBox.classList.add('hidden');
                alertBox.innerHTML = '';
            } else {
                alertBox.classList.remove('hidden');
                alertBox.innerHTML = result.alerts.map(a => a.level === 'error'
                    ? `<div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200"><i class="fa-solid fa-triangle-exclamation mr-1.5"></i>${a.text}</div>`
                    : `<div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200"><i class="fa-solid fa-circle-info mr-1.5"></i>${a.text}</div>`
                ).join('');
            }
        }

        // Cover Summary Banner
        const covBanner = q('#bk_covSummaryBanner');
        if (covBanner) {
            if (!state.cover.enabled) {
                covBanner.innerHTML = 'ปิดการแยกพิมพ์ปก (ปกในตัว)';
            } else if (!result.coverResult?.eval?.valid) {
                covBanner.innerHTML = `<span class="text-rose-600 font-semibold">⚠️ ปกกางออก (${result.effCoverW_cm}×${result.effCoverL_cm} ซม. รวมเจี๊ยน) ใหญ่เกินแผ่นพิมพ์</span>`;
            } else {
                const ce = result.coverResult.eval;
                covBanner.innerHTML = ce.isDigital
                    ? `<div class="flex flex-wrap items-center justify-between gap-2">
                        <span><span class="px-1.5 py-0.5 rounded bg-teal-600 text-white text-[10px] font-bold mr-1">DIGITAL</span><strong>${escapeHtml(ce.machineName)}</strong> (${ce.pressW_in}×${ce.pressL_in}") • วาง <strong>${ce.jobsPerPress} ปก/แผ่น</strong> • ไม่มีเพลท • ${formatInt(ce.totalPressSheets)} แผ่น × ${ce.clickFormulaText}</span>
                        <span class="font-bold text-teal-700 dark:text-teal-300">ทุนปกรวม ${formatMoney(ce.componentTotalCost)}</span>
                    </div>`
                    : `<div class="flex flex-wrap items-center justify-between gap-2">
                        <span><strong>${escapeHtml(ce.machineName)}</strong> (${ce.pressW_in}×${ce.pressL_in}") • วางได้ <strong>${ce.jobsPerPress} ปก/แผ่น</strong> • เพลท ${ce.totalPlates} แผ่น • กระดาษ ${ce.billableReams.toFixed(2)} รีม (${formatInt(ce.totalPressSheets)} แผ่นพิมพ์)</span>
                        <span class="font-bold text-indigo-700 dark:text-indigo-300">ทุนปกรวม ${formatMoney(ce.componentTotalCost)}</span>
                    </div>`;
            }
        }

        // Each Section Live Summary Banner
        (result.sectionResults || []).forEach(sr => {
            const box = q(`#bk_secSummary_${sr.section.id}`);
            if (!box) return;
            const ev = sr.eval;
            if (!ev.valid) {
                box.innerHTML = `<span class="text-rose-600 font-semibold">⚠️ ${escapeHtml(ev.reason || 'คำนวณไม่ได้')}</span>`;
                return;
            }
            if (ev.isDigital) {
                box.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span class="px-1.5 py-0.5 rounded bg-teal-600 text-white text-[10px] font-bold mr-1">DIGITAL</span>
                            <strong>${escapeHtml(ev.machineName)}</strong> (${ev.pressW_in}×${ev.pressL_in}") • <strong>${ev.pagesPerSheet} หน้า/แผ่น</strong> • ไม่มีเพลท
                            <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                                แผ่นพิมพ์สุทธิ ${formatInt(ev.totalPressSheets)} แผ่น × ${ev.clickFormulaText} • กระดาษ ${ev.billableReams.toFixed(3)} รีม
                            </div>
                        </div>
                        <div class="font-bold text-teal-700 dark:text-teal-300">${formatMoney(ev.componentTotalCost)}</div>
                    </div>
                `;
                return;
            }
            const sp = ev.sigPlan;
            const sigParts = [];
            if (sp.fullSignatures > 0) sigParts.push(`${sp.fullSignatures} ยกเต็ม (${sp.pagesPerFullSig} หน้า/ยก)`);
            sp.partialSignatures.forEach(ps => sigParts.push(`1 เศษยก ${ps.pages} หน้า (${ps.method === 'workAndTurn' ? 'กลับในตัว' : 'กลับนอก'})`));

            box.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <strong>${escapeHtml(ev.machineName)}</strong> (${ev.pressW_in}×${ev.pressL_in}") • <strong>${sp.pagesPerFullSig} หน้า/ยกเต็ม</strong>
                        <span class="mx-1">→</span> ${sigParts.join(' + ')}
                        <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            เพลทรวม ${ev.totalPlates} แผ่น • แผ่นพิมพ์สุทธิ ${formatInt(ev.totalPressSheets)} แผ่น (เผื่อเสีย+พับ ${formatInt(ev.totalWasteSheets)} แผ่น) = ${ev.billableReams.toFixed(2)} รีม
                        </div>
                    </div>
                    <div class="font-bold text-emerald-800 dark:text-emerald-300">${formatMoney(ev.componentTotalCost)}</div>
                </div>
            `;
        });

        // Profit active card styles
        const isMargin = state.profitMethod !== 'markup';
        const activeCls = 'cursor-pointer rounded-2xl p-4 border-2 transition relative border-blue-600 bg-blue-50/50 dark:bg-blue-950/40';
        const idleCls = 'cursor-pointer rounded-2xl p-4 border-2 transition relative border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:border-blue-400';
        if (q('#bk_cardMargin')) q('#bk_cardMargin').className = isMargin ? activeCls : idleCls;
        if (q('#bk_cardMarkup')) q('#bk_cardMarkup').className = !isMargin ? activeCls : idleCls;
        q('#bk_badgeMargin')?.classList.toggle('hidden', !isMargin);
        q('#bk_badgeMarkup')?.classList.toggle('hidden', isMargin);

        // Render Canvas Target Tabs & Draw Active Component
        this._renderCanvasPreview(result, state);

        if (!result.valid) {
            ['#bk_totalCostTop', '#bk_grandTotalTop',
             '#bk_sumCost', '#bk_sumProfit', '#bk_sumPreVat', '#bk_sumVat'
            ].forEach(sel => setTxt(sel, '—'));
            const listEl = q('#bk_componentBreakdownList');
            if (listEl) listEl.innerHTML = `<div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs">ยังคำนวณต้นทุนไม่ได้ กรุณาตรวจสอบคำเตือนด้านบน</div>`;
            return;
        }

        // Post-press hints
        const bs = config.bookSettings;
        const bt = bs.bindingTypes[state.bindingType] || bs.bindingTypes.perfectBind;
        const cat = result.categories;

        setTxt('#bk_covCoatingSubText', `รวมเคลือบปก: ${formatMoney(cat.postPress.totalCoverCoatingCost)}`);
        setTxt('#bk_foldingAutoHint', `พับรวม ${result.totalFoldingSigsPerBook} ยก/เล่ม (เรทออโต้ ฿${bs.foldingRatePerSigPer1000}/พันยก ขั้นต่ำ ฿${bs.foldingMinCharge} = ${formatMoney(cat.postPress.autoFoldingCost)})`);
        setTxt('#bk_foldingSubText', `คิดค่าพับเนื้อใน: ${formatMoney(cat.postPress.totalFoldingCost)}`);

        setTxt('#bk_bindingLabel', `3. ค่าเข้าเล่ม (${bt.name})`);
        setTxt('#bk_bindingAutoHint', `เรทออโต้ ฿${bt.ratePerBook}/เล่ม ขั้นต่ำ ฿${bt.minCharge} = ${formatMoney(cat.postPress.autoBindingCost)}`);
        setTxt('#bk_bindingSubText', `คิดค่าเข้าเล่ม: ${formatMoney(cat.postPress.totalBindingCost)}`);

        // Component-grouped Breakdown Cards (matching LINE internal summary 1-to-1)
        const cardsHtml = [];
        const covEv = result.coverResult?.eval;
        if (state.cover.enabled && covEv) {
            cardsHtml.push(covEv.isDigital ? `
                <div class="p-3 rounded-xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/60 space-y-1.5">
                    <div class="flex justify-between font-bold text-teal-900 dark:text-teal-200 text-sm">
                        <span>▸ ส่วนปก (⚡ DIGITAL: ${escapeHtml(covEv.machineKey)})</span>
                        <span>${formatMoney(covEv.componentTotalCost)}</span>
                    </div>
                    <div class="text-[11px] text-slate-600 dark:text-slate-300">
                        ${escapeHtml(state.cover.paperName)} (${state.cover.factoryW}×${state.cover.factoryL}" → ${covEv.pressW_in}×${covEv.pressL_in}" • วาง ${covEv.jobsPerPress} ปก/แผ่น)
                    </div>
                    <div class="pl-2.5 border-l-2 border-teal-300 dark:border-teal-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                        <div class="flex justify-between"><span>1. ค่ากระดาษ (${covEv.billableReams.toFixed(3)} รีม • ${formatInt(covEv.totalPressSheets)} แผ่น):</span><span class="font-medium">${formatMoney(covEv.totalPaperCost)}</span></div>
                        <div class="flex justify-between"><span>2. ค่าพิมพ์ DIGITAL (${formatInt(covEv.totalPressSheets)} แผ่น × ${covEv.clickFormulaText}):</span><span class="font-medium">${formatMoney(covEv.totalPressCost)}</span></div>
                    </div>
                </div>
            ` : `
                <div class="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 space-y-1.5">
                    <div class="flex justify-between font-bold text-indigo-900 dark:text-indigo-200 text-sm">
                        <span>▸ ส่วนปก (OFFSET: ${escapeHtml(covEv.machineKey)})</span>
                        <span>${formatMoney(covEv.componentTotalCost)}</span>
                    </div>
                    <div class="text-[11px] text-slate-600 dark:text-slate-300">
                        ${escapeHtml(state.cover.paperName)} (${state.cover.factoryW}×${state.cover.factoryL}" → ${covEv.pressW_in}×${covEv.pressL_in}" • วาง ${covEv.jobsPerPress} ปก/แผ่น)
                    </div>
                    <div class="pl-2.5 border-l-2 border-indigo-300 dark:border-indigo-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                        <div class="flex justify-between"><span>1. ค่ากระดาษ (${covEv.billableReams.toFixed(2)} รีม • ${formatInt(covEv.totalPressSheets)} แผ่น):</span><span class="font-medium">${formatMoney(covEv.totalPaperCost)}</span></div>
                        <div class="flex justify-between"><span>2. ค่าเพลท (${covEv.totalPlates} แผ่น × ฿${formatInt(covEv.plateUnitPrice)}):</span><span class="font-medium">${formatMoney(covEv.totalPlateCost)}</span></div>
                        <div class="flex justify-between"><span>3. ค่าพิมพ์ (Q=${formatInt(covEv.billableQ)}):</span><span class="font-medium">${formatMoney(covEv.totalPressCost)}</span></div>
                        <div class="text-[10px] text-slate-500 dark:text-slate-400">└ ตั้ง ${formatMoney(covEv.setupCost)} + วิ่ง ${formatMoney(covEv.runningCost)} + หมึก ${formatMoney(covEv.inkCost)}</div>
                    </div>
                </div>
            `);
        }

        result.sectionResults.forEach((sr, i) => {
            const ev = sr.eval;
            const sec = sr.section;
            if (ev.isDigital) {
                cardsHtml.push(`
                    <div class="p-3 rounded-xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/60 space-y-1.5">
                        <div class="flex justify-between font-bold text-teal-900 dark:text-teal-200 text-sm">
                            <span>▸ เนื้อใน #${i + 1}: ${escapeHtml(sec.name)} (⚡ DIGITAL: ${ev.machineKey})</span>
                            <span>${formatMoney(ev.componentTotalCost)}</span>
                        </div>
                        <div class="text-[11px] text-slate-600 dark:text-slate-300">
                            ${sec.pages} หน้า • ${ev.printModeLabel} • ${escapeHtml(sec.paperName)} (${sec.factoryW}×${sec.factoryL}" → ${ev.pressW_in}×${ev.pressL_in}" • ${ev.pagesPerSheet} หน้า/แผ่น)
                        </div>
                        <div class="pl-2.5 border-l-2 border-teal-300 dark:border-teal-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                            <div class="flex justify-between"><span>1. ค่ากระดาษ (${ev.billableReams.toFixed(3)} รีม • ${formatInt(ev.totalPressSheets)} แผ่น):</span><span class="font-medium">${formatMoney(ev.totalPaperCost)}</span></div>
                            <div class="flex justify-between"><span>2. ค่าพิมพ์ DIGITAL (${formatInt(ev.totalPressSheets)} แผ่น × ${ev.clickFormulaText}):</span><span class="font-medium">${formatMoney(ev.totalPressCost)}</span></div>
                        </div>
                    </div>
                `);
                return;
            }
            const sp = ev.sigPlan;
            const sigDesc = [];
            if (sp.fullSignatures > 0) sigDesc.push(`${sp.fullSignatures} ยกเต็ม`);
            sp.partialSignatures.forEach(ps => sigDesc.push(`เศษ ${ps.pages} หน้า`));

            cardsHtml.push(`
                <div class="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 space-y-1.5">
                    <div class="flex justify-between font-bold text-emerald-900 dark:text-emerald-200 text-sm">
                        <span>▸ เนื้อใน #${i + 1}: ${escapeHtml(sec.name)} (${ev.machineKey})</span>
                        <span>${formatMoney(ev.componentTotalCost)}</span>
                    </div>
                    <div class="text-[11px] text-slate-600 dark:text-slate-300">
                        ${sec.pages} หน้า • ${sec.colors} สี • ${escapeHtml(sec.paperName)} (${sec.factoryW}×${sec.factoryL}" → ${ev.pressW_in}×${ev.pressL_in}" • ${sp.pagesPerFullSig} หน้า/ยก: ${sigDesc.join(' + ')})
                    </div>
                    <div class="pl-2.5 border-l-2 border-emerald-300 dark:border-emerald-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                        <div class="flex justify-between"><span>1. ค่ากระดาษ (${ev.billableReams.toFixed(2)} รีม • ${formatInt(ev.totalPressSheets)} แผ่น):</span><span class="font-medium">${formatMoney(ev.totalPaperCost)}</span></div>
                        <div class="flex justify-between"><span>2. ค่าเพลท (${ev.totalPlates} แผ่น × ฿${formatInt(ev.plateUnitPrice)}):</span><span class="font-medium">${formatMoney(ev.totalPlateCost)}</span></div>
                        <div class="flex justify-between"><span>3. ค่าพิมพ์ (${sp.totalFoldingSigsPerBook} ยก | Q=${formatInt(ev.billableQPerFullSig)}/ยก):</span><span class="font-medium">${formatMoney(ev.totalPressCost)}</span></div>
                        <div class="text-[10px] text-slate-500 dark:text-slate-400">└ ตั้ง ${formatMoney(ev.setupCost)} + วิ่ง ${formatMoney(ev.runningCost)} + หมึก ${formatMoney(ev.inkCost)}</div>
                    </div>
                </div>
            `);
        });

        const postItemRows = [];
        if (cat.postPress.costArtwork > 0) {
            postItemRows.push(`<div class="flex justify-between"><span>• ค่าออกแบบ / จัดอาร์ตเวิร์ค:</span><span class="font-medium">${formatMoney(cat.postPress.costArtwork)}</span></div>`);
        }
        if (cat.postPress.totalCoverCoatingCost > 0) {
            postItemRows.push(`<div class="flex justify-between"><span>• ค่าเคลือบปก (${escapeHtml(state.coverCoatingDetail || 'เคลือบปก')}):</span><span class="font-medium">${formatMoney(cat.postPress.totalCoverCoatingCost)}</span></div>`);
        }
        if (cat.postPress.totalFoldingCost > 0) {
            postItemRows.push(`<div class="flex justify-between"><span>• ค่าพับเนื้อใน (${result.totalFoldingSigsPerBook} ยก):</span><span class="font-medium">${formatMoney(cat.postPress.totalFoldingCost)}</span></div>`);
        }
        if (cat.postPress.totalBindingCost > 0) {
            postItemRows.push(`<div class="flex justify-between"><span>• ค่าเข้าเล่ม (${escapeHtml(bt.name)}):</span><span class="font-medium">${formatMoney(cat.postPress.totalBindingCost)}</span></div>`);
        }
        cat.postPress.customItems.forEach(ci => {
            if (ci.total > 0) {
                const u = ci.mode === 'unit' ? ` (${formatMoney(ci.price)} × ${formatInt(result.bookQty)})` : '';
                postItemRows.push(`<div class="flex justify-between"><span>• ${escapeHtml(ci.name)}${u}:</span><span class="font-medium">${formatMoney(ci.total)}</span></div>`);
            }
        });

        cardsHtml.push(`
            <div class="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/60 space-y-1.5">
                <div class="flex justify-between font-bold text-amber-900 dark:text-amber-200 text-sm">
                    <span>▸ 4. งานหลังพิมพ์ พับ & เข้าเล่ม</span>
                    <span>${formatMoney(cat.postPress.total)}</span>
                </div>
                ${postItemRows.length
                    ? `<div class="pl-2.5 border-l-2 border-amber-300 dark:border-amber-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">${postItemRows.join('')}</div>`
                    : `<div class="text-[11px] text-slate-400">ไม่มีค่าใช้จ่ายเพิ่มเติม</div>`}
            </div>
        `);

        const listEl = q('#bk_componentBreakdownList');
        if (listEl) listEl.innerHTML = cardsHtml.join('');

        // Pricing & Profit comparison
        const pr = result.pricing;
        const act = pr.active;
        const vatT = `${pr.vatRatePct}%`;
        const vatSel = q('#bk_vatMode');
        if (vatSel) {
            vatSel.options[0].textContent = 'ราคา No VAT';
            vatSel.options[1].textContent = `ราคา + VAT ${vatT}`;
            vatSel.options[2].textContent = `ราคาภาษีในตัว (VAT ${vatT})`;
        }

        setTxt('#bk_compMarginProfit', '+' + formatMoney(pr.margin.profitAmount));
        setTxt('#bk_compMarginWelfare', formatMoney(pr.margin.welfareAmount));
        setTxt('#bk_compMarginNet', formatMoney(pr.margin.netTotal));
        setTxt('#bk_compMarginUnit', `${formatMoney(pr.margin.unitNet)} / เล่ม`);

        setTxt('#bk_compMarkupProfit', '+' + formatMoney(pr.markup.profitAmount));
        setTxt('#bk_compMarkupWelfare', formatMoney(pr.markup.welfareAmount));
        setTxt('#bk_compMarkupNet', formatMoney(pr.markup.netTotal));
        setTxt('#bk_compMarkupUnit', `${formatMoney(pr.markup.unitNet)} / เล่ม`);

        setTxt('#bk_activeProfitBadge', act.label);
        setTxt('#bk_totalCostTop', formatMoney(pr.totalCost));
        setTxt('#bk_costPerBookTop', `เฉลี่ยเล่มละ ${formatMoney(pr.costPerUnit)}`);
        setTxt('#bk_grandTotalTop', formatMoney(act.netTotal));
        setTxt('#bk_pricePerBookTop', `เฉลี่ยเล่มละ ${formatMoney(act.unitNet)}`);

        setTxt('#bk_sumCost', formatMoney(pr.totalCost));
        setTxt('#bk_sumProfitLabel', `กำไรสุทธิ (${act.method === 'margin' ? 'Margin' : 'Markup'} ${pr.profitPct}%)`);
        setTxt('#bk_sumProfit', '+' + formatMoney(act.profitAmount));

        const welRow = q('#bk_sumWelfareRow');
        if (welRow) {
            welRow.classList.toggle('hidden', pr.welfarePct <= 0);
            setTxt('#bk_sumWelfareLabel', `เงินสวัสดิการลูกค้า (${pr.welfarePct}%)`);
            setTxt('#bk_sumWelfare', '+' + formatMoney(act.welfareAmount));
        }

        setTxt('#bk_sumPreVat', formatMoney(act.preVat));
        setTxt('#bk_sumVatLabel', pr.vatMode === 'inclusive' ? `VAT ${vatT} (รวมในราคาแล้ว)` : `VAT ${vatT}`);
        setTxt('#bk_sumVat', formatMoney(act.vatAmount));
    }

    _renderCanvasPreview(result, state) {
        const q = sel => this.mountEl.querySelector(sel);
        const tabsWrap = q('#bk_canvasTargetTabs');
        if (!tabsWrap) return;

        const targets = [];
        if (state.cover.enabled && result.coverResult?.eval?.jobCut) {
            targets.push({
                id: 'cover',
                label: 'ปกกางออก',
                layout: result.coverResult.eval.jobCut,
                pressW: result.coverResult.eval.pressW_in,
                pressL: result.coverResult.eval.pressL_in,
                machineName: result.coverResult.eval.machineName,
                unitLabel: 'ปก',
                isBookCover: true,
                spineCm: result.flatCover.spineCm
            });
        }
        (result.sectionResults || []).forEach((sr, i) => {
            if (sr.eval?.jobCut) {
                targets.push({
                    id: sr.section.id,
                    label: `เนื้อใน #${i + 1}`,
                    layout: sr.eval.jobCut,
                    pressW: sr.eval.pressW_in,
                    pressL: sr.eval.pressL_in,
                    machineName: sr.eval.machineName,
                    unitLabel: 'หน้า/ด้าน',
                    isBookCover: false,
                    spineCm: 0
                });
            }
        });

        if (!targets.length) return;
        const activeTarget = targets.find(t => t.id === state.activeCanvasTarget) || targets[0];

        tabsWrap.innerHTML = targets.map(t => `
            <button type="button" data-bk-canvas-tab="${escapeHtml(t.id)}"
                class="px-2.5 py-1 rounded-lg text-xs font-medium transition ${t.id === activeTarget.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'}">
                ${escapeHtml(t.label)}
            </button>
        `).join('');

        tabsWrap.querySelectorAll('[data-bk-canvas-tab]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onSelectCanvasTarget?.(btn.dataset.bkCanvasTab));
        });

        this.lastCanvasPayload = activeTarget;
        CanvasLayoutView.draw(q('#bk_bookCanvas'), activeTarget.layout, {
            isBookCover: activeTarget.isBookCover,
            spineCm: activeTarget.spineCm
        });

        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };
        setTxt('#bk_canvasDirTag', activeTarget.layout.rotated
            ? `สลับแนว 90° (${activeTarget.layout.count} ${activeTarget.unitLabel})`
            : `แนวปกติ 0° (${activeTarget.layout.count} ${activeTarget.unitLabel})`);
        setTxt('#bk_canvasCaption', `${activeTarget.label}: แผ่น ${activeTarget.pressW}×${activeTarget.pressL}" (${activeTarget.machineName})`);
        setTxt('#bk_canvasEffTag', `พื้นที่ใช้งาน ${activeTarget.layout.efficiencyPct.toFixed(1)}%`);

        const compBox = q('#bk_orientationCompareBox');
        if (compBox) {
            compBox.innerHTML = CanvasLayoutView.buildOrientationCompareHtml(activeTarget.layout, activeTarget.unitLabel);
        }
    }

    redrawCanvas() {
        const canvas = this.mountEl.querySelector('#bk_bookCanvas');
        if (canvas && this.lastCanvasPayload) {
            CanvasLayoutView.draw(canvas, this.lastCanvasPayload.layout, {
                isBookCover: this.lastCanvasPayload.isBookCover,
                spineCm: this.lastCanvasPayload.spineCm
            });
        }
    }
}
