/**
 * Application Bootstrap (Pure Client-Side JavaScript ES6 MVC)
 * OFFSET & DIGITAL Print Estimator By TJ Print
 */

import { ConfigModel } from './models/ConfigModel.js';
import { SheetEstimatorModel } from './models/SheetEstimatorModel.js';
import { BookEstimatorModel } from './models/BookEstimatorModel.js';
import { DigitalSheetModel } from './models/DigitalSheetModel.js';
import { DigitalBookModel } from './models/DigitalBookModel.js';

import { NavbarView } from './views/NavbarView.js';
import { SheetView } from './views/SheetView.js';
import { BookView } from './views/BookView.js';
import { DigitalSheetView } from './views/DigitalSheetView.js';
import { DigitalBookView } from './views/DigitalBookView.js';
import { SettingsView } from './views/SettingsView.js';
import { QuoteModalView } from './views/QuoteModalView.js';

import { SheetController } from './controllers/SheetController.js';
import { BookController } from './controllers/BookController.js';
import { DigitalSheetController } from './controllers/DigitalSheetController.js';
import { DigitalBookController } from './controllers/DigitalBookController.js';
import { SettingsController } from './controllers/SettingsController.js';
import { AppController } from './controllers/AppController.js';

async function bootstrap() {
    const configModel = new ConfigModel();
    await configModel.init('./config/default-config.json');

    const sheetModel = new SheetEstimatorModel(configModel);
    const bookModel = new BookEstimatorModel(configModel);
    const digitalSheetModel = new DigitalSheetModel(configModel);
    const digitalBookModel = new DigitalBookModel(configModel);

    const mounts = {
        navbar: document.getElementById('navbarMount'),
        sheet: document.getElementById('tabSheetMount'),
        book: document.getElementById('tabBookMount'),
        digitalSheet: document.getElementById('tabDigitalSheetMount'),
        digitalBook: document.getElementById('tabDigitalBookMount'),
        settings: document.getElementById('tabSettingsMount'),
        quoteModal: document.getElementById('quoteModalMount')
    };

    const navbarView = new NavbarView(mounts.navbar);
    const sheetView = new SheetView(mounts.sheet);
    const bookView = new BookView(mounts.book);
    const digitalSheetView = new DigitalSheetView(mounts.digitalSheet);
    const digitalBookView = new DigitalBookView(mounts.digitalBook);
    const settingsView = new SettingsView(mounts.settings);
    const quoteModalView = new QuoteModalView(mounts.quoteModal);
    quoteModalView.init();

    const sheetController = new SheetController(sheetModel, sheetView, quoteModalView, configModel);
    const bookController = new BookController(bookModel, bookView, quoteModalView, configModel);
    const digitalSheetController = new DigitalSheetController(digitalSheetModel, digitalSheetView, quoteModalView, configModel);
    const digitalBookController = new DigitalBookController(digitalBookModel, digitalBookView, quoteModalView, configModel);
    const settingsController = new SettingsController(configModel, settingsView);

    const appController = new AppController({
        configModel,
        navbarView,
        sheetController,
        bookController,
        digitalSheetController,
        digitalBookController,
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
