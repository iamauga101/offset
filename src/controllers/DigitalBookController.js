/**
 * DigitalBookController (MVC - Controller Layer)
 */

import { parseSizeStr } from '../utils/formatters.js';

export class DigitalBookController {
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
                    this._setVal('#db_jobW', w);
                    this._setVal('#db_jobL', l);
                } else {
                    this.model.updateState({ jobSizePreset: 'custom' });
                }
                this.recalculate();
            },
            onJobDimChange: (field, val) => {
                this.model.updateState({ [field]: val, jobSizePreset: 'custom' });
                this._setVal('#db_jobSizePreset', 'custom');
                this.recalculate();
            },
            onCoverChange: patch => {
                this.model.updateCover(patch);
                if (patch.paperCatalogId === 'custom') this._setVal('#db_covPaper', 'custom');
                this.recalculate();
            },
            onCoverPaperChange: paperId => {
                this.model.selectCoverPaper(paperId);
                this._setVal('#db_covPaperName', this.model.state.cover.paperName);
                this._setVal('#db_covReamPrice', this.model.state.cover.paperReamPrice);
                this.recalculate();
            },
            onAddSection: () => {
                const sec = this.model.addSection();
                this.model.updateState({ activeCanvasTarget: sec.id });
                this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                this.recalculate();
            },
            onRemoveSection: id => {
                if (this.model.removeSection(id)) {
                    this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                    this.recalculate();
                }
            },
            onUpdateSection: (id, patch) => {
                this.model.updateSection(id, patch);
                this.recalculate();
            },
            onSelectSectionPaper: (id, paperId) => {
                this.model.selectSectionPaper(id, paperId);
                this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
                this.recalculate();
            },
            onSelectCanvasTarget: targetId => {
                this.model.updateState({ activeCanvasTarget: targetId });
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
        this.view.renderSectionsList(this.model.state, this.configModel.getConfig());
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
