/**
 * Application Bootstrap (Pure Client-Side JavaScript ES6 MVC)
 * Loads Setup Configuration JSON -> Wires Models, Views, and Controllers.
 */

import { ConfigModel } from './models/ConfigModel.js';
import { SheetEstimatorModel } from './models/SheetEstimatorModel.js';
import { BookEstimatorModel } from './models/BookEstimatorModel.js';

import { NavbarView } from './views/NavbarView.js';
import { SheetView } from './views/SheetView.js';
import { BookView } from './views/BookView.js';
import { SettingsView } from './views/SettingsView.js';
import { QuoteModalView } from './views/QuoteModalView.js';

import { SheetController } from './controllers/SheetController.js';
import { BookController } from './controllers/BookController.js';
import { SettingsController } from './controllers/SettingsController.js';
import { AppController } from './controllers/AppController.js';

async function bootstrap() {
    // 1. Initialize Master ConfigModel (fetches ./config/default-config.json + merges localStorage)
    const configModel = new ConfigModel();
    await configModel.init('./config/default-config.json');

    // 2. Initialize Domain Models
    const sheetModel = new SheetEstimatorModel(configModel);
    const bookModel = new BookEstimatorModel(configModel);

    // 3. Initialize Views
    const mounts = {
        navbar: document.getElementById('navbarMount'),
        sheet: document.getElementById('tabSheetMount'),
        book: document.getElementById('tabBookMount'),
        settings: document.getElementById('tabSettingsMount'),
        quoteModal: document.getElementById('quoteModalMount')
    };

    const navbarView = new NavbarView(mounts.navbar);
    const sheetView = new SheetView(mounts.sheet);
    const bookView = new BookView(mounts.book);
    const settingsView = new SettingsView(mounts.settings);
    const quoteModalView = new QuoteModalView(mounts.quoteModal);
    quoteModalView.init();

    // 4. Initialize Controllers
    const sheetController = new SheetController(sheetModel, sheetView, quoteModalView, configModel);
    const bookController = new BookController(bookModel, bookView, quoteModalView, configModel);
    const settingsController = new SettingsController(configModel, settingsView);

    const appController = new AppController({
        configModel,
        navbarView,
        sheetController,
        bookController,
        settingsController,
        mounts
    });

    appController.init();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
} else {
    bootstrap();
}
