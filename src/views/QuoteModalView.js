/**
 * QuoteModalView (MVC - View Layer)
 * Manages quotation preview modal and clipboard copying for LINE / customer quotes.
 */

export class QuoteModalView {
    constructor(mountEl) {
        this.mountEl = mountEl;
        this.quoteText = '';
    }

    init() {
        this.mountEl.innerHTML = `
            <div id="quoteModal" class="fixed inset-0 z-50 hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                        <h3 class="text-base font-bold text-slate-900 dark:text-white">
                            <i class="fa-solid fa-file-invoice text-blue-600 dark:text-blue-400 mr-1.5"></i>ข้อความสำหรับส่งใบเสนอราคา
                        </h3>
                        <button id="closeQuoteModalBtn" class="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white">
                            <i class="fa-solid fa-xmark text-lg"></i>
                        </button>
                    </div>
                    <textarea id="quoteModalTextarea" rows="13" readonly
                        class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-3.5 text-xs sm:text-sm font-mono focus:outline-none"></textarea>
                    <div class="flex justify-end space-x-2">
                        <button id="modalCopyQuoteBtn" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition">
                            <i class="fa-regular fa-copy mr-1"></i> คัดลอกข้อความ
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
        this.mountEl.querySelector('#modalCopyQuoteBtn').addEventListener('click', () => this.copyToClipboard());
        modal.addEventListener('click', e => {
            if (e.target === modal) this.close();
        });
    }

    setQuoteText(text) {
        this.quoteText = text || '';
        const ta = this.mountEl.querySelector('#quoteModalTextarea');
        if (ta) ta.value = this.quoteText;
    }

    open(text) {
        if (typeof text === 'string') this.setQuoteText(text);
        const modal = this.mountEl.querySelector('#quoteModal');
        if (modal) modal.classList.remove('hidden');
    }

    close() {
        const modal = this.mountEl.querySelector('#quoteModal');
        if (modal) modal.classList.add('hidden');
    }

    async copyToClipboard(toastEl = null) {
        const text = this.quoteText;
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
