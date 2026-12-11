import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ConfigModel } from '../src/models/ConfigModel.js';
import { ImpositionModel } from '../src/models/ImpositionModel.js';
import { PressCostModel } from '../src/models/PressCostModel.js';
import { DigitalCostModel } from '../src/models/DigitalCostModel.js';
import { PricingModel } from '../src/models/PricingModel.js';
import { SheetEstimatorModel } from '../src/models/SheetEstimatorModel.js';
import { BookEstimatorModel } from '../src/models/BookEstimatorModel.js';
import { DigitalSheetModel } from '../src/models/DigitalSheetModel.js';
import { DigitalBookModel } from '../src/models/DigitalBookModel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.resolve(__dirname, '../config/default-config.json');

test('config/default-config.json is valid JSON and merges cleanly into ConfigModel', () => {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw);

    assert.equal(parsed.version, '2.1.0');
    assert.ok(parsed.machines.MOV && parsed.machines.ROLAND && parsed.machines.MO && parsed.machines.GTO);
    assert.ok(parsed.digitalMachines.SC285 && parsed.digitalMachines.V180 && parsed.digitalMachines.V3060);
    assert.ok(Array.isArray(parsed.paperCatalog) && parsed.paperCatalog.length >= 8);
    assert.ok(Array.isArray(parsed.inkLevels) && parsed.inkLevels.length === 4);

    const cm = new ConfigModel();
    assert.equal(cm.importJsonString(raw), true);
    assert.equal(cm.getConfig().general.vatRatePct, 7);
});

test('ImpositionModel calculates factory cuts, press imposition, and Work & Turn even columns', () => {
    // 25x36" factory cut into 18x25" press sheets => 2 sheets; cut into 12x18" => 4 sheets
    const factoryCutHalf = ImpositionModel.calculateCutLayout(25, 36, 18, 25);
    assert.equal(factoryCutHalf.count, 2);
    const factoryCutQuarter = ImpositionModel.calculateCutLayout(25, 36, 12, 18);
    assert.equal(factoryCutQuarter.count, 4);

    // A4 (21x29.7 + 0.6 bleed = 21.6x30.3 cm) on 18x25" (45.72x63.5 cm) with 1.0 cm gripper => 4 pcs (2x2)
    const jobCut = ImpositionModel.calculateCutLayout(18 * 2.54, 25 * 2.54, 21.6, 30.3, {
        requireEven: true,
        gripperCm: 1.0,
        gripperEdge: 'long'
    });
    assert.equal(jobCut.count, 4);
    assert.equal(jobCut.cols, 2);
    assert.equal(jobCut.rows, 2);
});

test('ImpositionModel calculates book spine, flat cover spread, and partial signatures', () => {
    const sections = [
        { pages: 128, thicknessMm: 0.10 }, // 64 sheets * 0.10 = 6.4 mm
        { pages: 16, thicknessMm: 0.12 }   // 8 sheets * 0.12  = 0.96 mm
    ];
    const spinePerfect = ImpositionModel.calculateBookSpineMm(sections, true);
    assert.equal(spinePerfect, 7.36);

    const spineSaddle = ImpositionModel.calculateBookSpineMm(sections, false);
    assert.equal(spineSaddle, 0);

    const cover = ImpositionModel.calculateFlatCoverSize(14.8, 21, spinePerfect, 0);
    // 14.8*2 + 0.736 = 30.34 cm
    assert.equal(cover.coverW, 30.34);
    assert.equal(cover.coverL, 21);

    // 140 pages on A5 / 18x25" (8 pages/side => 16 pages/full signature):
    // 8 full sigs (128p) + 1 half sig (8p W&T) + 1 quarter sig (4p W&T) = 10 folding signatures
    const plainLayout = { count: 8 };
    const evenLayout = { count: 8 };
    const sigPlan = ImpositionModel.calculateSignaturePlan(140, plainLayout, evenLayout, 'perfectBind');
    assert.equal(sigPlan.valid, true);
    assert.equal(sigPlan.pagesPerFullSig, 16);
    assert.equal(sigPlan.fullSignatures, 8);
    assert.equal(sigPlan.partialSignatures.length, 2);
    assert.equal(sigPlan.partialSignatures[0].pages, 8);
    assert.equal(sigPlan.partialSignatures[0].method, 'workAndTurn');
    assert.equal(sigPlan.partialSignatures[1].pages, 4);
    assert.equal(sigPlan.totalFoldingSigsPerBook, 10);
    assert.equal(sigPlan.netSheetsPerBook, 8.75);
});

test('PressCostModel optimizes machines accurately (MOV for A2 4C, ROLAND for 50x70 cm B2 Poster)', () => {
    const cm = new ConfigModel();
    const sheetModel = new SheetEstimatorModel(cm);

    // A2 (42.6 x 60 cm) fits 1-up on MOV 18x25" (45.72 x 63.5 cm) and is cheaper than ROLAND 1-color x 4 passes
    sheetModel.loadPreset('posterA2');
    const resA2 = sheetModel.calculate();
    assert.equal(resA2.valid, true);
    assert.equal(resA2.pressEval.machineKey, 'MOV');

    // Large 50 x 70 cm poster exceeds 18x25" (MOV/MO) and 15x22" (GTO) -> must auto-select ROLAND (25x36")
    sheetModel.updateState({ jobW: 50, jobL: 70 });
    const resB2 = sheetModel.calculate();
    assert.equal(resB2.valid, true);
    assert.equal(resB2.pressEval.machineKey, 'ROLAND');
});

