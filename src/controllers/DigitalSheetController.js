/**
 * DigitalSheetController (MVC - Controller Layer)
 */

import { parseSizeStr } from '../utils/formatters.js';

export class DigitalSheetController {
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
                this.model.updateState({ [field]: val });
                this.recalculate();
            },
            onJobPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 9, 5.5);
                    this.model.updateState({ jobSizePreset: val, jobW: w, jobL: l });
                    this._setVal('#ds_jobW', w);
                    this._setVal('#ds_jobL', l);
                } else {
                    this.model.updateState({ jobSizePreset: 'custom' });
                }
                this.recalculate();
            },
            onJobDimChange: (field, val) => {
                this.model.updateState({ [field]: val, jobSizePreset: 'custom' });
                this._setVal('#ds_jobSizePreset', 'custom');
                this.recalculate();
            },
            onMachineChange: val => {
                this.model.selectMachine(val);
                this.recalculate();
            },
            onPaperCatalogChange: paperId => {
                this.model.selectPaperFromCatalog(paperId);
                const s = this.model.state;
                this._setVal('#ds_paperName', s.paperName);
                this._setVal('#ds_paperReamPrice', s.paperReamPrice);
                this._setVal('#ds_factoryPaperPreset', s.factoryPaperPreset);
                this._setVal('#ds_factoryW', s.factoryW);
                this._setVal('#ds_factoryL', s.factoryL);
                this.recalculate();
            },
            onFactoryPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 25, 36);
                    this.model.updateState({ factoryPaperPreset: val, factoryW: w, factoryL: l, paperCatalogId: 'custom' });
                    this._setVal('#ds_factoryW', w);
                    this._setVal('#ds_factoryL', l);
                    this._setVal('#ds_paperCatalogId', 'custom');
                }
                this.recalculate();
            },
            onFactoryDimChange: (field, val) => {
                this.model.updateState({ [field]: val, factoryPaperPreset: 'custom', paperCatalogId: 'custom' });
                this._setVal('#ds_factoryPaperPreset', 'custom');
                this._setVal('#ds_paperCatalogId', 'custom');
                this.recalculate();
            },
            onPressPresetChange: val => {
                if (val !== 'custom') {
                    const { w, l } = parseSizeStr(val, 13, 19);
                    this.model.updateState({ pressPaperPreset: val, pressW: w, pressL: l });
                    this._setVal('#ds_pressW', w);
                    this._setVal('#ds_pressL', l);
                }
                this.recalculate();
            },
            onPressDimChange: (field, val) => {
                this.model.updateState({ [field]: val, pressPaperPreset: 'custom' });
                this._setVal('#ds_pressPaperPreset', 'custom');
                this.recalculate();
            },
            onAddCustom: () => {
                this.model.addCustomPostPress();
                this.view.renderCustomList(this.model.state.customPostPressItems);
                this.recalculate();
            },
            onUpdateCustom: (id, field, val) => {
                this.model.updateCustomPostPress(id, field, val);
                this.recalculate();
            },
            onRemoveCustom: id => {
                this.model.removeCustomPostPress(id);
                this.view.renderCustomList(this.model.state.customPostPressItems);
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

    _setVal(sel, v) {
        const el = this.view.mountEl.querySelector(sel);
        if (el) el.value = v;
    }

    recalculate() {
        this.latestResult = this.model.calculate();
        this.view.updateDisplay(this.latestResult, this.model.state);
    }

    onConfigChanged() {
        this.view.refreshConfigDropdowns(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }

    loadPreset(key) {
        this.model.loadPreset(key);
        this.view.renderForm(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }

    reset() {
        this.model.resetState();
        this.view.renderForm(this.model.state, this.configModel.getConfig());
        this.recalculate();
    }
}
