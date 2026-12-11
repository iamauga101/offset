/**
 * ImpositionModel (MVC - Model Layer)
 * Handles 2D sheet cut layouts, gripper deduction, Work & Turn column parity,
 * book spine thickness, flat cover dimensions, and book signature decomposition.
 */

export class ImpositionModel {
    /**
     * Calculate optimal 2D cut layout (0 deg vs 90 deg rotation)
     */
    static calculateCutLayout(containerW, containerL, itemW, itemL, options = {}) {
        const {
            requireEven = false,
            gripperCm = 0,
            gripperEdge = 'long',
            marginAllSidesCm = 0
        } = options;

        if (itemW <= 0 || itemL <= 0 || containerW <= 0 || containerL <= 0) {
            return {
                count: 0,
                cols: 0,
                rows: 0,
                rotated: false,
                gripperCm: 0,
                gripperEdge: 'long',
                marginAllSidesCm: 0,
                efficiencyPct: 0
            };
        }

        const sheetHoriz = Math.max(containerW, containerL);
        const sheetVert = Math.min(containerW, containerL);
        const safeMarginAll = marginAllSidesCm > 0
            ? Math.min(marginAllSidesCm, sheetVert * 0.2)
            : 0;

        const gripOnShort = gripperEdge === 'short';
        const safeGripper = safeMarginAll > 0
            ? 0
            : (gripperCm > 0 ? Math.min(gripperCm, (gripOnShort ? sheetHoriz : sheetVert) * 0.25) : 0);

        const printableVert = safeMarginAll > 0
            ? Math.max(0.1, sheetVert - safeMarginAll * 2)
            : (gripOnShort ? sheetVert : Math.max(0.1, sheetVert - safeGripper));
        const printableHoriz = safeMarginAll > 0
            ? Math.max(0.1, sheetHoriz - safeMarginAll * 2)
            : (gripOnShort ? Math.max(0.1, sheetHoriz - safeGripper) : sheetHoriz);

        const buildInfo = (rawCols, rawRows) => {
            let cols = rawCols;
            const rows = rawRows;
            let evenAdjusted = false;
            if (requireEven && cols % 2 !== 0) {
                cols -= 1;
                evenAdjusted = true;
            }
            if (cols <= 0 || rows <= 0) {
                return { count: 0, cols: 0, rows: 0, evenAdjusted };
            }
            return { count: cols * rows, cols, rows, evenAdjusted };
        };

        // Orientation 1: Normal (itemL along Horizontal, itemW along Vertical)
        const info1 = buildInfo(
            Math.floor(printableHoriz / itemL),
            Math.floor(printableVert / itemW)
        );
        // Orientation 2: Rotated 90° (itemW along Horizontal, itemL along Vertical)
        const info2 = buildInfo(
            Math.floor(printableHoriz / itemW),
            Math.floor(printableVert / itemL)
        );

        const chosen = info1.count >= info2.count ? info1 : info2;
        const rotated = !(info1.count >= info2.count);
        const itemHoriz = rotated ? itemW : itemL;
        const itemVert = rotated ? itemL : itemW;

        const sheetArea = sheetHoriz * sheetVert;
        const usedArea = chosen.count * itemW * itemL;
        const efficiencyPct = sheetArea > 0 ? Math.min(100, (usedArea / sheetArea) * 100) : 0;

        return {
            sheetHoriz,
            sheetVert,
            printableHoriz,
            printableVert,
            gripperEdge: gripOnShort ? 'short' : 'long',
            gripperCm: safeGripper,
            marginAllSidesCm: safeMarginAll,
            requireEven,
            normalInfo: info1,
            swappedInfo: info2,
            ...chosen,
            rotated,
            itemHoriz,
            itemVert,
            efficiencyPct
        };
    }

    /**
     * Calculate book spine thickness in mm from inner sections
     * Formula: SUM((pages_i / 2) * thicknessMm_i)
     */
    static calculateBookSpineMm(sections = [], hasSpine = true) {
        if (!hasSpine || !Array.isArray(sections)) return 0;
        const total = sections.reduce((sum, sec) => {
            const pages = Math.max(0, Number(sec.pages) || 0);
            const thick = Math.max(0, Number(sec.thicknessMm) || 0);
            return sum + (pages / 2) * thick;
        }, 0);
        return +total.toFixed(2);
    }

    /**
     * Calculate flat (spread) book cover dimensions in cm (before bleed)
     */
    static calculateFlatCoverSize(jobW_cm, jobL_cm, spineMm = 0, flapCm = 0) {
        const w = Math.max(0, Number(jobW_cm) || 0);
        const l = Math.max(0, Number(jobL_cm) || 0);
        const spMm = Math.max(0, Number(spineMm) || 0);
        const flap = Math.max(0, Number(flapCm) || 0);
        const spineCm = spMm / 10;

        const coverW = +(w * 2 + spineCm + flap * 2).toFixed(2);
        const coverL = +l.toFixed(2);

        return {
            coverW,
            coverL,
            spineMm: +spMm.toFixed(2),
            spineCm: +spineCm.toFixed(2),
            flapCm: +flap.toFixed(2)
        };
    }

