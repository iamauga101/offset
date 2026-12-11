/**
 * SheetController (MVC - Controller Layer)
 * Mediates user interactions between SheetView, SheetEstimatorModel, and QuoteModalView.
 */

import { parseSizeStr } from '../utils/formatters.js';

export class SheetController {
    constructor(model, view, quoteModalView, configModel) {
        this.model = model;
        this.view = view;
        this.quoteModalView = quoteModalView;
        this.configModel = configModel;
        this.latestResult = null;
    }

    init() {
        this.view.bind({
            onFieldChange: (field, val) => {
                if (field === 'printSides' || field === 'turnMethod') {
                    this.model.updateState({
                        [field]: val,
                        setupWasteManual: null,
                        runningWastePctManual: null
                    });
                } else {
                    this.model.updateState({ [field]: val });
                }
                this.recalculate();
            },
            onJobPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 21, 29.7);
                    this.model.updateState({ jobSizePreset: val, jobW: w, jobL: l });
                    this._setDomVal('#sh_jobW', w);
                    this._setDomVal('#sh_jobL', l);
                } else {
                    this.model.updateState({ jobSizePreset: 'custom' });
                }
                this.recalculate();
            },
            onJobDimChange: (field, val) => {
                this.model.updateState({ [field]: val, jobSizePreset: 'custom' });
                this._setDomVal('#sh_jobSizePreset', 'custom');
                this.recalculate();
            },
            onMachineChange: val => {
                this.model.selectMachine(val);
                const s = this.model.state;
                this._setDomVal('#sh_pressPaperPreset', s.pressPaperPreset);
                this._setDomVal('#sh_pressW', s.pressW);
                this._setDomVal('#sh_pressL', s.pressL);
                this.recalculate();
            },
            onPlateChange: plateId => {
                this.model.updateState({ plateId, plateUnitPriceManual: null });
                this.recalculate();
            },
            onPaperCatalogChange: paperId => {
                this.model.selectPaperFromCatalog(paperId);
                const s = this.model.state;
                this._setDomVal('#sh_paperName', s.paperName);
                this._setDomVal('#sh_paperReamPrice', s.paperReamPrice);
                this._setDomVal('#sh_factoryPaperPreset', s.factoryPaperPreset);
                this._setDomVal('#sh_factoryW', s.factoryW);
                this._setDomVal('#sh_factoryL', s.factoryL);
                this.recalculate();
            },
            onFactoryPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 25, 36);
                    this.model.updateState({ factoryPaperPreset: val, factoryW: w, factoryL: l, paperCatalogId: 'custom' });
                    this._setDomVal('#sh_factoryW', w);
                    this._setDomVal('#sh_factoryL', l);
                    this._setDomVal('#sh_paperCatalogId', 'custom');
                } else {
                    this.model.updateState({ factoryPaperPreset: 'custom' });
                }
                this.recalculate();
            },
            onFactoryDimChange: (field, val) => {
                this.model.updateState({ [field]: val, factoryPaperPreset: 'custom', paperCatalogId: 'custom' });
                this._setDomVal('#sh_factoryPaperPreset', 'custom');
                this._setDomVal('#sh_paperCatalogId', 'custom');
                this.recalculate();
            },
            onPressPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 18, 25);
                    this.model.updateState({ pressPaperPreset: val, pressW: w, pressL: l });
                    this._setDomVal('#sh_pressW', w);
                    this._setDomVal('#sh_pressL', l);
                } else {
                    this.model.updateState({ pressPaperPreset: 'custom' });
                }
                this.recalculate();
            },
            onPressDimChange: (field, val) => {
                this.model.updateState({ [field]: val, pressPaperPreset: 'custom' });
                this._setDomVal('#sh_pressPaperPreset', 'custom');
                this.recalculate();
            },
            onAddCustomPostPress: () => {
                this.model.addCustomPostPress();
                this.view.renderCustomPostPressList(this.model.state.customPostPressItems);
                this.recalculate();
            },
            onUpdateCustomPostPress: (id, field, val) => {
                this.model.updateCustomPostPress(id, field, val);
                this.recalculate();
            },
            onRemoveCustomPostPress: id => {
                this.model.removeCustomPostPress(id);
                this.view.renderCustomPostPressList(this.model.state.customPostPressItems);
                this.recalculate();
            },
            onCopyQuote: toastEl => {
                if (this.latestResult) {
                    this.quoteModalView.setMode('internal');
                    this.quoteModalView.setQuoteText(this.latestResult.quoteText, this.latestResult.customerQuoteText);
                    this.quoteModalView.copyToClipboard(toastEl);
                }
            },
            onPreviewQuote: () => {
                if (this.latestResult) {
                    this.quoteModalView.open(this.latestResult.quoteText, this.latestResult.customerQuoteText);
                }
            }
        });

        this.view.renderForm(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }

    _setDomVal(sel, val) {
        const el = this.view.mountEl.querySelector(sel);
        if (el) el.value = val;
    }

    recalculate() {
        this.latestResult = this.model.calculate();
        this.view.updateDisplay(this.latestResult, this.model.state, this.configModel.getConfig());
    }

    onConfigChanged() {
        this.view.refreshConfigDropdowns(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }

    loadPreset(presetKey) {
        this.model.loadPreset(presetKey);
        this.view.renderForm(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }

    reset() {
        this.model.resetState();
        this.view.renderForm(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }
}
