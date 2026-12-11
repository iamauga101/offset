/**
 * AppController (MVC - Controller Layer)
 * Top-level application coordinator supporting 2-tier navigation:
 *   offset_sheet | offset_book | digital_sheet | digital_book | settings
 */

const THEME_STORAGE_KEY = 'offsetEstimatorTheme_v2';
const VALID_TABS = ['offset_sheet', 'offset_book', 'digital_sheet', 'digital_book', 'settings'];

export class AppController {
    constructor({
        configModel,
        navbarView,
        sheetController,
        bookController,
        digitalSheetController,
        digitalBookController,
        settingsController,
        mounts
    }) {
        this.configModel = configModel;
        this.navbarView = navbarView;
        this.sheetController = sheetController;
        this.bookController = bookController;
        this.digitalSheetController = digitalSheetController;
        this.digitalBookController = digitalBookController;
        this.settingsController = settingsController;
        this.mounts = mounts;

        this.activeTab = 'offset_sheet';
        this.isDark = false;
    }

    init() {
        this._initTheme();

        this.navbarView.bind({
            onSwitchTab: tab => this.switchTab(tab),
            onPreset: key => {
                if (this.activeTab === 'offset_sheet') this.sheetController.loadPreset(key);
                else if (this.activeTab === 'offset_book') this.bookController.loadPreset(key);
                else if (this.activeTab === 'digital_sheet') this.digitalSheetController.loadPreset(key);
                else if (this.activeTab === 'digital_book') this.digitalBookController.loadPreset(key);
            },
            onResetCurrent: () => {
                if (this.activeTab === 'offset_sheet') this.sheetController.reset();
                else if (this.activeTab === 'offset_book') this.bookController.reset();
                else if (this.activeTab === 'digital_sheet') this.digitalSheetController.reset();
                else if (this.activeTab === 'digital_book') this.digitalBookController.reset();
            },
            onToggleTheme: () => this.toggleTheme()
        });

        this.sheetController.init();
        this.bookController.init();
        this.digitalSheetController.init();
        this.digitalBookController.init();
        this.settingsController.init();

        this.configModel.subscribe(() => {
            this.sheetController.onConfigChanged();
            this.bookController.onConfigChanged();
            this.digitalSheetController.onConfigChanged();
            this.digitalBookController.onConfigChanged();
        });

        window.addEventListener('resize', () => this._redrawActiveCanvas());
        this.switchTab('offset_sheet');
    }

    _initTheme() {
        try {
            if (localStorage.getItem(THEME_STORAGE_KEY) === 'dark') this.isDark = true;
        } catch (_) { /* ignore */ }
        this._applyThemeClass();
    }

    toggleTheme() {
        this.isDark = !this.isDark;
        try {
            localStorage.setItem(THEME_STORAGE_KEY, this.isDark ? 'dark' : 'light');
        } catch (_) { /* ignore */ }
        this._applyThemeClass();
        this.navbarView.render(this.activeTab, this.isDark);
        this._redrawActiveCanvas();
    }

    _applyThemeClass() {
        const htmlEl = document.documentElement;
        htmlEl.classList.toggle('dark', this.isDark);
        htmlEl.classList.toggle('light', !this.isDark);
    }

    switchTab(tab) {
        this.activeTab = VALID_TABS.includes(tab) ? tab : 'offset_sheet';

        this.mounts.sheet.classList.toggle('hidden', this.activeTab !== 'offset_sheet');
        this.mounts.book.classList.toggle('hidden', this.activeTab !== 'offset_book');
        this.mounts.digitalSheet.classList.toggle('hidden', this.activeTab !== 'digital_sheet');
        this.mounts.digitalBook.classList.toggle('hidden', this.activeTab !== 'digital_book');
        this.mounts.settings.classList.toggle('hidden', this.activeTab !== 'settings');

        this.navbarView.render(this.activeTab, this.isDark);

        if (this.activeTab === 'settings') {
            this.settingsController.renderView();
        } else {
            requestAnimationFrame(() => this._redrawActiveCanvas());
        }
    }

    _redrawActiveCanvas() {
        if (this.activeTab === 'offset_sheet') this.sheetController.view.redrawCanvas();
        else if (this.activeTab === 'offset_book') this.bookController.view.redrawCanvas();
        else if (this.activeTab === 'digital_sheet') this.digitalSheetController.view.redrawCanvas();
        else if (this.activeTab === 'digital_book') this.digitalBookController.view.redrawCanvas();
    }
}