    /**
     * Decompose a book section's pages into Full Signatures (Sheetwise)
     * and Partial Signatures (Work & Turn where possible).
     */
    static calculateSignaturePlan(rawPages, plainLayout, evenLayout, bindingType = 'perfectBind') {
        const plainCount = plainLayout?.count || 0;
        const evenCount = evenLayout?.count || 0;
        const alerts = [];

        if (plainCount < 1) {
            return {
                valid: false,
                rawPages,
                effectivePages: rawPages,
                pagesPerSide: 0,
                pagesPerFullSig: 0,
                fullSignatures: 0,
                partialSignatures: [],
                totalSignatureGroups: 0,
                totalFoldingSigsPerBook: 0,
                netSheetsPerBook: 0,
                alerts: [{ level: 'error', text: 'ขนาดหน้าหนังสือใหญ่กว่าพื้นที่พิมพ์ของแผ่นพิมพ์ที่เลือก' }]
            };
        }

        // Folded signatures require pairs of pages per side (unless single-leaf 1 page/side for perfectBind)
        const usablePagesPerSide = plainCount > 1 && plainCount % 2 !== 0
            ? plainCount - 1
            : plainCount;
        const pagesPerFullSig = usablePagesPerSide * 2;

        if (bindingType === 'saddleStitch' && pagesPerFullSig < 4) {
            return {
                valid: false,
                rawPages,
                effectivePages: rawPages,
                pagesPerSide: usablePagesPerSide,
                pagesPerFullSig,
                fullSignatures: 0,
                partialSignatures: [],
                totalSignatureGroups: 0,
                totalFoldingSigsPerBook: 0,
                netSheetsPerBook: 0,
                alerts: [{ level: 'error', text: 'งานเย็บมุงหลังคาต้องวางได้ขั้นต่ำ 2 หน้าต่อด้าน (4 หน้าต่อยก) บนแผ่นพิมพ์' }]
            };
        }

        const minPageUnit = (pagesPerFullSig >= 4 || bindingType === 'saddleStitch') ? 4 : 2;
        const cleanPages = Math.max(minPageUnit, Math.round(Number(rawPages) || minPageUnit));
        let effectivePages = cleanPages;

        if (cleanPages % minPageUnit !== 0) {
            effectivePages = Math.ceil(cleanPages / minPageUnit) * minPageUnit;
            alerts.push({
                level: 'warn',
                text: `จำนวนหน้า (${cleanPages} หน้า) หาร ${minPageUnit} ไม่ลงตัว ระบบปัดเป็น ${effectivePages} หน้าตามหลักการจัดยกพับ (มีหน้าว่าง ${effectivePages - cleanPages} หน้า)`
            });
        }

        const fullSignatures = Math.floor(effectivePages / pagesPerFullSig);
        let remainder = effectivePages % pagesPerFullSig;
        const partialSignatures = [];

        // Decompose remainder into largest valid sub-signatures (halving down to minPageUnit)
        let candidate = Math.floor(pagesPerFullSig / 2);
        // Ensure candidate is a multiple of minPageUnit
        candidate = Math.floor(candidate / minPageUnit) * minPageUnit;

        while (remainder > 0 && candidate >= minPageUnit) {
            if (remainder >= candidate) {
                const canWorkAndTurn = evenCount >= candidate;
                const sheetsPerBook = candidate / pagesPerFullSig;
                partialSignatures.push({
                    pages: candidate,
                    method: canWorkAndTurn ? 'workAndTurn' : 'sheetwise',
                    sheetsPerBook: canWorkAndTurn ? sheetsPerBook : 1,
                    plateSets: canWorkAndTurn ? 1 : 2
                });
                remainder -= candidate;
            }
            const nextHalf = Math.floor(candidate / 2);
            candidate = nextHalf >= minPageUnit
                ? Math.floor(nextHalf / minPageUnit) * minPageUnit
                : (candidate > minPageUnit ? minPageUnit : 0);
        }

        if (remainder > 0) {
            const canWT = evenCount >= remainder;
            partialSignatures.push({
                pages: remainder,
                method: canWT ? 'workAndTurn' : 'sheetwise',
                sheetsPerBook: canWT ? remainder / pagesPerFullSig : 1,
                plateSets: canWT ? 1 : 2
            });
            remainder = 0;
        }

        const partialSheetsPerBook = partialSignatures.reduce((s, p) => s + p.sheetsPerBook, 0);
        const netSheetsPerBook = fullSignatures + partialSheetsPerBook;
        const totalFoldingSigsPerBook = fullSignatures + partialSignatures.length;

        return {
            valid: true,
            rawPages: cleanPages,
            effectivePages,
            pagesPerSide: usablePagesPerSide,
            pagesPerFullSig,
            fullSignatures,
            partialSignatures,
            totalSignatureGroups: (fullSignatures > 0 ? 1 : 0) + partialSignatures.length,
            totalFoldingSigsPerBook,
            netSheetsPerBook,
            alerts
        };
    }
}
