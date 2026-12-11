/**
 * NavbarView (MVC - View Layer)
 * 2-Tier Mode Navigation (Option B):
 *   Tier 1: [ระบบ OFFSET] | [ระบบ DIGITAL] | [ตั้งค่าระบบ (Config JSON)]
 *   Tier 2: [งานพิมพ์แบบแผ่น (Sheet)] | [งานพิมพ์แบบเล่ม (Book)]
 */

export class NavbarView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
    }

    bind(handlers) {
        this.handlers = handlers;
    }

    render(activeTab = 'offset_sheet', isDark = false) {
        const isOffset = activeTab === 'offset_sheet' || activeTab === 'offset_book';
        const isDigital = activeTab === 'digital_sheet' || activeTab === 'digital_book';
        const isSettings = activeTab === 'settings';
        const isSheetSub = activeTab === 'offset_sheet' || activeTab === 'digital_sheet';
        const isBookSub = activeTab === 'offset_book' || activeTab === 'digital_book';

        const tier1Base = 'px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition flex items-center space-x-1.5 ';
        const tier1OffsetOn = 'bg-blue-600 text-white shadow';
        const tier1DigitalOn = 'bg-teal-600 text-white shadow';
        const tier1SettingsOn = 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow';
        const tierOff = 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';

        const tier2Base = 'px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition flex items-center space-x-1.5 ';
        const tier2On = isDigital
            ? 'bg-teal-600 text-white shadow-sm'
            : 'bg-blue-600 text-white shadow-sm';

        let presetButtonsHtml = '';
        if (activeTab === 'offset_sheet') {
            presetButtonsHtml = `
                <button data-action="preset" data-preset="flyerA4" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-bolt text-amber-500 mr-1.5"></i> ตัวอย่าง: ใบปลิว A4
                </button>
                <button data-action="preset" data-preset="posterA2" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-bolt text-emerald-500 mr-1.5"></i> ตัวอย่าง: โปสเตอร์ A2
                </button>`;
        } else if (activeTab === 'offset_book') {
            presetButtonsHtml = `
                <button data-action="preset" data-preset="magazineA4" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-book-open text-amber-500 mr-1.5"></i> ตัวอย่าง: วารสาร A4
                </button>
                <button data-action="preset" data-preset="pocketBook2Sec" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-book text-indigo-500 mr-1.5"></i> ตัวอย่าง: พ็อกเก็ตบุ๊ค A5 (2 เนื้อใน)
                </button>`;
        } else if (activeTab === 'digital_sheet') {
            presetButtonsHtml = `
                <button data-action="preset" data-preset="namecard" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-id-card text-teal-500 mr-1.5"></i> ตัวอย่าง: นามบัตร 500 ใบ
                </button>
                <button data-action="preset" data-preset="flyerA4Digital" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-bolt text-amber-500 mr-1.5"></i> ตัวอย่าง: ใบปลิว A4 ด่วน
                </button>`;
        } else if (activeTab === 'digital_book') {
            presetButtonsHtml = `
                <button data-action="preset" data-preset="manualA4" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-book text-teal-500 mr-1.5"></i> ตัวอย่าง: คู่มือ A4 สันเกลียว
                </button>
                <button data-action="preset" data-preset="onDemandA5" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
                    <i class="fa-solid fa-book-open text-indigo-500 mr-1.5"></i> ตัวอย่าง: พ็อกเก็ตบุ๊ค 150 เล่ม
                </button>`;
        }

        const sheetTarget = isDigital ? 'digital_sheet' : 'offset_sheet';
        const bookTarget = isDigital ? 'digital_book' : 'offset_book';

        this.mountEl.innerHTML = `
            <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-sm">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 rounded-xl ${isDigital ? 'bg-gradient-to-br from-teal-500 to-emerald-600' : 'bg-gradient-to-br from-blue-600 to-indigo-600'} flex items-center justify-center text-white shadow-md transition-colors">
                            <i class="fa-solid ${isDigital ? 'fa-bolt' : 'fa-print'} text-lg"></i>
                        </div>
                        <div>
                            <h1 class="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-tight">
                                OFFSET Print By TJ Print
                            </h1>
                            <p class="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                                ระบบประเมินราคาสิ่งพิมพ์ครบวงจร (OFFSET & DIGITAL — แบบแผ่น & แบบเล่ม)
                            </p>
                        </div>
                    </div>

                    <div class="flex items-center space-x-2 sm:space-x-3">
                        ${presetButtonsHtml}
                        ${!isSettings ? `
                        <button data-action="reset-current" class="p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition" title="รีเซ็ตฟอร์มปัจจุบัน">
                            <i class="fa-solid fa-rotate-right sm:mr-1"></i> <span class="hidden sm:inline">รีเซ็ต</span>
                        </button>` : ''}
                        <button data-action="toggle-theme" class="flex items-center space-x-2 px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-amber-300 hover:bg-slate-300 dark:hover:bg-slate-700 font-medium text-xs sm:text-sm transition shadow-inner">
                            <i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}"></i>
                            <span class="hidden sm:inline text-slate-800 dark:text-slate-100">${isDark ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
                        </button>
                    </div>
                </div>
            </header>

            <!-- 2-Tier Navigation Bar (Option B) -->
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <!-- Tier 1: Primary Mode -->
                    <div class="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                        <button data-action="switch-tab" data-tab="${isBookSub ? 'offset_book' : 'offset_sheet'}" class="${tier1Base + (isOffset ? tier1OffsetOn : tierOff)}">
                            <i class="fa-solid fa-print"></i>
                            <span>ระบบ OFFSET</span>
                        </button>
                        <button data-action="switch-tab" data-tab="${isBookSub ? 'digital_book' : 'digital_sheet'}" class="${tier1Base + (isDigital ? tier1DigitalOn : tierOff)}">
                            <i class="fa-solid fa-bolt"></i>
                            <span>ระบบ DIGITAL</span>
                        </button>
                        <button data-action="switch-tab" data-tab="settings" class="${tier1Base + (isSettings ? tier1SettingsOn : tierOff)}">
                            <i class="fa-solid fa-sliders"></i>
                            <span>ตั้งค่าระบบ (Config JSON)</span>
                        </button>
                    </div>

                    <!-- Tier 2: Sub-mode (Sheet vs Book) -->
                    ${!isSettings ? `
                    <div class="inline-flex gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                        <button data-action="switch-tab" data-tab="${sheetTarget}" class="${tier2Base + (isSheetSub ? tier2On : tierOff)}">
                            <i class="fa-solid fa-file-lines"></i>
                            <span>งานแบบแผ่น (Sheet)</span>
                        </button>
                        <button data-action="switch-tab" data-tab="${bookTarget}" class="${tier2Base + (isBookSub ? tier2On : tierOff)}">
                            <i class="fa-solid fa-book-open"></i>
                            <span>งานแบบเล่ม (Book)</span>
                        </button>
                    </div>` : ''}
                </div>
            </div>
        `;

        this._attachEvents();
    }

    _attachEvents() {
        this.mountEl.querySelectorAll('[data-action="switch-tab"]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onSwitchTab?.(btn.dataset.tab));
        });
        this.mountEl.querySelectorAll('[data-action="preset"]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onPreset?.(btn.dataset.preset));
        });
        this.mountEl.querySelector('[data-action="reset-current"]')?.addEventListener('click', () => {
            this.handlers.onResetCurrent?.();
        });
        this.mountEl.querySelector('[data-action="toggle-theme"]')?.addEventListener('click', () => {
            this.handlers.onToggleTheme?.();
        });
    }
}
