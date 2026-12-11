/**
 * SheetView (MVC - View Layer)
 * Renders and updates the Offset Sheet Estimator tab without stealing input focus.
 */

import { CanvasLayoutView } from './CanvasLayoutView.js';
import { escapeHtml, formatBaht, formatMoney, formatInt } from '../utils/formatters.js';

export class SheetView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
        this.lastLayout = null;
    }

    bind(handlers) {
        this.handlers = handlers;
    }

    renderForm(state, config) {
        const jobPresets = config.paperSizes.jobSizePresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.jobSizePreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.jobSizePreset === 'custom' ? 'selected' : ''}>กำหนดขนาดเอง (Custom)</option>`;

        const factoryPresets = config.paperSizes.factoryPresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.factoryPaperPreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.factoryPaperPreset === 'custom' ? 'selected' : ''}>กำหนดขนาดเอง (นิ้ว)</option>`;

        const pressPresets = config.paperSizes.pressPresets
            .map(p => `<option value="${escapeHtml(p.value)}" ${state.pressPaperPreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`)
            .join('') + `<option value="custom" ${state.pressPaperPreset === 'custom' ? 'selected' : ''}>กำหนดขนาดแท่นพิมพ์เอง (นิ้ว)</option>`;

        this.mountEl.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- LEFT COLUMN: 7 Cols -->
            <div class="lg:col-span-7 space-y-6">

                <!-- SECTION 1: Job Spec -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-sm flex items-center justify-center">1</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">ข้อมูลชิ้นงานสำเร็จ & จำนวนผลิต</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">Sheet Spec</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ชื่องาน / รายละเอียดงานพิมพ์</label>
                            <input type="text" id="sh_jobTitle" value="${escapeHtml(state.jobTitle)}"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ขนาดมาตรฐาน (เลือกเพื่อกรอกเร็ว)</label>
                            <select id="sh_jobSizePreset"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                ${jobPresets}
                            </select>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสั่งผลิต (ชิ้น/แผ่น)</label>
                            <div class="relative">
                                <input type="number" id="sh_jobQty" value="${state.jobQty}" min="1" step="100"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 pr-12 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                <span class="absolute right-3.5 top-2.5 text-xs text-slate-500 dark:text-slate-400">ชิ้น</span>
                            </div>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความกว้างงานสำเร็จ (ซม.)</label>
                            <input type="number" id="sh_jobW" value="${state.jobW}" min="1" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความยาวงานสำเร็จ (ซม.)</label>
                            <input type="number" id="sh_jobL" value="${state.jobL}" min="1" step="0.1"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                        </div>

                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ระยะเผื่อตัดเจี๊ยน รวมทั้งสองด้าน (ซม.)</label>
                            <div class="flex flex-wrap items-center gap-3">
                                <input type="number" id="sh_bleedAllowance" value="${state.bleedAllowance}" min="0" max="3" step="0.1"
                                    class="w-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                <span class="text-xs text-slate-600 dark:text-slate-300">
                                    ขนาดรวมตัดตก: <strong id="sh_calcJobSizeText" class="text-blue-600 dark:text-blue-400">-</strong> (0.6 ซม. = 3 มม./ด้าน)
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- SECTION 2: Press, Colors & Machine Optimization -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center">2</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">เครื่องพิมพ์ สี & การกลับกระดาษ</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">Press & Optimizer</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">เลือกเครื่องพิมพ์ OFFSET</label>
                            <select id="sh_machineSelection"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </select>
                        </div>

                        <!-- Live Machine Comparison Pill Table -->
                        <div id="sh_machineCompareWrap" class="sm:col-span-2"></div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">รูปแบบการพิมพ์ด้าน</label>
                            <select id="sh_printSides"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                <option value="1" ${Number(state.printSides) === 1 ? 'selected' : ''}>พิมพ์หน้าเดียว (1 ด้าน)</option>
                                <option value="2" ${Number(state.printSides) === 2 ? 'selected' : ''}>พิมพ์ 2 หน้า (หน้า-หลัง)</option>
                            </select>
                        </div>

                        <div id="sh_turnMethodContainer">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">วิธีกลับกระดาษ (เมื่อพิมพ์ 2 หน้า)</label>
                            <select id="sh_turnMethod"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                <option value="workAndTurn" ${state.turnMethod === 'workAndTurn' ? 'selected' : ''}>กลับในตัว (Work & Turn) - เพลทชุดเดียว</option>
                                <option value="sheetwise" ${state.turnMethod === 'sheetwise' ? 'selected' : ''}>กลับนอก (Sheetwise) - แยกเพลทหน้า/หลัง</option>
                            </select>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสีด้านหน้า</label>
                            <select id="sh_colorsFront"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                ${[1, 2, 3, 4].map(c => `<option value="${c}" ${Number(state.colorsFront) === c ? 'selected' : ''}>${c} สี${c === 4 ? ' (CMYK)' : ''}</option>`).join('')}
                            </select>
                        </div>

                        <div id="sh_colorsBackContainer">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">จำนวนสีด้านหลัง</label>
                            <select id="sh_colorsBack"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                ${[1, 2, 3, 4].map(c => `<option value="${c}" ${Number(state.colorsBack) === c ? 'selected' : ''}>${c} สี${c === 4 ? ' (CMYK)' : ''}</option>`).join('')}
                            </select>
                            <p id="sh_backColorLockHint" class="hidden mt-1.5 text-[11px] text-indigo-600 dark:text-indigo-300"></p>
                        </div>

                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ความหนาแน่นสี (เรทค่าหมึกต่อ 1,000 รอบ)</label>
                            <select id="sh_inkLevelId"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </select>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">รูปแบบคำนวณค่าหมึก</label>
                                    <select id="sh_inkCalcMode"
                                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                        <option value="min" ${state.inkCalcMode === 'min' ? 'selected' : ''}>มีขั้นต่ำ + ต่อพัน (มาตรฐาน)</option>
                                        <option value="actual" ${state.inkCalcMode === 'actual' ? 'selected' : ''}>คิดตามจริง (ตามรอบพิมพ์จริง)</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">รูปแบบคำนวณค่าเดินเครื่อง</label>
                                    <select id="sh_runningCalcMode"
                                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                        <option value="min" ${state.runningCalcMode === 'min' ? 'selected' : ''}>มีขั้นต่ำ + ต่อพัน (มาตรฐาน)</option>
                                        <option value="actual" ${state.runningCalcMode === 'actual' ? 'selected' : ''}>คิดตามจริง (ตามรอบพิมพ์จริง)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div id="sh_manualPlateRow" class="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ชนิดและขนาดเพลท</label>
                                <select id="sh_plateId"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ราคาเพลทต่อแผ่น (บาท)</label>
                                <input type="number" id="sh_plateUnitPrice" value="250" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                        </div>
                    </div>

                    <div id="sh_calcAlertBox" class="hidden mt-4 space-y-2"></div>
                    <div id="sh_turnExplanationBox" class="mt-4 p-3.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/70 text-xs text-slate-700 dark:text-slate-200"></div>
                </section>

                <!-- SECTION 3: Paper & Waste -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-sm flex items-center justify-center">3</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">การคำนวณกระดาษ & เผื่อเสีย (Waste)</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">Paper & Cut</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="sm:col-span-2">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">เลือกกระดาษมาตรฐาน (ดึงราคา & ไซส์โรงงานอัตโนมัติ)</label>
                            <select id="sh_paperCatalogId"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </select>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ชื่อกระดาษ (แสดงในใบเสนอราคา)</label>
                            <input type="text" id="sh_paperName" value="${escapeHtml(state.paperName)}"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ราคากระดาษต่อรีม (500 แผ่นใหญ่)</label>
                            <div class="relative">
                                <input type="number" id="sh_paperReamPrice" value="${state.paperReamPrice}" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 pr-12 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                <span class="absolute right-3.5 top-2.5 text-xs text-slate-500 dark:text-slate-400">บาท</span>
                            </div>
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ขนาดกระดาษโรงงาน (นิ้ว)</label>
                            <select id="sh_factoryPaperPreset"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                ${factoryPresets}
                            </select>
                        </div>

                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">กว้างโรงงาน (นิ้ว)</label>
                                <input type="number" id="sh_factoryW" value="${state.factoryW}" min="5" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">ยาวโรงงาน (นิ้ว)</label>
                                <input type="number" id="sh_factoryL" value="${state.factoryL}" min="5" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                        </div>

                        <div id="sh_pressPresetWrap">
                            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">ขนาดตัดเข้าแท่นพิมพ์ (นิ้ว)</label>
                            <select id="sh_pressPaperPreset"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                ${pressPresets}
                            </select>
                        </div>

                        <div id="sh_pressDimsWrap" class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">กว้างเข้าแท่น (นิ้ว)</label>
                                <input type="number" id="sh_pressW" value="${state.pressW}" min="5" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">ยาวเข้าแท่น (นิ้ว)</label>
                                <input type="number" id="sh_pressL" value="${state.pressL}" min="5" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                        </div>

                        <!-- Gripper & Waste -->
                        <div class="sm:col-span-2 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3">
                            <div>
                                <label class="block text-xs font-medium text-rose-600 dark:text-rose-400 mb-1">หักกริปเปอร์ (ซม.)</label>
                                <input type="number" id="sh_gripperMarginCm" value="${state.gripperMarginCm}" min="0" max="3" step="0.1"
                                    class="w-full rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm font-semibold focus:ring-2 focus:ring-rose-500 focus:outline-none">
                                <select id="sh_gripperEdge"
                                    class="w-full mt-1.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2 py-1.5 text-[11px] focus:ring-2 focus:ring-rose-500 focus:outline-none">
                                    <option value="long" ${state.gripperEdge === 'long' ? 'selected' : ''}>ด้านยาวเข้ากริปเปอร์</option>
                                    <option value="short" ${state.gripperEdge === 'short' ? 'selected' : ''}>ด้านสั้นเข้ากริปเปอร์</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">เผื่อตั้งเครื่อง (แผ่น)</label>
                                <input type="number" id="sh_setupWasteSheets" value="180" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">เผื่อวิ่งพิมพ์ (%)</label>
                                <input type="number" id="sh_runningWastePct" value="3" min="0" step="0.5"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">เผื่อหลังพิมพ์ (แผ่น)</label>
                                <input type="number" id="sh_extraPostPressWaste" value="${state.extraPostPressWasteSheets}" min="0" step="10"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                            </div>
                            <div class="col-span-2 sm:col-span-1">
                                <label class="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">ปัดรีมสั่งซื้อ</label>
                                <select id="sh_reamRoundMode"
                                    class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                    <option value="exact" ${state.reamRoundMode === 'exact' ? 'selected' : ''}>ตามจริง (÷500)</option>
                                    <option value="half" ${state.reamRoundMode === 'half' ? 'selected' : ''}>ทีละ 0.5 รีม</option>
                                    <option value="full" ${state.reamRoundMode === 'full' ? 'selected' : ''}>เต็มรีมเสมอ</option>
                                </select>
                            </div>
                            <div id="sh_wasteHint" class="col-span-2 sm:col-span-5 text-[11px] text-slate-500 dark:text-slate-400"></div>
                        </div>
                    </div>

                    <!-- Live Layout Summary Banner -->
                    <div class="mt-4 p-4 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80">
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                            <div>
                                <div class="text-xs text-slate-600 dark:text-slate-300">ตัดเข้าแท่น/แผ่นใหญ่</div>
                                <div id="sh_statCutPerFactory" class="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">-</div>
                            </div>
                            <div>
                                <div class="text-xs text-slate-600 dark:text-slate-300">วางงาน/แผ่นพิมพ์</div>
                                <div id="sh_statJobsPerPress" class="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">-</div>
                            </div>
                            <div>
                                <div class="text-xs text-slate-600 dark:text-slate-300">แผ่นพิมพ์สุทธิ (+เผื่อเสีย)</div>
                                <div id="sh_statTotalPressSheets" class="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">-</div>
                            </div>
                            <div>
                                <div class="text-xs text-slate-600 dark:text-slate-300">กระดาษโรงงานที่ใช้</div>
                                <div id="sh_statReamsUsed" class="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">-</div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- SECTION 4: Post-Press & Artwork -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-sm flex items-center justify-center">4</span>
                            <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">งานหลังการพิมพ์ & ค่าอาร์ตเวิร์ค</h2>
                        </div>
                        <span class="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">Post-Press</span>
                    </div>

                    <div class="space-y-4">
                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100">1. ค่า Artwork / ออกแบบ</label>
                                <span class="text-xs text-slate-500 dark:text-slate-400">คิดราคาเป็นงานเหมา</span>
                            </div>
                            <div class="flex items-center space-x-2 sm:w-64">
                                <span class="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium">งานเหมา</span>
                                <div class="relative flex-1">
                                    <input type="number" id="sh_costArtwork" value="${state.costArtwork}" min="0" step="100"
                                        class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 pr-10 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                    <span class="absolute right-3 top-2 text-xs text-slate-500 dark:text-slate-400">บาท</span>
                                </div>
                            </div>
                        </div>

                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div class="flex-1">
                                    <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">2. ค่าเคลือบผิว (UV / ลามิเนต)</label>
                                    <input type="text" id="sh_coatingDetail" value="${escapeHtml(state.coatingDetail)}"
                                        class="w-full sm:w-64 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-2.5 py-1 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                </div>
                                <div class="flex items-center space-x-2 sm:w-72">
                                    <select id="sh_coatingMode"
                                        class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs font-medium">
                                        <option value="lump" ${state.coatingMode === 'lump' ? 'selected' : ''}>ราคาเหมา</option>
                                        <option value="unit" ${state.coatingMode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option>
                                    </select>
                                    <div class="relative flex-1">
                                        <input type="number" id="sh_costCoating" value="${state.costCoating}" min="0" step="0.5"
                                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 pr-10 text-sm font-semibold">
                                        <span class="absolute right-3 top-2 text-xs text-slate-500 dark:text-slate-400">บาท</span>
                                    </div>
                                </div>
                            </div>
                            <div id="sh_coatingSubTotalText" class="text-right text-xs text-slate-500 dark:text-slate-400 mt-1.5"></div>
                        </div>

                        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div class="flex-1">
                                    <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">3. ค่าพับ / ตัดเจี๊ยน</label>
                                    <input type="text" id="sh_foldingDetail" value="${escapeHtml(state.foldingDetail)}"
                                        class="w-full sm:w-64 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-2.5 py-1 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
                                </div>
                                <div class="flex items-center space-x-2 sm:w-72">
                                    <select id="sh_foldingMode"
                                        class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs font-medium">
                                        <option value="lump" ${state.foldingMode === 'lump' ? 'selected' : ''}>ราคาเหมา</option>
                                        <option value="unit" ${state.foldingMode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option>
                                    </select>
                                    <div class="relative flex-1">
                                        <input type="number" id="sh_costFolding" value="${state.costFolding}" min="0" step="0.5"
                                            class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 pr-10 text-sm font-semibold">
                                        <span class="absolute right-3 top-2 text-xs text-slate-500 dark:text-slate-400">บาท</span>
                                    </div>
                                </div>
                            </div>
                            <div id="sh_foldingSubTotalText" class="text-right text-xs text-slate-500 dark:text-slate-400 mt-1.5"></div>
                        </div>

                        <div class="pt-2">
                            <div class="flex items-center justify-between mb-2">
                                <label class="text-sm font-semibold text-slate-800 dark:text-slate-100">4. งานหลังพิมพ์อื่นๆ (ไดคัท, ปั๊มฟอยล์, Spot UV)</label>
                                <button type="button" id="sh_addCustomPostPressBtn"
                                    class="inline-flex items-center px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-sm transition">
                                    <i class="fa-solid fa-plus mr-1.5"></i> เพิ่มรายการ
                                </button>
                            </div>
                            <div id="sh_customPostPressList" class="space-y-2.5"></div>
                        </div>
                    </div>
                </section>

                <!-- SECTION 5: Profit & Welfare Rebate -->
                <section class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border-2 border-blue-200 dark:border-blue-800/80 p-5 sm:p-6">
                    <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                        <div class="flex items-center space-x-2.5">
                            <span class="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center">5</span>
                            <div>
                                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">การตั้งราคาขาย กำไร & สวัสดิการลูกค้า</h2>
                                <p class="text-xs text-slate-500 dark:text-slate-400">เปรียบเทียบ Margin vs Markup โดยสวัสดิการไม่กินเนื้อกำไร</p>
                            </div>
                        </div>
                        <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">Profit Strategy</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                        <div>
                            <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1.5">เปอร์เซ็นต์กำไรที่ต้องการ (%)</label>
                            <div class="flex items-center space-x-2">
                                <div class="relative w-32">
                                    <input type="number" id="sh_profitPct" value="${state.profitPct}" min="0" max="95" step="1"
                                        class="w-full rounded-xl border-2 border-blue-500 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-base font-extrabold text-blue-600 dark:text-blue-400 focus:outline-none">
                                    <span class="absolute right-3 top-2.5 text-sm font-bold text-slate-400">%</span>
                                </div>
                                <div class="flex flex-wrap gap-1">
                                    ${[20, 30, 35, 40, 50].map(p => `<button type="button" data-profit-quick="${p}" class="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium">${p}%</button>`).join('')}
                                </div>
                            </div>
                        </div>

                        <div>
                            <label class="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1.5">สวัสดิการลูกค้า (% จากยอดก่อน VAT)</label>
                            <div class="flex items-center space-x-2">
                                <div class="relative w-32">
                                    <input type="number" id="sh_welfarePct" value="${state.welfarePct}" min="0" max="70" step="1"
                                        class="w-full rounded-xl border border-purple-400 dark:border-purple-700 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-base font-bold text-purple-600 dark:text-purple-300 focus:outline-none">
                                    <span class="absolute right-3 top-2.5 text-sm font-bold text-slate-400">%</span>
                                </div>
                                <span class="text-[11px] text-slate-500 dark:text-slate-400">ใส่ 0 หากไม่มีสวัสดิการ</span>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div id="sh_cardMargin" class="cursor-pointer rounded-2xl p-4 border-2 transition relative">
                            <div class="flex items-center justify-between mb-2">
                                <span class="font-bold text-sm text-slate-900 dark:text-white">คิดแบบ Margin (กำไรจากยอดขาย)</span>
                                <span id="sh_badgeMargin" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">เลือกใช้อยู่</span>
                            </div>
                            <p class="text-xs text-slate-600 dark:text-slate-300 mb-2.5">
                                สูตร: <code class="bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded">ทุน ÷ (1 - %กำไร - %สวัสดิการ)</code>
                            </p>
                            <div class="space-y-1 text-xs border-t border-slate-200 dark:border-slate-700/80 pt-2">
                                <div class="flex justify-between"><span>กำไรสุทธิโรงพิมพ์:</span><span id="sh_compMarginProfit" class="font-bold text-emerald-600 dark:text-emerald-400">-</span></div>
                                <div class="flex justify-between"><span>เงินสวัสดิการลูกค้า:</span><span id="sh_compMarginWelfare" class="font-semibold text-purple-600 dark:text-purple-300">-</span></div>
                                <div class="flex justify-between"><span>ราคาขายก่อน VAT:</span><span id="sh_compMarginPreVat" class="font-semibold">-</span></div>
                                <div class="flex justify-between text-sm pt-1"><span class="font-bold">ราคาสุทธิ:</span><span id="sh_compMarginNet" class="font-extrabold text-blue-600 dark:text-blue-400">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยชิ้นละ:</span><span id="sh_compMarginUnit">-</span></div>
                            </div>
                        </div>

                        <div id="sh_cardMarkup" class="cursor-pointer rounded-2xl p-4 border-2 transition relative">
                            <div class="flex items-center justify-between mb-2">
                                <span class="font-bold text-sm text-slate-900 dark:text-white">คิดแบบ Markup (บวกเพิ่มจากทุน)</span>
                                <span id="sh_badgeMarkup" class="hidden text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">เลือกใช้อยู่</span>
                            </div>
                            <p class="text-xs text-slate-600 dark:text-slate-300 mb-2.5">
                                สูตร: <code class="bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded">ทุน×(1+%กำไร) ÷ (1-%สวัสดิการ)</code>
                            </p>
                            <div class="space-y-1 text-xs border-t border-slate-200 dark:border-slate-700/80 pt-2">
                                <div class="flex justify-between"><span>กำไรสุทธิโรงพิมพ์:</span><span id="sh_compMarkupProfit" class="font-bold text-emerald-600 dark:text-emerald-400">-</span></div>
                                <div class="flex justify-between"><span>เงินสวัสดิการลูกค้า:</span><span id="sh_compMarkupWelfare" class="font-semibold text-purple-600 dark:text-purple-300">-</span></div>
                                <div class="flex justify-between"><span>ราคาขายก่อน VAT:</span><span id="sh_compMarkupPreVat" class="font-semibold">-</span></div>
                                <div class="flex justify-between text-sm pt-1"><span class="font-bold">ราคาสุทธิ:</span><span id="sh_compMarkupNet" class="font-extrabold text-blue-600 dark:text-blue-400">-</span></div>
                                <div class="flex justify-between text-[11px] text-slate-500"><span>เฉลี่ยชิ้นละ:</span><span id="sh_compMarkupUnit">-</span></div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- RIGHT COLUMN: 5 Cols Sticky Summary & Canvas -->
            <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div class="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 p-5 sm:p-6 text-white">
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span id="sh_activeProfitBadge" class="text-xs font-medium px-2.5 py-1 rounded-full bg-white/20 text-white truncate">สรุปราคา</span>
                            <select id="sh_vatMode" class="rounded-lg border border-white/30 bg-white/15 text-white text-xs px-2 py-1 focus:outline-none">
                                <option value="none" class="text-slate-900" ${state.vatMode === 'none' ? 'selected' : ''}>ราคา No VAT</option>
                                <option value="add" class="text-slate-900" ${state.vatMode === 'add' ? 'selected' : ''}>ราคา + VAT</option>
                                <option value="inclusive" class="text-slate-900" ${state.vatMode === 'inclusive' ? 'selected' : ''}>ราคาภาษีในตัว</option>
                            </select>
                        </div>

                        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                            <div class="pr-3 border-r border-white/20">
                                <div class="text-xs text-blue-100 font-medium mb-1">รวมต้นทุนการผลิต</div>
                                <div id="sh_totalCostTop" class="text-xl sm:text-2xl font-extrabold text-white">฿0.00</div>
                                <div id="sh_costPerUnitTop" class="text-xs text-blue-100 mt-1">เฉลี่ยชิ้นละ ฿0.00</div>
                            </div>
                            <div class="text-right pl-1">
                                <div class="text-xs text-amber-200 font-semibold mb-1">ราคาเสนอขายสุทธิ</div>
                                <div id="sh_grandTotalTop" class="text-2xl sm:text-3xl font-extrabold text-white">฿0.00</div>
                                <div id="sh_pricePerUnitTop" class="text-xs text-blue-100 mt-1">เฉลี่ยชิ้นละ ฿0.00</div>
                            </div>
                        </div>
                    </div>

                    <div class="p-5 sm:p-6 space-y-4">
                        <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                            <span><i class="fa-solid fa-list-check text-blue-500 mr-2"></i>รายละเอียดต้นทุน</span>
                            <span id="sh_billableRunsBadge" class="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">-</span>
                        </h3>

                        <div class="space-y-3 text-sm">
                            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                                <div class="flex justify-between font-semibold">
                                    <span>1. ค่ากระดาษ (รวมเผื่อเสีย)</span>
                                    <span id="sh_costPaper">฿0.00</span>
                                </div>
                                <p id="sh_descPaper" class="text-xs text-slate-600 dark:text-slate-300 mt-1">-</p>
                            </div>

                            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                                <div class="flex justify-between font-semibold">
                                    <span>2. ค่าแม่พิมพ์ (Plate)</span>
                                    <span id="sh_costPlate">฿0.00</span>
                                </div>
                                <p id="sh_descPlate" class="text-xs text-slate-600 dark:text-slate-300 mt-1">-</p>
                            </div>

                            <div class="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/60 space-y-2">
                                <div class="flex justify-between font-bold text-blue-900 dark:text-blue-200">
                                    <span id="sh_pressTitle">3. ค่าพิมพ์ OFFSET รวม</span>
                                    <span id="sh_costPressTotal">฿0.00</span>
                                </div>
                                <div class="pl-3 border-l-2 border-blue-300 dark:border-blue-700 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                                    <div class="flex justify-between"><span>• ค่าตั้งเครื่อง (Setup):</span><span id="sh_costSetup">฿0.00</span></div>
                                    <div class="flex justify-between"><span>• ค่าเดินเครื่อง (Running):</span><span id="sh_costRunning">฿0.00</span></div>
                                    <div class="flex justify-between"><span>• ค่าหมึกพิมพ์ (Ink):</span><span id="sh_costInk">฿0.00</span></div>
                                </div>
                            </div>

                            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                                <div class="flex justify-between font-semibold">
                                    <span>4. งานหลังพิมพ์ & อาร์ตเวิร์ค</span>
                                    <span id="sh_costPostPress">฿0.00</span>
                                </div>
                                <p id="sh_descPostPress" class="text-xs text-slate-600 dark:text-slate-300 mt-1">-</p>
                            </div>
                        </div>

                        <div class="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                            <div class="flex justify-between text-slate-700 dark:text-slate-300">
                                <span>รวมต้นทุนการผลิต</span>
                                <span id="sh_sumCost" class="font-semibold text-slate-900 dark:text-white">฿0.00</span>
                            </div>
                            <div class="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span id="sh_sumProfitLabel">บวกกำไร</span>
                                <span id="sh_sumProfit" class="font-semibold">+฿0.00</span>
                            </div>
                            <div id="sh_sumWelfareRow" class="hidden flex justify-between text-purple-700 dark:text-purple-300 text-xs">
                                <span id="sh_sumWelfareLabel">เงินสวัสดิการลูกค้า</span>
                                <span id="sh_sumWelfare" class="font-semibold">+฿0.00</span>
                            </div>
                            <div class="flex justify-between font-semibold pt-1 border-t border-dashed border-slate-200 dark:border-slate-800">
                                <span id="sh_sumPreVatLabel">ราคาขายก่อน VAT</span>
                                <span id="sh_sumPreVat">฿0.00</span>
                            </div>
                            <div class="flex justify-between text-slate-600 dark:text-slate-400 text-xs">
                                <span id="sh_sumVatLabel">VAT</span>
                                <span id="sh_sumVat">฿0.00</span>
                            </div>
                            <div id="sh_vatHint" class="hidden text-[11px] leading-relaxed text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-2"></div>
                        </div>

                        <div class="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button type="button" id="sh_copyQuoteBtn" class="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-regular fa-copy"></i>
                                <span>คัดลอกสรุปส่งภายใน (LINE)</span>
                            </button>
                            <button type="button" id="sh_previewQuoteBtn" class="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center space-x-2 transition">
                                <i class="fa-solid fa-eye"></i>
                                <span>ดูข้อความสรุป</span>
                            </button>
                        </div>

                        <div id="sh_copyToast" class="hidden p-3 rounded-xl bg-emerald-600 text-white text-xs font-medium text-center shadow-md">
                            <i class="fa-solid fa-circle-check mr-1"></i> คัดลอกสรุปประเมินราคาภายในเรียบร้อยแล้ว!
                        </div>
                    </div>
                </div>

                <!-- Visual Sheet Cut Preview -->
                <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-border-all text-emerald-500 mr-1.5"></i> จำลองการวางชิ้นงานลงแผ่นพิมพ์
                        </h3>
                        <span id="sh_layoutDirTag" class="text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-medium">-</span>
                    </div>
                    <div class="w-full h-64 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        <canvas id="sh_sheetCanvas" class="w-full h-full"></canvas>
                    </div>
                    <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <span id="sh_canvasCaption">-</span>
                        <span id="sh_wastePctTag" class="font-medium text-slate-500 dark:text-slate-400">-</span>
                    </div>
                    <div id="sh_orientationCompareBox" class="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]"></div>
                </div>
            </div>
        </div>
        `;

        this.refreshConfigDropdowns(state, config);
        this.renderCustomPostPressList(state.customPostPressItems);
        this._bindDomEvents();
    }

    refreshConfigDropdowns(state, config) {
        // Machine select
        const machSel = this.mountEl.querySelector('#sh_machineSelection');
        if (machSel) {
            const autoOpt = `<option value="AUTO" ${state.machineSelection === 'AUTO' ? 'selected' : ''}>✨ เลือกเครื่องต้นทุนต่ำสุดอัตโนมัติ (Auto-Optimize)</option>`;
            const mOpts = config.machineOrder.map(k => {
                const m = config.machines[k];
                const setupText = m.isFourColorPress ? `ตั้งเหมา ${formatBaht(m.setupRate)}.-` : `ตั้ง ${formatBaht(m.setupRate)}/สี`;
                return `<option value="${escapeHtml(k)}" ${state.machineSelection === k ? 'selected' : ''}>${m.no}. ${escapeHtml(m.name)} | ${setupText} | วิ่ง ${formatBaht(m.runningRate)}/พัน | ขั้นต่ำ ${formatInt(m.minRuns)}</option>`;
            }).join('');
            machSel.innerHTML = autoOpt + mOpts;
        }

        // Ink select
        const inkSel = this.mountEl.querySelector('#sh_inkLevelId');
        if (inkSel) {
            inkSel.innerHTML = config.inkLevels.map((lv, i) =>
                `<option value="${escapeHtml(lv.id)}" ${state.inkLevelId === lv.id ? 'selected' : ''}>${i + 1}. ${escapeHtml(lv.name)} (${formatBaht(lv.rate)} บาท/พันรอบ)</option>`
            ).join('');
        }

        // Paper catalog select
        const paperSel = this.mountEl.querySelector('#sh_paperCatalogId');
        if (paperSel) {
            paperSel.innerHTML = config.paperCatalog.map(p =>
                `<option value="${escapeHtml(p.id)}" ${state.paperCatalogId === p.id ? 'selected' : ''}>${escapeHtml(p.name)} — ไซส์ ${p.factorySize}" — ฿${formatBaht(p.reamPrice)}/รีม</option>`
            ).join('') + `<option value="custom" ${state.paperCatalogId === 'custom' ? 'selected' : ''}>✎ กำหนดชนิด/ราคากระดาษเอง</option>`;
        }

        // Plate select (when manual machine is chosen)
        this._refreshPlateDropdown(state, config);
    }

    _refreshPlateDropdown(state, config) {
        const manualRow = this.mountEl.querySelector('#sh_manualPlateRow');
        const pressPresetWrap = this.mountEl.querySelector('#sh_pressPresetWrap');
        const pressDimsWrap = this.mountEl.querySelector('#sh_pressDimsWrap');
        const isAuto = state.machineSelection === 'AUTO' || !config.machines[state.machineSelection];

        if (manualRow) manualRow.classList.toggle('hidden', isAuto);
        if (pressPresetWrap) pressPresetWrap.classList.toggle('opacity-60', isAuto);
        if (pressDimsWrap) pressDimsWrap.classList.toggle('opacity-60', isAuto);

        const pPresetEl = this.mountEl.querySelector('#sh_pressPaperPreset');
        const pWEl = this.mountEl.querySelector('#sh_pressW');
        const pLEl = this.mountEl.querySelector('#sh_pressL');
        if (pPresetEl) pPresetEl.disabled = isAuto;
        if (pWEl) pWEl.disabled = isAuto;
        if (pLEl) pLEl.disabled = isAuto;

        if (!isAuto) {
            const machine = config.machines[state.machineSelection];
            const plateSel = this.mountEl.querySelector('#sh_plateId');
            const platePriceInput = this.mountEl.querySelector('#sh_plateUnitPrice');
            if (plateSel && machine) {
                plateSel.innerHTML = machine.plates.map(pl =>
                    `<option value="${escapeHtml(pl.id)}" ${state.plateId === pl.id ? 'selected' : ''}>${escapeHtml(pl.name)} - ${formatBaht(pl.price)} บาท</option>`
                ).join('');
                const cur = machine.plates.find(pl => pl.id === state.plateId) || machine.plates[0];
                if (cur && platePriceInput && state.plateUnitPriceManual === null) {
                    platePriceInput.value = cur.price;
                }
            }
        }
    }

    renderCustomPostPressList(items = []) {
        const container = this.mountEl.querySelector('#sh_customPostPressList');
        if (!container) return;

        if (!items.length) {
            container.innerHTML = `<div class="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">ยังไม่มีรายการเพิ่มเติม (คลิก "+ เพิ่มรายการ" เช่น ไดคัท, ปั๊มฟอยล์, Spot UV)</div>`;
            return;
        }

        container.innerHTML = items.map((item, idx) => `
            <div class="p-3 rounded-xl bg-amber-50/40 dark:bg-slate-800/60 border border-amber-200/80 dark:border-slate-700" data-pp-id="${escapeHtml(item.id)}">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div class="flex items-center space-x-2 flex-1">
                        <span class="text-xs font-bold text-amber-700 dark:text-amber-400">4.${idx + 1}</span>
                        <input type="text" data-pp-field="name" value="${escapeHtml(item.name)}"
                            class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                    </div>
                    <div class="flex items-center space-x-2 sm:w-80">
                        <select data-pp-field="mode" class="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                            <option value="lump" ${item.mode === 'lump' ? 'selected' : ''}>ราคาเหมา</option>
                            <option value="unit" ${item.mode === 'unit' ? 'selected' : ''}>ต่อชิ้น</option>
                        </select>
                        <div class="relative flex-1">
                            <input type="number" data-pp-field="price" value="${item.price}" min="0" step="0.5"
                                class="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 pr-8 text-sm font-semibold">
                            <span class="absolute right-2.5 top-1.5 text-xs text-slate-400">฿</span>
                        </div>
                        <button type="button" data-pp-remove="${escapeHtml(item.id)}" class="p-2 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>
                <div id="sh_customSubTotal_${escapeHtml(item.id)}" class="text-right text-[11px] text-slate-500 dark:text-slate-400 mt-1"></div>
            </div>
        `).join('');

        container.querySelectorAll('[data-pp-field]').forEach(el => {
            const id = el.closest('[data-pp-id]').dataset.ppId;
            const field = el.dataset.ppField;
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
                this.handlers.onUpdateCustomPostPress?.(id, field, el.value);
            });
        });
        container.querySelectorAll('[data-pp-remove]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onRemoveCustomPostPress?.(btn.dataset.ppRemove));
        });
    }

    _bindDomEvents() {
        const q = sel => this.mountEl.querySelector(sel);
        const bindInput = (sel, field, isNum = false, extraCb = null) => {
            const el = q(sel);
            if (!el) return;
            const evt = el.tagName === 'SELECT' ? 'change' : 'input';
            el.addEventListener(evt, () => {
                const val = isNum ? Number(el.value) : el.value;
                this.handlers.onFieldChange?.(field, val);
                extraCb?.(val);
            });
        };

        bindInput('#sh_jobTitle', 'jobTitle');
        bindInput('#sh_jobQty', 'jobQty', true);
        bindInput('#sh_bleedAllowance', 'bleedAllowance', true);

        q('#sh_jobSizePreset')?.addEventListener('change', e => this.handlers.onJobPresetChange?.(e.target.value));
        q('#sh_jobW')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobW', Number(e.target.value)));
        q('#sh_jobL')?.addEventListener('input', e => this.handlers.onJobDimChange?.('jobL', Number(e.target.value)));

        q('#sh_machineSelection')?.addEventListener('change', e => this.handlers.onMachineChange?.(e.target.value));
        bindInput('#sh_printSides', 'printSides', true);
        bindInput('#sh_turnMethod', 'turnMethod');
        bindInput('#sh_colorsFront', 'colorsFront', true);
        bindInput('#sh_colorsBack', 'colorsBack', true);
        bindInput('#sh_inkLevelId', 'inkLevelId');
        bindInput('#sh_inkCalcMode', 'inkCalcMode');
        bindInput('#sh_runningCalcMode', 'runningCalcMode');

        q('#sh_plateId')?.addEventListener('change', e => this.handlers.onPlateChange?.(e.target.value));
        q('#sh_plateUnitPrice')?.addEventListener('input', e => this.handlers.onFieldChange?.('plateUnitPriceManual', Number(e.target.value)));

        q('#sh_paperCatalogId')?.addEventListener('change', e => this.handlers.onPaperCatalogChange?.(e.target.value));
        q('#sh_paperName')?.addEventListener('input', e => {
            this.handlers.onFieldChange?.('paperCatalogId', 'custom');
            this.handlers.onFieldChange?.('paperName', e.target.value);
        });
        q('#sh_paperReamPrice')?.addEventListener('input', e => {
            this.handlers.onFieldChange?.('paperCatalogId', 'custom');
            this.handlers.onFieldChange?.('paperReamPrice', Number(e.target.value));
        });

        q('#sh_factoryPaperPreset')?.addEventListener('change', e => this.handlers.onFactoryPresetChange?.(e.target.value));
        q('#sh_factoryW')?.addEventListener('input', e => this.handlers.onFactoryDimChange?.('factoryW', Number(e.target.value)));
        q('#sh_factoryL')?.addEventListener('input', e => this.handlers.onFactoryDimChange?.('factoryL', Number(e.target.value)));

        q('#sh_pressPaperPreset')?.addEventListener('change', e => this.handlers.onPressPresetChange?.(e.target.value));
        q('#sh_pressW')?.addEventListener('input', e => this.handlers.onPressDimChange?.('pressW', Number(e.target.value)));
        q('#sh_pressL')?.addEventListener('input', e => this.handlers.onPressDimChange?.('pressL', Number(e.target.value)));

        bindInput('#sh_gripperMarginCm', 'gripperMarginCm', true);
        bindInput('#sh_gripperEdge', 'gripperEdge');
        q('#sh_setupWasteSheets')?.addEventListener('input', e => this.handlers.onFieldChange?.('setupWasteManual', Number(e.target.value)));
        q('#sh_runningWastePct')?.addEventListener('input', e => this.handlers.onFieldChange?.('runningWastePctManual', Number(e.target.value)));
        bindInput('#sh_extraPostPressWaste', 'extraPostPressWasteSheets', true);
        bindInput('#sh_reamRoundMode', 'reamRoundMode');

        bindInput('#sh_costArtwork', 'costArtwork', true);
        bindInput('#sh_coatingDetail', 'coatingDetail');
        bindInput('#sh_coatingMode', 'coatingMode');
        bindInput('#sh_costCoating', 'costCoating', true);
        bindInput('#sh_foldingDetail', 'foldingDetail');
        bindInput('#sh_foldingMode', 'foldingMode');
        bindInput('#sh_costFolding', 'costFolding', true);

        q('#sh_addCustomPostPressBtn')?.addEventListener('click', () => this.handlers.onAddCustomPostPress?.());

        bindInput('#sh_profitPct', 'profitPct', true);
        bindInput('#sh_welfarePct', 'welfarePct', true);
        bindInput('#sh_vatMode', 'vatMode');

        this.mountEl.querySelectorAll('[data-profit-quick]').forEach(btn => {
            btn.addEventListener('click', () => {
                const pct = Number(btn.dataset.profitQuick);
                const inp = q('#sh_profitPct');
                if (inp) inp.value = pct;
                this.handlers.onFieldChange?.('profitPct', pct);
            });
        });

        q('#sh_cardMargin')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'margin'));
        q('#sh_cardMarkup')?.addEventListener('click', () => this.handlers.onFieldChange?.('profitMethod', 'markup'));

        q('#sh_copyQuoteBtn')?.addEventListener('click', () => {
            this.handlers.onCopyQuote?.(q('#sh_copyToast'));
        });
        q('#sh_previewQuoteBtn')?.addEventListener('click', () => {
            this.handlers.onPreviewQuote?.();
        });
    }

    updateDisplay(result, state, config) {
        const q = sel => this.mountEl.querySelector(sel);
        const setTxt = (sel, txt) => { const el = q(sel); if (el) el.textContent = txt; };

        setTxt('#sh_calcJobSizeText', `${result.effJobW_cm} x ${result.effJobL_cm} ซม.`);

        // Sides & Work & Turn UI locks
        const isTwoSides = Number(state.printSides) === 2;
        q('#sh_turnMethodContainer')?.classList.toggle('opacity-50', !isTwoSides);
        q('#sh_turnMethodContainer')?.classList.toggle('pointer-events-none', !isTwoSides);
        q('#sh_colorsBackContainer')?.classList.toggle('opacity-50', !isTwoSides);
        q('#sh_colorsBackContainer')?.classList.toggle('pointer-events-none', !isTwoSides);

        const lockBack = isTwoSides && state.turnMethod === 'workAndTurn';
        const backSel = q('#sh_colorsBack');
        const lockHint = q('#sh_backColorLockHint');
        if (backSel) {
            if (lockBack) backSel.value = String(state.colorsFront);
            backSel.disabled = lockBack;
            backSel.classList.toggle('opacity-60', lockBack);
        }
        if (lockHint) {
            lockHint.classList.toggle('hidden', !lockBack);
            lockHint.textContent = lockBack ? 'กลับในตัวใช้เพลทชุดเดียว ล็อกสีหลัง = สีหน้า' : '';
        }

        this._refreshPlateDropdown(state, config);

        // Render Machine Optimization Comparison Table
        this._renderMachineComparison(result.optimization, result.pressEval, state.machineSelection);

        // Alerts
        const alertBox = q('#sh_calcAlertBox');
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

        // Profit cards visual active border
        const isMargin = state.profitMethod !== 'markup';
        const activeCls = 'cursor-pointer rounded-2xl p-4 border-2 transition relative border-blue-600 bg-blue-50/50 dark:bg-blue-950/40';
        const idleCls = 'cursor-pointer rounded-2xl p-4 border-2 transition relative border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:border-blue-400';
        if (q('#sh_cardMargin')) q('#sh_cardMargin').className = isMargin ? activeCls : idleCls;
        if (q('#sh_cardMarkup')) q('#sh_cardMarkup').className = !isMargin ? activeCls : idleCls;
        q('#sh_badgeMargin')?.classList.toggle('hidden', !isMargin);
        q('#sh_badgeMarkup')?.classList.toggle('hidden', isMargin);

        // Draw canvas even if invalid (to show "too large" message)
        const pe = result.pressEval;
        if (pe?.jobCut) {
            this.lastLayout = pe.jobCut;
            CanvasLayoutView.draw(q('#sh_sheetCanvas'), pe.jobCut);
            setTxt('#sh_layoutDirTag', pe.jobCut.rotated ? `สลับแนว 90° (${pe.jobCut.count} ชิ้น/แผ่น)` : `แนวปกติ 0° (${pe.jobCut.count} ชิ้น/แผ่น)`);
            setTxt('#sh_canvasCaption', `แผ่นพิมพ์ ${pe.pressW_in} × ${pe.pressL_in} นิ้ว (${pe.machineName}) ลงได้ ${pe.jobCut.count} ชิ้น`);
            setTxt('#sh_wastePctTag', `พื้นที่ใช้งาน ${pe.jobCut.efficiencyPct.toFixed(1)}%`);
            const compBox = q('#sh_orientationCompareBox');
            if (compBox) compBox.innerHTML = CanvasLayoutView.buildOrientationCompareHtml(pe.jobCut, 'ชิ้น');
        }

        if (!result.valid) {
            ['#sh_statCutPerFactory', '#sh_statJobsPerPress', '#sh_statTotalPressSheets', '#sh_statReamsUsed',
             '#sh_totalCostTop', '#sh_costPerUnitTop', '#sh_grandTotalTop', '#sh_pricePerUnitTop',
             '#sh_costPaper', '#sh_costPlate', '#sh_costPressTotal', '#sh_costPostPress',
             '#sh_sumCost', '#sh_sumProfit', '#sh_sumPreVat', '#sh_sumVat'
            ].forEach(sel => setTxt(sel, '—'));
            const turnBox = q('#sh_turnExplanationBox');
            if (turnBox) turnBox.innerHTML = 'ยังคำนวณราคาไม่ได้ — กรุณาตรวจสอบข้อความแจ้งเตือนด้านบน';
            return;
        }

        // Sync auto press dimensions & auto waste inputs when not manually edited
        if (result.isAutoMachine) {
            const pWEl = q('#sh_pressW');
            const pLEl = q('#sh_pressL');
            if (pWEl) pWEl.value = pe.pressW_in;
            if (pLEl) pLEl.value = pe.pressL_in;
        }
        if (state.setupWasteManual === null && q('#sh_setupWasteSheets')) {
            q('#sh_setupWasteSheets').value = pe.setupWasteSheets;
        }
        if (state.runningWastePctManual === null && q('#sh_runningWastePct')) {
            q('#sh_runningWastePct').value = pe.runningWastePct;
        }

        setTxt('#sh_wasteHint',
            (state.setupWasteManual !== null || state.runningWastePctManual !== null)
                ? `✎ กำหนดค่าเผื่อเอง (ค่ามาตรฐานเครื่องนี้ = ${formatInt(pe.autoSetupWaste.sheets)} แผ่น: ${pe.autoSetupWaste.text})`
                : `ค่าเผื่อตั้งเครื่องอัตโนมัติ (${pe.machineName}): ${pe.autoSetupWaste.text} = ${formatInt(pe.autoSetupWaste.sheets)} แผ่น`
        );

        // Turn explanation
        const turnBox = q('#sh_turnExplanationBox');
        if (turnBox) {
            const modeDesc = Number(state.printSides) === 1
                ? `พิมพ์หน้าเดียว (${pe.colorsFront} สี)`
                : (pe.isWorkAndTurn ? `พิมพ์ 2 หน้า - กลับในตัว (Work & Turn)` : `พิมพ์ 2 หน้า - กลับนอก (Sheetwise)`);
            turnBox.innerHTML = `<strong>${escapeHtml(pe.machineName)} • ${modeDesc}:</strong> ใช้เพลท ${pe.totalPlates} แผ่น (${escapeHtml(pe.selectedPlate.name)}) | รอบพิมพ์จริง ${formatInt(pe.actualRuns)} รอบ (ขั้นต่ำเครื่อง ${formatInt(pe.minRuns)} -> คิด Q = ${formatInt(pe.billableQ)} รอบ)`;
        }

        // Layout stats
        setTxt('#sh_statCutPerFactory', `${pe.pressPerFactory} แผ่น`);
        setTxt('#sh_statJobsPerPress', `${pe.jobsPerPress} ชิ้น`);
        setTxt('#sh_statTotalPressSheets', `${formatInt(pe.totalPressSheets)} แผ่น`);
        setTxt('#sh_statReamsUsed', `${pe.billableReams.toFixed(2)} รีม`);

        // Post-press subtexts
        const pp = result.postPress;
        setTxt('#sh_coatingSubTotalText', state.coatingMode === 'unit'
            ? `ต่อชิ้น (${formatMoney(pp.coatingRate)} × ${formatInt(state.jobQty)}) = ${formatMoney(pp.totalCoatingCost)}`
            : `ราคาเหมา = ${formatMoney(pp.totalCoatingCost)}`);
        setTxt('#sh_foldingSubTotalText', state.foldingMode === 'unit'
            ? `ต่อชิ้น (${formatMoney(pp.foldingRate)} × ${formatInt(state.jobQty)}) = ${formatMoney(pp.totalFoldingCost)}`
            : `ราคาเหมา = ${formatMoney(pp.totalFoldingCost)}`);
        pp.customItems.forEach(item => {
            setTxt(`#sh_customSubTotal_${item.id}`, item.mode === 'unit'
                ? `ต่อชิ้น (${formatMoney(item.price)} × ${formatInt(state.jobQty)}) = ${formatMoney(item.total)}`
                : `ราคาเหมา = ${formatMoney(item.total)}`);
        });

        // Profit comparison cards
        const pr = result.pricing;
        setTxt('#sh_compMarginProfit', '+' + formatMoney(pr.margin.profitAmount));
        setTxt('#sh_compMarginWelfare', formatMoney(pr.margin.welfareAmount));
        setTxt('#sh_compMarginPreVat', formatMoney(pr.margin.preVat));
        setTxt('#sh_compMarginNet', formatMoney(pr.margin.netTotal));
        setTxt('#sh_compMarginUnit', `${formatMoney(pr.margin.unitNet)} / ชิ้น`);

        setTxt('#sh_compMarkupProfit', '+' + formatMoney(pr.markup.profitAmount));
        setTxt('#sh_compMarkupWelfare', formatMoney(pr.markup.welfareAmount));
        setTxt('#sh_compMarkupPreVat', formatMoney(pr.markup.preVat));
        setTxt('#sh_compMarkupNet', formatMoney(pr.markup.netTotal));
        setTxt('#sh_compMarkupUnit', `${formatMoney(pr.markup.unitNet)} / ชิ้น`);

        // Right summary card
        const act = pr.active;
        const vatT = `${pr.vatRatePct}%`;
        const vatSel = q('#sh_vatMode');
        if (vatSel) {
            vatSel.options[0].textContent = 'ราคา No VAT';
            vatSel.options[1].textContent = `ราคา + VAT ${vatT}`;
            vatSel.options[2].textContent = `ราคาภาษีในตัว (VAT ${vatT})`;
        }

        setTxt('#sh_activeProfitBadge', `${act.label}`);
        setTxt('#sh_totalCostTop', formatMoney(pr.totalCost));
        setTxt('#sh_costPerUnitTop', `เฉลี่ยชิ้นละ ${formatMoney(pr.costPerUnit)}`);
        setTxt('#sh_grandTotalTop', formatMoney(act.netTotal));
        setTxt('#sh_pricePerUnitTop', `เฉลี่ยชิ้นละ ${formatMoney(act.unitNet)}`);

        setTxt('#sh_billableRunsBadge', `Q = ${formatInt(pe.billableQ)} รอบ`);
        setTxt('#sh_costPaper', formatMoney(pe.totalPaperCost));
        setTxt('#sh_descPaper', `พิมพ์จริง ${formatInt(pe.netPressSheets)} + เผื่อเสีย ${formatInt(pe.totalWasteSheets)} = ${formatInt(pe.totalPressSheets)} แผ่น (${pe.billableReams.toFixed(2)} รีม @ ฿${formatBaht(state.paperReamPrice)})`);

        setTxt('#sh_costPlate', formatMoney(pe.totalPlateCost));
        setTxt('#sh_descPlate', `${escapeHtml(pe.selectedPlate.name)} จำนวน ${pe.totalPlates} แผ่น × ฿${formatBaht(pe.plateUnitPrice)}`);

        setTxt('#sh_pressTitle', `3. ค่าพิมพ์ (${pe.machineKey})`);
        setTxt('#sh_costPressTotal', formatMoney(pe.totalPressCost));
        setTxt('#sh_costSetup', formatMoney(pe.setupCost));
        setTxt('#sh_costRunning', formatMoney(pe.runningCost));
        setTxt('#sh_costInk', formatMoney(pe.inkCost));

        setTxt('#sh_costPostPress', formatMoney(pp.totalPostPressCost));
        const ppParts = [
            `Artwork ${formatMoney(pp.costArtwork)}`,
            `เคลือบ ${formatMoney(pp.totalCoatingCost)}`,
            `พับ/ตัด ${formatMoney(pp.totalFoldingCost)}`,
            ...pp.customItems.filter(i => i.total > 0).map(i => `${i.name} ${formatMoney(i.total)}`)
        ];
        setTxt('#sh_descPostPress', ppParts.join(' + '));

        setTxt('#sh_sumCost', formatMoney(pr.totalCost));
        setTxt('#sh_sumProfitLabel', `กำไรสุทธิโรงพิมพ์ (${act.method === 'margin' ? 'Margin' : 'Markup'} ${pr.profitPct}%)`);
        setTxt('#sh_sumProfit', '+' + formatMoney(act.profitAmount));

        const welRow = q('#sh_sumWelfareRow');
        if (welRow) {
            welRow.classList.toggle('hidden', pr.welfarePct <= 0);
            setTxt('#sh_sumWelfareLabel', `เงินสวัสดิการลูกค้า (${pr.welfarePct}% ของก่อน VAT)`);
            setTxt('#sh_sumWelfare', '+' + formatMoney(act.welfareAmount));
        }

        setTxt('#sh_sumPreVatLabel', pr.vatMode === 'inclusive' ? 'ยอดก่อน VAT (ถอดจากราคารวม)' : 'ราคาขายก่อน VAT');
        setTxt('#sh_sumPreVat', formatMoney(act.preVat));
        setTxt('#sh_sumVatLabel', pr.vatMode === 'inclusive' ? `VAT ${vatT} (รวมอยู่ในราคาขายแล้ว)` : `ภาษีมูลค่าเพิ่ม (VAT ${vatT})`);
        setTxt('#sh_sumVat', formatMoney(act.vatAmount));

        const vatHint = q('#sh_vatHint');
        if (vatHint) {
            if (pr.vatMode === 'inclusive') {
                vatHint.classList.remove('hidden');
                vatHint.textContent = act.profitReducedByVat
                    ? `โหมดถอด VAT จากราคาตั้งขาย: กำไรจริงหลังหัก VAT เหลือ ${formatMoney(act.profitAmount)}`
                    : `โหมดราคาภาษีในตัว (รักษากำไร): ยอดบิลรวม ${formatMoney(act.netTotal)} เมื่อถอด VAT ${vatT} จะเหลือยอดก่อน VAT ${formatMoney(act.preVat)} กำไรและสวัสดิการอยู่ครบ`;
            } else {
                vatHint.classList.add('hidden');
            }
        }
    }

    _renderMachineComparison(optimization, activeEval, currentSelection) {
        const wrap = this.mountEl.querySelector('#sh_machineCompareWrap');
        if (!wrap || !optimization?.rankings) return;

        const rows = optimization.rankings.map((r, idx) => {
            if (!r.valid) {
                return `
                <div class="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-100/70 dark:bg-slate-800/40 text-[11px] text-slate-400">
                    <span>${escapeHtml(r.machineName)}</span>
                    <span>✕ ${escapeHtml(r.reason)}</span>
                </div>`;
            }
            const isBest = idx === 0;
            const isChosen = activeEval?.machineKey === r.machineKey;
            return `
                <div data-pick-machine="${escapeHtml(r.machineKey)}"
                    class="cursor-pointer flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition ${isChosen ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 font-semibold' : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300'}">
                    <div class="flex items-center space-x-2">
                        ${isBest ? `<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">คุ้มสุด #1</span>` : `<span class="text-[11px] text-slate-400">#${idx + 1}</span>`}
                        <span>${escapeHtml(r.machineName)}</span>
                        <span class="text-[11px] text-slate-500">(${r.pressW_in}×${r.pressL_in}" • ${r.jobsPerPress} ชิ้น/แผ่น)</span>
                    </div>
                    <div class="flex items-center space-x-2">
                        <span class="text-[11px] text-slate-500 hidden sm:inline">กระดาษ ${formatMoney(r.totalPaperCost)} + เพลท ${formatMoney(r.totalPlateCost)} + พิมพ์ ${formatMoney(r.totalPressCost)} =</span>
                        <span class="${isBest ? 'text-emerald-700 dark:text-emerald-300 font-bold' : ''}">${formatMoney(r.componentTotalCost)}</span>
                        ${isChosen ? `<i class="fa-solid fa-circle-check text-indigo-600 dark:text-indigo-400"></i>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        wrap.innerHTML = `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div class="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span><i class="fa-solid fa-ranking-star text-amber-500 mr-1"></i>เปรียบเทียบต้นทุนเครื่องพิมพ์อัตโนมัติ (กระดาษ+เพลท+ค่าพิมพ์)</span>
                    <span>${currentSelection === 'AUTO' ? 'โหมดเลือกคุ้มสุดอัตโนมัติ' : 'คลิกเพื่อสลับเครื่อง'}</span>
                </div>
                ${rows}
            </div>
        `;

        wrap.querySelectorAll('[data-pick-machine]').forEach(el => {
            el.addEventListener('click', () => {
                const key = el.dataset.pickMachine;
                const sel = this.mountEl.querySelector('#sh_machineSelection');
                if (sel) sel.value = key;
                this.handlers.onMachineChange?.(key);
            });
        });
    }

    redrawCanvas() {
        const canvas = this.mountEl.querySelector('#sh_sheetCanvas');
        if (canvas && this.lastLayout) {
            CanvasLayoutView.draw(canvas, this.lastLayout);
        }
    }
}
