/**
 * NavbarView (MVC - View Layer)
 * Renders sticky header, context-sensitive presets, reset button,
 * dark/light theme toggle, and main 3-mode navigation tabs.
 */

export class NavbarView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.handlers = {};
    }

    bind(handlers) {
        this.handlers = handlers;
    }

    render(activeTab = 'sheet', isDark = false) {
        const isSheet = activeTab === 'sheet';
        const isBook = activeTab === 'book';
        const isSettings = activeTab === 'settings';

        const tabBase = 'px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition flex items-center space-x-1.5 ';
        const tabOn = 'bg-blue-600 text-white shadow';
        const tabOff = 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';

        let presetButtonsHtml = '';
        if (isSheet) {
            presetButtonsHtml = `
                <button data-action="preset-sheet" data-preset="flyerA4" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition">
                    <i class="fa-solid fa-bolt text-amber-500 mr-1.5"></i> ตัวอย่าง: ใบปลิว A4
                </button>
                <button data-action="preset-sheet" data-preset="posterA2" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition">
                    <i class="fa-solid fa-bolt text-emerald-500 mr-1.5"></i> ตัวอย่าง: โปสเตอร์ A2
                </button>
            `;
        } else if (isBook) {
            presetButtonsHtml = `
                <button data-action="preset-book" data-preset="magazineA4" class="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition">
                    <i class="fa-solid fa-book-open text-amber-500 mr-1.5"></i> ตัวอย่าง: วารสาร A4 (มุงหลังคา)
                </button>
                <button data-action="preset-book" data-preset="pocketBook2Sec" class="hidden lg:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition">
                    <i class="fa-solid fa-book text-indigo-500 mr-1.5"></i> ตัวอย่าง: พ็อกเก็ตบุ๊ค A5 (2 เนื้อใน)
                </button>
            `;
        }

        this.mountEl.innerHTML = `
            <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-sm">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                            <i class="fa-solid fa-print text-lg"></i>
                        </div>
                        <div>
                            <h1 class="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-tight">
                                OFFSET Print By TJ Print
                            </h1>
                            <p class="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                                ระบบประเมินราคาสิ่งพิมพ์ออฟเซ็ทครบวงจร (แบบแผ่น & แบบเล่ม)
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

            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
                <div class="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <button data-action="switch-tab" data-tab="sheet" class="${tabBase + (isSheet ? tabOn : tabOff)}">
                        <i class="fa-solid fa-file-lines"></i>
                        <span>งานพิมพ์แบบแผ่น (Sheet)</span>
                    </button>
                    <button data-action="switch-tab" data-tab="book" class="${tabBase + (isBook ? tabOn : tabOff)}">
                        <i class="fa-solid fa-book-open"></i>
                        <span>งานพิมพ์แบบเล่ม (Book)</span>
                    </button>
                    <button data-action="switch-tab" data-tab="settings" class="${tabBase + (isSettings ? tabOn : tabOff)}">
                        <i class="fa-solid fa-sliders"></i>
                        <span>ตั้งค่าระบบ (Config JSON)</span>
                    </button>
                </div>
            </div>
        `;

        this._attachEvents();
    }

    _attachEvents() {
        this.mountEl.querySelectorAll('[data-action="switch-tab"]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onSwitchTab?.(btn.dataset.tab));
        });
        this.mountEl.querySelectorAll('[data-action="preset-sheet"]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onSheetPreset?.(btn.dataset.preset));
        });
        this.mountEl.querySelectorAll('[data-action="preset-book"]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onBookPreset?.(btn.dataset.preset));
        });
        const resetBtn = this.mountEl.querySelector('[data-action="reset-current"]');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.handlers.onResetCurrent?.());
        }
        const themeBtn = this.mountEl.querySelector('[data-action="toggle-theme"]');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => this.handlers.onToggleTheme?.());
        }
    }
}
