/**
 * CanvasLayoutView (MVC - View Layer)
 * Renders 2D press sheet imposition visualization on an HTML5 <canvas>,
 * including gripper margin, cut blocks, trim lines, optional book cover spine lines,
 * and orientation comparison (0° vs 90°).
 */

export class CanvasLayoutView {
    static draw(canvasEl, layout, options = {}) {
        if (!canvasEl || !layout) return;

        const {
            spineCm = 0,
            isBookCover = false
        } = options;

        const parent = canvasEl.parentElement;
        if (!parent) return;

        const dpr = window.devicePixelRatio || 1;
        const rect = parent.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const cssW = Math.max(260, rect.width - 16);
        const cssH = Math.max(210, rect.height - 16);

        canvasEl.width = cssW * dpr;
        canvasEl.height = cssH * dpr;
        canvasEl.style.width = `${cssW}px`;
        canvasEl.style.height = `${cssH}px`;

        const ctx = canvasEl.getContext('2d');
        ctx.scale(dpr, dpr);

        const isDark = document.documentElement.classList.contains('dark');
        ctx.clearRect(0, 0, cssW, cssH);

        const sheetHorizCm = layout.sheetHoriz || 63.5;
        const sheetVertCm = layout.sheetVert || 45.72;
        const marginAllCm = layout.marginAllSidesCm || 0;
        const gripperCm = marginAllCm > 0 ? 0 : (layout.gripperCm || 0);
        const gripOnShort = layout.gripperEdge === 'short';
        const printableVertCm = layout.printableVert || (sheetVertCm - gripperCm - marginAllCm * 2);
        const printableHorizCm = layout.printableHoriz || (sheetHorizCm - marginAllCm * 2);

        const cols = layout.cols || 0;
        const rows = layout.rows || 0;
        const itemHorizCm = layout.itemHoriz || 0;
        const itemVertCm = layout.itemVert || 0;

        const padTop = 26;
        const padBottom = 24;
        const padLeft = 36;
        const padRight = 20;

        const availW = cssW - padLeft - padRight;
        const availH = cssH - padTop - padBottom;

        const scale = Math.min(availW / sheetHorizCm, availH / sheetVertCm);
        const drawSheetW = sheetHorizCm * scale;
        const drawSheetH = sheetVertCm * scale;
        const gripperPx = gripperCm * scale;
        const printableH_px = printableVertCm * scale;
        const printableW_px = printableHorizCm * scale;

        const startX = padLeft + (availW - drawSheetW) / 2;
        const startY = padTop + (availH - drawSheetH) / 2;

        // Sheet paper background + shadow
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(15, 23, 42, 0.12)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = isDark ? '#1e293b' : '#ffffff';
        ctx.fillRect(startX, startY, drawSheetW, drawSheetH);
        ctx.restore();

        ctx.strokeStyle = isDark ? '#64748b' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(startX, startY, drawSheetW, drawSheetH);

        // Digital 4-side margin OR Offset Gripper area
        if (marginAllCm > 0) {
            const mPx = marginAllCm * scale;
            ctx.save();
            ctx.strokeStyle = isDark ? '#2dd4bf' : '#0d9488';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(startX + mPx, startY + mPx, Math.max(2, drawSheetW - mPx * 2), Math.max(2, drawSheetH - mPx * 2));
            ctx.setLineDash([]);
            ctx.restore();
        } else if (gripperPx > 0 && gripOnShort) {
            const gripperLeftX = startX + drawSheetW - gripperPx;
            ctx.fillStyle = isDark ? 'rgba(244, 63, 94, 0.22)' : 'rgba(244, 63, 94, 0.14)';
            ctx.fillRect(gripperLeftX, startY + 1, gripperPx - 1, drawSheetH - 2);
            ctx.beginPath();
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = isDark ? '#fb7185' : '#e11d48';
            ctx.lineWidth = 1.2;
            ctx.moveTo(gripperLeftX, startY);
            ctx.lineTo(gripperLeftX, startY + drawSheetH);
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (gripperPx > 0) {
            const gripperTopY = startY + drawSheetH - gripperPx;
            ctx.fillStyle = isDark ? 'rgba(244, 63, 94, 0.22)' : 'rgba(244, 63, 94, 0.14)';
            ctx.fillRect(startX + 1, gripperTopY, drawSheetW - 2, gripperPx - 1);
            ctx.beginPath();
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = isDark ? '#fb7185' : '#e11d48';
            ctx.lineWidth = 1.2;
            ctx.moveTo(startX, gripperTopY);
            ctx.lineTo(startX + drawSheetW, gripperTopY);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Imposed items grid
        if (layout.count > 0 && cols > 0 && rows > 0) {
            const itemW_px = itemHorizCm * scale;
            const itemH_px = itemVertCm * scale;
            const totalBlockW = cols * itemW_px;
            const totalBlockH = rows * itemH_px;

            const mPx = marginAllCm * scale;
            const blockStartX = marginAllCm > 0
                ? startX + mPx + Math.max(0, (printableW_px - totalBlockW) / 2)
                : startX + Math.max(0, ((gripOnShort ? printableW_px : drawSheetW) - totalBlockW) / 2);
            const blockStartY = marginAllCm > 0
                ? startY + mPx + Math.max(0, (printableH_px - totalBlockH) / 2)
                : startY + Math.max(0, (printableH_px - totalBlockH) / 2);

            let drawn = 0;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (drawn >= layout.count) break;
                    const x = blockStartX + c * itemW_px;
                    const y = blockStartY + r * itemH_px;

                    ctx.fillStyle = isDark ? 'rgba(59, 130, 246, 0.30)' : 'rgba(37, 99, 235, 0.15)';
                    ctx.fillRect(x, y, itemW_px, itemH_px);

                    ctx.strokeStyle = isDark ? '#60a5fa' : '#2563eb';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, itemW_px - 1), Math.max(1, itemH_px - 1));

                    // Bleed inner dashed trim guide
                    if (itemW_px > 26 && itemH_px > 20) {
                        ctx.strokeStyle = isDark ? 'rgba(147, 197, 253, 0.28)' : 'rgba(37, 99, 235, 0.22)';
                        ctx.setLineDash([2, 2]);
                        ctx.strokeRect(x + 3, y + 3, itemW_px - 6, itemH_px - 6);
                        ctx.setLineDash([]);
                    }

                    // Book cover spine fold lines visualization
                    if (isBookCover && itemW_px > 24 && itemH_px > 24) {
                        ctx.save();
                        ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.7)' : 'rgba(217, 119, 6, 0.7)';
                        ctx.lineWidth = 1;
                        ctx.setLineDash([3, 2]);
                        // Cover spread width is rotated ? along Horizontal : along Vertical
                        const spreadAlongHoriz = layout.rotated;
                        const spPx = Math.max(1.5, spineCm * scale);
                        if (spreadAlongHoriz) {
                            const midX = x + itemW_px / 2;
                            ctx.beginPath();
                            ctx.moveTo(midX - spPx / 2, y + 2);
                            ctx.lineTo(midX - spPx / 2, y + itemH_px - 2);
                            if (spineCm > 0.05) {
                                ctx.moveTo(midX + spPx / 2, y + 2);
                                ctx.lineTo(midX + spPx / 2, y + itemH_px - 2);
                            }
                            ctx.stroke();
                        } else {
                            const midY = y + itemH_px / 2;
                            ctx.beginPath();
                            ctx.moveTo(x + 2, midY - spPx / 2);
                            ctx.lineTo(x + itemW_px - 2, midY - spPx / 2);
                            if (spineCm > 0.05) {
                                ctx.moveTo(x + 2, midY + spPx / 2);
                                ctx.lineTo(x + itemW_px - 2, midY + spPx / 2);
                            }
                            ctx.stroke();
                        }
                        ctx.restore();
                    }

                    if (itemW_px >= 18 && itemH_px >= 14 && layout.count <= 96) {
                        ctx.fillStyle = isDark ? '#e2e8f0' : '#1e3a8a';
                        ctx.font = '600 9px Prompt, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(`${drawn + 1}`, x + itemW_px / 2, y + itemH_px / 2);
                    }
                    drawn++;
                }
            }
        } else {
            ctx.fillStyle = isDark ? '#f87171' : '#dc2626';
            ctx.font = '600 12px Prompt, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
                'ชิ้นงานใหญ่กว่าพื้นที่พิมพ์ได้จริง',
                startX + (gripOnShort ? printableW_px : drawSheetW) / 2,
                startY + printableH_px / 2
            );
        }

        // Axis dimensions
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.font = '500 10px Prompt, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
            `ด้านยาว ${sheetHorizCm.toFixed(1)} ซม. (${(sheetHorizCm / 2.54).toFixed(1)}")${gripOnShort ? ` (พิมพ์ได้ ${printableHorizCm.toFixed(1)} ซม.)` : ''}`,
            startX + drawSheetW / 2,
            startY - 6
        );

        ctx.save();
        ctx.translate(startX - 10, startY + drawSheetH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
            `ด้านสั้น ${sheetVertCm.toFixed(1)} ซม.${gripOnShort ? '' : ` (พิมพ์ได้ ${printableVertCm.toFixed(1)} ซม.)`}`,
            0,
            0
        );
        ctx.restore();

        ctx.fillStyle = marginAllCm > 0 ? (isDark ? '#5eead4' : '#0f766e') : (isDark ? '#fda4af' : '#be123c');
        ctx.font = '500 9.5px Prompt, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(
            marginAllCm > 0
                ? `ขอบพิมพ์ไม่ได้ ${marginAllCm.toFixed(1)} ซม./ด้าน (Digital) • วางเรียง ${cols} คอลัมน์ × ${rows} แถว`
                : `กริปเปอร์ ${gripperCm.toFixed(1)} ซม. (ด้าน${gripOnShort ? 'สั้น' : 'ยาว'}) • วางเรียง ${cols} คอลัมน์ × ${rows} แถว`,
            startX + drawSheetW / 2,
            startY + drawSheetH + 5
        );
    }

    static buildOrientationCompareHtml(layout, unitLabel = 'ชิ้น') {
        if (!layout || !layout.normalInfo || !layout.swappedInfo) return '';
        const n = layout.normalInfo;
        const s = layout.swappedInfo;
        const isNormalChosen = !layout.rotated;

        return `
            <div class="p-2 rounded-lg border ${isNormalChosen ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold' : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'}">
                <div class="flex items-center justify-between">
                    <span>• แนวปกติ (0°):</span>
                    <span>${n.count} ${unitLabel} (${n.cols}×${n.rows}) ${isNormalChosen ? '✓' : ''}</span>
                </div>
            </div>
            <div class="p-2 rounded-lg border ${!isNormalChosen ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold' : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'}">
                <div class="flex items-center justify-between">
                    <span>• สลับแนว (90°):</span>
                    <span>${s.count} ${unitLabel} (${s.cols}×${s.rows}) ${!isNormalChosen ? '✓' : ''}</span>
                </div>
            </div>
        `;
    }
}