test('PressCostModel applies MOV tiered setup cost (1200 for 4C, 300*C for 1-3C)', () => {
    const cm = new ConfigModel();
    const mov = cm.getConfig().machines.MOV;
    assert.equal(PressCostModel.computeMachineSetSetupCost(mov, 4), 1200);
    assert.equal(PressCostModel.computeMachineSetSetupCost(mov, 2), 600);
    assert.equal(PressCostModel.computeMachineSetSetupCost(mov, 1), 300);
});

test('PricingModel preserves target Margin% when Customer Welfare Rebate % is applied', () => {
    // TotalCost = 10,000, Margin = 30%, Welfare = 10% => PreVAT = 10,000 / (1 - 0.30 - 0.10) = 16,666.67
    const p = PricingModel.calculate({
        totalCost: 10000,
        quantity: 1000,
        profitPct: 30,
        profitMethod: 'margin',
        welfarePct: 10,
        vatMode: 'add',
        vatRatePct: 7,
        vatInclusiveMode: 'preserveProfit'
    });

    assert.ok(Math.abs(p.active.preVat - (10000 / 0.6)) < 0.01);
    assert.ok(Math.abs(p.active.welfareAmount - (p.active.preVat * 0.10)) < 0.01);
    assert.ok(Math.abs(p.active.profitAmount - (p.active.preVat * 0.30)) < 0.01);
    assert.ok(Math.abs(p.active.netTotal - (p.active.preVat * 1.07)) < 0.01);
});

test('BookEstimatorModel calculates multi-section pocket book end-to-end', () => {
    const cm = new ConfigModel();
    const bookModel = new BookEstimatorModel(cm);
    bookModel.loadPreset('pocketBook2Sec');
    const res = bookModel.calculate();

    assert.equal(res.valid, true);
    assert.equal(res.sectionResults.length, 2);
    assert.equal(res.totalBookPages, 176); // 160 + 16
    assert.ok(res.effectiveSpineMm > 0);
    assert.ok(res.pricing.totalCost > 0);
    assert.ok(res.quoteText.includes('พ็อกเก็ตบุ๊ค A5'));
});

test('DigitalCostModel computes 2569 click rates accurately across SC285, V180, V3060', () => {
    const cm = new ConfigModel();
    const dm = cm.getConfig().digitalMachines;

    assert.equal(DigitalCostModel.getClickInfo(dm.SC285, 'color_1').clickCostPerSheet, 2.9);
    assert.equal(DigitalCostModel.getClickInfo(dm.SC285, 'color_color').clickCostPerSheet, 5.8);
    assert.equal(DigitalCostModel.getClickInfo(dm.SC285, 'color_bw').clickCostPerSheet, 3.24);
    assert.equal(DigitalCostModel.getClickInfo(dm.SC285, 'bw_bw').clickCostPerSheet, 0.68);
    assert.equal(DigitalCostModel.getClickInfo(dm.SC285, 'bw_1').clickCostPerSheet, 0.34);

    assert.equal(DigitalCostModel.getClickInfo(dm.V180, 'color_bw').clickCostPerSheet, 4.23);
    assert.equal(DigitalCostModel.getClickInfo(dm.V3060, 'color_1').valid, false);
    assert.equal(DigitalCostModel.getClickInfo(dm.V3060, 'bw_bw').clickCostPerSheet, 0.64);
});

test('DigitalSheetModel & DigitalBookModel optimize SC285 for color and V3060 for B&W', () => {
    const cm = new ConfigModel();
    const dSheet = new DigitalSheetModel(cm);
    dSheet.loadPreset('namecard'); // color_color
    const rColor = dSheet.calculate();
    assert.equal(rColor.valid, true);
    assert.equal(rColor.pressEval.machineKey, 'SC285');

    dSheet.loadPreset('bwDocA4'); // bw_bw
    const rBw = dSheet.calculate();
    assert.equal(rBw.valid, true);
    assert.equal(rBw.pressEval.machineKey, 'V3060');

    const dBook = new DigitalBookModel(cm);
    dBook.loadPreset('onDemandA5'); // Cover color + Sec1 B&W + Sec2 color
    const rBook = dBook.calculate();
    assert.equal(rBook.valid, true);
    assert.equal(rBook.coverResult.eval.machineKey, 'SC285');
    assert.equal(rBook.sectionResults[0].eval.machineKey, 'V3060');
    assert.equal(rBook.sectionResults[1].eval.machineKey, 'SC285');
});

test('Hybrid BookEstimatorModel auto-selects Digital SC285 for 600-book cover when cheaper than Offset', () => {
    const cm = new ConfigModel();
    const book = new BookEstimatorModel(cm);
    book.updateState({ jobQty: 600 }); // 600 A5 books: Cover on SC285 (no plate) is much cheaper than MOV 4-plate + 3000 min runs
    const res = book.calculate();
    assert.equal(res.valid, true);
    assert.equal(res.coverResult.eval.isDigital, true);
    assert.equal(res.coverResult.eval.machineKey, 'SC285');
    assert.ok(res.quoteText.includes('DIGITAL: SC285'));
});
