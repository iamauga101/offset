/**
 * BookController (MVC - Controller Layer)
 * Mediates user interactions between BookView, BookEstimatorModel, and QuoteModalView.
 */

import { parseSizeStr } from '../utils/formatters.js';

export class BookController {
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
                    const { w, l } = parseSizeStr(val, 14.8, 21);
                    this.model.updateState({ jobSizePreset: val, jobW: w, jobL: l });
                    this._setDomVal('#bk_jobW', w);
                    this._setDomVal('#bk_jobL', l);
                } else {
                    this.model.updateState({ jobSizePreset: 'custom' });
                }
                this.recalculate();
            },
            onJobDimChange: (field, val) => {
                this.model.updateState({ [field]: val, jobSizePreset: 'custom' });
                this._setDomVal('#bk_jobSizePreset', 'custom');
                this.recalculate();
            },
            onCoverChange: patch => {
                this.model.updateCover(patch);
                if (patch.paperCatalogId === 'custom') {
                    this._setDomVal('#bk_covPaperCatalog', 'custom');
                }
                this.recalculate();
            },
            onCoverMachineChange: val => {
                this.model.selectCoverMachine(val);
                this.recalculate();
            },
            onCoverPaperCatalogChange: paperId => {
                this.model.selectCoverPaper(paperId);
                const cov = this.model.state.cover;
                this._setDomVal('#bk_covPaperName', cov.paperName);
                this._setDomVal('#bk_covReamPrice', cov.paperReamPrice);
                this._setDomVal('#bk_covFactoryW', cov.factoryW);
                this._setDomVal('#bk_covFactoryL', cov.factoryL);
                this.recalculate();
            },
            onAddSection: () => {
                const sec = this.model.addSection();
                this.model.updateState({ activeCanvasTarget: sec.id });
                this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                this.recalculate();
            },
            onRemoveSection: secId => {
                if (this.model.removeSection(secId)) {
                    this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                    this.recalculate();
                }
            },
            onUpdateSection: (secId, patch) => {
                this.model.updateSection(secId, patch);
                if (patch.paperCatalogId === 'custom') {
                    const card = this.view.mountEl.querySelector(`[data-sec-id="${secId}"] [data-sec-paper]`);
                    if (card) card.value = 'custom';
                }
                this.recalculate();
            },
            onSelectSectionPaper: (secId, paperId) => {
                this.model.selectSectionPaper(secId, paperId);
                this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                this.recalculate();
            },
            onSelectSectionMachine: (secId, machVal) => {
                this.model.selectSectionMachine(secId, machVal);
                this.recalculate();
            },
            onSelectCanvasTarget: targetId => {
                this.model.updateState({ activeCanvasTarget: targetId });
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
        this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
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
