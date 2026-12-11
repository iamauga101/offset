/**
 * QuoteModalView (MVC - View Layer)
 * Manages quotation preview modal with 2 selectable formats:
 * 1) Internal Estimation Summary (default: includes production spec, cost breakdown, profit & welfare for staff)
 * 2) Customer Quote Summary (spec + selling price only)
 */

export class QuoteModalView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.internalText = '';
        this.customerText = '';
        this.activeMode = 'internal'; // 'internal' | 'customer'
    }

    init() {
        this.mountEl.innerHTML = `
            <div id="quoteModal" class="fixed inset-0 z-50 hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-xl space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                        <h3 class="text-base font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-file-invoice text-blue-600 dark:text-blue-400 mr-1.5"></i>ข้อความสรุปประเมินราคา (ส่ง LINE)
                        </h3>
                        <button id="closeQuoteModalBtn" class="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white">
                            <i class="fa-solid fa-xmark text-lg"></i>
                        </button>
                    </div>

                    <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium w-full sm:w-auto">
                        <button type="button" id="quoteModeInternalBtn" class="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition">
                            <i class="fa-solid fa-clipboard-list mr-1"></i> ส่งภายใน (มีต้นทุน+กำไร)
                        </button>
                        <button type="button" id="quoteModeCustomerBtn" class="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition">
                            <i class="fa-solid fa-user-tie mr-1"></i> ส่งลูกค้า (เฉพาะสเปค+ราคา)
                        </button>
                    </div>

                    <textarea id="quoteModalTextarea" rows="16" readonly
                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-3.5 text-xs font-mono leading-relaxed focus:outline-none"></textarea>

                    <div id="quoteModalToast" class="hidden p-2.5 rounded-xl bg-emerald-600 text-white text-xs font-medium text-center">
                        <i class="fa-solid fa-circle-check mr-1"></i> คัดลอกข้อความเรียบร้อยแล้ว!
                    </div>

                    <div class="flex justify-end space-x-2">
                        <button id="modalCopyQuoteBtn" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition">
                            <i class="fa-regular fa-copy mr-1"></i> คัดลอกข้อความนี้
                        </button>
                        <button id="closeQuoteModalFooterBtn" class="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-medium transition">
                            ปิดหน้าต่าง
                        </button>
                    </div>
                </div>
            </div>
        `;

        const modal = this.mountEl.querySelector('#quoteModal');
        this.mountEl.querySelector('#closeQuoteModalBtn').addEventListener('click', () => this.close());
        this.mountEl.querySelector('#closeQuoteModalFooterBtn').addEventListener('click', () => this.close());
        this.mountEl.querySelector('#quoteModeInternalBtn').addEventListener('click', () => this.setMode('internal'));
        this.mountEl.querySelector('#quoteModeCustomerBtn').addEventListener('click', () => this.setMode('customer'));
        this.mountEl.querySelector('#modalCopyQuoteBtn').addEventListener('click', () => {
            this.copyToClipboard(this.mountEl.querySelector('#quoteModalToast'));
        });
        modal.addEventListener('click', e => {
            if (e.target === modal) this.close();
        });
        this._syncModeUI();
    }

    setQuoteText(internalText, customerText = '') {
        this.internalText = internalText || '';
        this.customerText = customerText || internalText || '';
        this._syncModeUI();
    }

    setMode(mode) {
        this.activeMode = mode === 'customer' ? 'customer' : 'internal';
        this._syncModeUI();
    }

    getCurrentText() {
        return this.activeMode === 'customer' ? this.customerText : this.internalText;
    }

    _syncModeUI() {
        const ta = this.mountEl.querySelector('#quoteModalTextarea');
        if (ta) ta.value = this.getCurrentText();

        const btnInt = this.mountEl.querySelector('#quoteModeInternalBtn');
        const btnCus = this.mountEl.querySelector('#quoteModeCustomerBtn');
        const onCls = 'flex-1 sm:flex-initial px-3 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm transition';
        const offCls = 'flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition';
        if (btnInt) btnInt.className = this.activeMode === 'internal' ? onCls : offCls;
        if (btnCus) btnCus.className = this.activeMode === 'customer' ? onCls : offCls;
    }

    open(internalText, customerText = '') {
        if (typeof internalText === 'string') {
            this.activeMode = 'internal';
            this.setQuoteText(internalText, customerText);
        }
        const modal = this.mountEl.querySelector('#quoteModal');
        if (modal) modal.classList.remove('hidden');
    }

    close() {
        const modal = this.mountEl.querySelector('#quoteModal');
        if (modal) modal.classList.add('hidden');
    }

    async copyToClipboard(toastEl = null) {
        const text = this.getCurrentText();
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (_) { /* fallback below */ }
        }
        if (!copied) {
            const ta = this.mountEl.querySelector('#quoteModalTextarea');
            if (ta) {
                const modal = this.mountEl.querySelector('#quoteModal');
                const wasHidden = modal.classList.contains('hidden');
                if (wasHidden) modal.classList.remove('hidden');
                ta.value = text;
                ta.select();
                ta.setSelectionRange(0, 99999);
                try {
                    document.execCommand('copy');
                } catch (_) { /* ignore */ }
                if (wasHidden) modal.classList.add('hidden');
            }
        }

        if (toastEl) {
            toastEl.classList.remove('hidden');
            clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2500);
        }
    }
}
