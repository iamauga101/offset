/**
 * SettingsController (MVC - Controller Layer)
 * Mediates SettingsView actions with ConfigModel (Validation, localStorage persistence,
 * Import / Export default-config.json, and Reset to default).
 */

import { SIZE_STR_RE } from '../utils/formatters.js';

export class SettingsController {
    constructor(configModel, view) {
        this.configModel = configModel;
        this.view = view;
    }

    init() {
        this.view.bind({
            onExportJson: () => this.exportConfigFile(),
            onImportJsonFile: file => this.importConfigFile(file),
            onResetDefault: () => {
                if (confirm('ยืนยันคืนค่าตั้งค่าทั้งหมดกลับตามไฟล์ config/default-config.json หรือไม่?')) {
                    this.configModel.resetToDefault();
                    this.renderView();
                    this.view.setStatus('✓ คืนค่าเริ่มต้นจาก default-config.json เรียบร้อยแล้ว');
                }
            },
            onGeneralChange: (field, val) => {
                if (field === 'vatRatePct' && (!Number.isFinite(val) || val < 0 || val > 100)) return;
                this.configModel.updateGeneral(field, val);
                this._afterFieldSaved();
            },
            onMachineFieldChange: (key, field, val) => {
                if (field === 'name') {
                    if (!String(val).trim()) return;
                    this.configModel.updateMachineField(key, field, String(val).trim());
                } else if (field === 'defaultPressSize') {
                    if (!SIZE_STR_RE.test(String(val))) return;
                    this.configModel.updateMachineField(key, field, val);
                } else {
                    if (!Number.isFinite(val) || val < 0) return;
                    if (/^(maxSheet|inkRef)/.test(field) && val <= 0) return;
                    this.configModel.updateMachineField(key, field, field === 'minRuns' ? Math.round(val) : val);
                }
                this._afterFieldSaved();
            },
            onPlateFieldChange: (key, idx, field, val) => {
                if (field === 'name') {
                    if (!String(val).trim()) return;
                    this.configModel.updatePlateField(key, idx, field, String(val).trim());
                } else {
                    if (!Number.isFinite(val) || val < 0) return;
                    this.configModel.updatePlateField(key, idx, field, val);
                }
                this._afterFieldSaved();
            },
            onAddPlate: key => {
                this.configModel.addPlate(key);
                this.renderView();
                this._afterFieldSaved();
            },
            onRemovePlate: (key, idx) => {
                this.configModel.removePlate(key, idx);
                this.renderView();
                this._afterFieldSaved();
            },
            onPaperFieldChange: (idx, field, val) => {
                if (field === 'name') {
                    if (!String(val).trim()) return;
                    this.configModel.updatePaperField(idx, field, String(val).trim());
                } else if (field === 'factorySize') {
                    this.configModel.updatePaperField(idx, field, val);
                } else {
                    if (!Number.isFinite(val) || val < 0) return;
                    this.configModel.updatePaperField(idx, field, val);
                }
                this._afterFieldSaved();
            },
            onAddPaper: () => {
                this.configModel.addPaper();
                this.renderView();
                this._afterFieldSaved();
            },
            onRemovePaper: idx => {
                this.configModel.removePaper(idx);
                this.renderView();
                this._afterFieldSaved();
            },
            onInkFieldChange: (idx, field, val) => {
                if (field === 'name') {
                    if (!String(val).trim()) return;
                    this.configModel.updateInkField(idx, field, String(val).trim());
                } else {
                    if (!Number.isFinite(val) || val < 0) return;
                    this.configModel.updateInkField(idx, field, val);
                }
                this._afterFieldSaved();
            },
            onAddInk: () => {
                this.configModel.addInkLevel();
                this.renderView();
                this._afterFieldSaved();
            },
            onRemoveInk: idx => {
                this.configModel.removeInkLevel(idx);
                this.renderView();
                this._afterFieldSaved();
            },
            onBookSettingChange: (field, val) => {
                if (!Number.isFinite(val) || val < 0) return;
                this.configModel.updateBookSetting(field, val);
                this._afterFieldSaved();
            },
            onBindingTypeChange: (bKey, field, val) => {
                if (!Number.isFinite(val) || val < 0) return;
                this.configModel.updateBindingTypeField(bKey, field, val);
                this._afterFieldSaved();
            },
            onDigitalMachineChange: (dKey, field, val) => {
                if (field === 'name') {
                    if (!String(val).trim()) return;
                    this.configModel.updateDigitalMachineField(dKey, field, String(val).trim());
                } else {
                    if (!Number.isFinite(val) || val < 0) return;
                    if (/^maxSheet/.test(field) && val <= 0) return;
                    this.configModel.updateDigitalMachineField(dKey, field, val);
                }
                this._afterFieldSaved();
            },
            onDigitalSettingChange: (field, val) => {
                if (field !== 'defaultReamRoundMode' && (!Number.isFinite(val) || val < 0)) return;
                this.configModel.updateDigitalSetting(field, val);
                this._afterFieldSaved();
            }
        });

        this.renderView();
    }

    renderView() {
        this.view.render(
            this.configModel.getConfig(),
            this.configModel.loadedFromJsonFile,
            this.configModel.exportJsonString()
        );
    }

    _afterFieldSaved() {
        this.view.updateJsonPreview(this.configModel.exportJsonString());
        this.view.setStatus('✓ บันทึกค่าตั้งค่าลงเบราว์เซอร์อัตโนมัติแล้ว (มีผลกับหน้าประเมินราคาทันที)');
    }

    exportConfigFile() {
        const jsonStr = this.configModel.exportJsonString();
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'default-config.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.view.setStatus('✓ ดาวน์โหลดไฟล์ default-config.json เรียบร้อยแล้ว');
    }

    importConfigFile(file) {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const ok = this.configModel.importJsonString(reader.result);
                if (ok) {
                    this.renderView();
                    this.view.setStatus('✓ นำเข้าและบันทึกค่าจากไฟล์ JSON เรียบร้อยแล้ว');
                } else {
                    alert('ไฟล์ JSON นี้ไม่มีข้อมูลตั้งค่าที่ถูกต้อง');
                }
            } catch (_) {
                alert('ไม่สามารถอ่านไฟล์ได้: รูปแบบ JSON ไม่ถูกต้อง');
            }
        };
        reader.readAsText(file);
    }
}
