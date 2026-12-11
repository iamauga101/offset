/**
 * AppController (MVC - Controller Layer)
 * Top-level application coordinator: manages active tab routing ('sheet' | 'book' | 'settings'),
 * light/dark theme persistence, preset dispatching, and canvas resize redrawing.
 */

const THEME_STORAGE_KEY = 'offsetEstimatorTheme_v2';

export class AppController {
    constructor({
        configModel,
        navbarView,
        sheetController,
        bookController,
        settingsController,
        mounts
    }) {
        this.configModel = configModel;
        this.navbarView = navbarView;
        this.sheetController = sheetController;
        this.bookController = bookController;
        this.settingsController = settingsController;
        this.mounts = mounts;

        this.activeTab = 'sheet';
        this.isDark = false;
    }

    init() {
        this._initTheme();

        this.navbarView.bind({
            onSwitchTab: tab => this.switchTab(tab),
            onSheetPreset: key => this.sheetController.loadPreset(key),
            onBookPreset: key => this.bookController.loadPreset(key),
            onResetCurrent: () => {
                if (this.activeTab === 'sheet') this.sheetController.reset();
                else if (this.activeTab === 'book') this.bookController.reset();
            },
            onToggleTheme: () => this.toggleTheme()
        });

        this.sheetController.init();
        this.bookController.init();
        this.settingsController.init();

        // Whenever ConfigModel updates, sync dropdowns & recalculate estimators
        this.configModel.subscribe(() => {
            this.sheetController.onConfigChanged();
            this.bookController.onConfigChanged();
        });

        window.addEventListener('resize', () => this._redrawActiveCanvas());

        this.switchTab('sheet');
    }

    _initTheme() {
        try {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            if (saved === 'dark') this.isDark = true;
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
        this.activeTab = ['sheet', 'book', 'settings'].includes(tab) ? tab : 'sheet';

        this.mounts.sheet.classList.toggle('hidden', this.activeTab !== 'sheet');
        this.mounts.book.classList.toggle('hidden', this.activeTab !== 'book');
        this.mounts.settings.classList.toggle('hidden', this.activeTab !== 'settings');

        this.navbarView.render(this.activeTab, this.isDark);

        if (this.activeTab === 'settings') {
            this.settingsController.renderView();
        } else {
            // Ensure canvas gets accurate bounding rect after removing 'hidden'
            requestAnimationFrame(() => this._redrawActiveCanvas());
        }
    }

    _redrawActiveCanvas() {
        if (this.activeTab === 'sheet') {
            this.sheetController.view.redrawCanvas();
        } else if (this.activeTab === 'book') {
            this.bookController.view.redrawCanvas();
        }
    }
}
