/* =====================================================================
 * 1. JSON形式のテンプレート設定
 * ===================================================================== */
const templateDataElement = document.getElementById('card-template-data');
if (!templateDataElement) throw new Error('card-template-data のJSON設定が見つかりません');
const TEMPLATE_DATA = JSON.parse(templateDataElement.textContent);
if (!Array.isArray(TEMPLATE_DATA.templates) || !TEMPLATE_DATA.layouts) {
    throw new Error('テンプレートJSONの形式が正しくありません');
}
const CARD_TYPES = TEMPLATE_DATA.templates;

        /* =====================================================================
         * 3. 入力内容と現在選択中のタイプを管理する状態オブジェクト
         * ===================================================================== */
        const state = {
            typeId: '',
            name: '',
            xid: '',
            age: '',
            gender: '',
            oshiList: [''],
            musicList: [''],
            message: '',
            year: '',
            month: '',
            day: ''
        };

        let canvas = null;
        let ctx = null;
        let currentStep = 'type';
        let mobileSwitchAnimationHandler = null;
        const baseImg = new Image();
        let baseImgLoaded = false;

        // 配列内の空欄を除いて「 / 」で連結するヘルパー関数
        function joinListForCard(list, maxCount) {
            return (list || [])
                .map(s => truncateWeightedText((s || '').trim(), maxCount))
                .filter(Boolean)
                .join(' / ');
        }

        function getWeightedCharacterCount(text) {
            let count = 0;
            for (const char of text || '') {
                const code = char.codePointAt(0);
                const isHalfWidth = code <= 0x007F
                    || (code >= 0xFF61 && code <= 0xFFDC);
                count += isHalfWidth ? 0.5 : 1;
            }
            return count;
        }

        function truncateWeightedText(text, maxCount) {
            let count = 0;
            let result = '';
            for (const char of text || '') {
                const code = char.codePointAt(0);
                const isHalfWidth = code <= 0x007F
                    || (code >= 0xFF61 && code <= 0xFFDC);
                const weight = isHalfWidth ? 0.5 : 1;
                if (count + weight > maxCount) break;
                result += char;
                count += weight;
            }
            return result;
        }

        function updateMusicWarning(input, warning) {
            if (!warning) return;
            warning.classList.toggle('hidden', getWeightedCharacterCount(input.value) <= 15);
        }

        // 推しキャラ・推し曲の入力ボックスを動的生成する関数（最大3つ）
        function renderDynamicInputs(listKey, containerId, addBtnId, placeholderPrefix) {
            const container = document.getElementById(containerId);
            const addBtn = document.getElementById(addBtnId);
            if (!container) return;

            if (!Array.isArray(state[listKey]) || state[listKey].length === 0) {
                state[listKey] = [''];
            }
            const list = state[listKey];
            container.innerHTML = '';
            const oshiExamples = ['博麗霊夢', '霧雨魔理沙', 'フランちゃん'];
            const musicExamples = ['亡き王女の為のセプテット', 'ナイトオブナイツ', 'Bad Apple!!'];

            list.forEach((val, idx) => {
                const group = document.createElement('div');
                group.className = 'space-y-1';

                const row = document.createElement('div');
                row.className = 'flex items-center gap-2';

                const input = document.createElement('input');
                input.type = 'text';
                input.maxLength = 30;
                if (listKey === 'oshiList' || listKey === 'musicList') {
                    input.value = truncateWeightedText(val || '', 15);
                    state[listKey][idx] = input.value;
                } else {
                    input.value = val || '';
                }
                input.placeholder = listKey === 'oshiList'
                    ? (oshiExamples[idx] || placeholderPrefix)
                    : (musicExamples[idx] || placeholderPrefix);
                input.className = 'flex-1 px-3.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm font-shippori focus:outline-none focus:ring-2 focus:ring-stone-800/20 focus:border-stone-800 transition';
                input.addEventListener('input', (e) => {
                    const maxCount = listKey === 'oshiList' ? 15 : 15;
                    const attemptedCount = getWeightedCharacterCount(e.target.value);
                    if (attemptedCount > maxCount) {
                        e.target.value = truncateWeightedText(e.target.value, maxCount);
                    }
                    state[listKey][idx] = e.target.value;
                    if (listKey === 'musicList' || listKey === 'oshiList') {
                        warning.classList.toggle('hidden', attemptedCount <= maxCount);
                    }
                    drawCard();
                });

                row.appendChild(input);

                let warning = null;
                if (listKey === 'musicList' || listKey === 'oshiList') {
                    warning = document.createElement('span');
                    warning.className = 'block text-xs font-bold text-red-600';
                    warning.textContent = '文字数が多すぎます';
                    warning.setAttribute('role', 'status');
                    warning.setAttribute('aria-live', 'polite');
                    warning.classList.add('hidden');
                }

                if (list.length > 1) {
                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'motion-btn w-9 h-9 rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-800 border border-stone-200 flex items-center justify-center shrink-0';
                    delBtn.title = '削除';
                    delBtn.setAttribute('aria-label', `${placeholderPrefix} ${idx + 1} を削除`);
                    delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                    delBtn.addEventListener('click', () => {
                        state[listKey].splice(idx, 1);
                        if (state[listKey].length === 0) state[listKey] = [''];
                        renderDynamicInputs(listKey, containerId, addBtnId, placeholderPrefix);
                        drawCard();
                    });
                    row.appendChild(delBtn);
                }

                group.appendChild(row);
                if (warning) {
                    group.appendChild(warning);
                    updateMusicWarning(input, warning);
                }
                container.appendChild(group);
            });

            if (addBtn) {
                const isMax = list.length >= 3;
                addBtn.disabled = isMax;
                addBtn.classList.toggle('opacity-40', isMax);
                addBtn.classList.toggle('cursor-not-allowed', isMax);
            }
        }

        function setTodayDate() {
            const now = new Date();
            state.year = String(now.getFullYear());
            state.month = String(now.getMonth() + 1);
            state.day = String(now.getDate());
        }

        /* =====================================================================
         * 4. 台紙画像の読み込み処理
         * ===================================================================== */
        function loadCardType(typeId) {
            const target = CARD_TYPES.find(t => t.id === typeId) || CARD_TYPES[0];
            state.typeId = target.id;
            baseImgLoaded = false;
            updateTypeButtonsUI();

            baseImg.onload = () => {
                baseImgLoaded = true;
                canvas.width = baseImg.naturalWidth;
                canvas.height = baseImg.naturalHeight;
                const sizeLabel = document.getElementById('canvas-size-label');
                if (sizeLabel) sizeLabel.textContent = `${canvas.width}×${canvas.height}px`;

                canvas.classList.remove('canvas-fade');
                void canvas.offsetWidth;
                canvas.classList.add('canvas-fade');

                drawCard();
            };

            baseImg.onerror = () => {
                baseImgLoaded = false;
                console.error(`台紙画像を読み込めません: ${target.backgroundImage}`);
                drawCard();
            };

            baseImg.src = target.backgroundImage;
        }

        function buildTypeButtons() {
            const wrap = document.getElementById('type-buttons');
            if (!wrap) return;
            wrap.innerHTML = '';

            const createButton = (t) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.typeId = t.id;
                btn.setAttribute('aria-label', t.name);
                btn.innerHTML = `
                    <img src="${t.backgroundImage}" alt="" class="w-full aspect-[2693/3811] object-cover rounded-lg border border-stone-200 bg-stone-100">
                `;
                btn.className = 'template-choice min-w-0 p-1 rounded-lg bg-white border border-stone-200 shadow-sm';
                btn.addEventListener('click', () => {
                    if (state.typeId === t.id) {
                        state.typeId = '';
                        updateTypeButtonsUI();
                        return;
                    }
                    loadCardType(t.id);
                });
                return btn;
            };

            CARD_TYPES.forEach((type, index) => {
                wrap.appendChild(createButton(type));
                if (index === 0) {
                    const spacer = document.createElement('span');
                    spacer.setAttribute('aria-hidden', 'true');
                    wrap.appendChild(spacer);
                }
            });

            updateTypeButtonsUI();
        }

        function setMobileSwitchVisibility(button, isVisible) {
            const image = button.querySelector('img');
            if (!image) {
                console.error('mobile-btn-switch 内の画像が見つかりません');
                return;
            }

            const isHidden = button.classList.contains('hidden');
            const isFocusingOut = button.classList.contains('is-focusing-out');
            if ((isVisible && !isHidden && !isFocusingOut) || (!isVisible && (isHidden || isFocusingOut))) {
                return;
            }

            if (mobileSwitchAnimationHandler) {
                image.removeEventListener('animationend', mobileSwitchAnimationHandler);
                mobileSwitchAnimationHandler = null;
            }
            button.classList.remove('is-focusing-out');
            image.classList.remove('focus-in', 'focus-out');

            if (isVisible) {
                button.classList.remove('hidden');
                void image.offsetWidth;
                image.classList.add('focus-in');
                return;
            }

            if (button.classList.contains('hidden')) return;

            button.classList.add('is-focusing-out');
            void image.offsetWidth;
            mobileSwitchAnimationHandler = event => {
                if (event.target !== image || event.animationName !== 'focus-out') return;
                button.classList.add('hidden');
                button.classList.remove('is-focusing-out');
                image.classList.remove('focus-out');
                image.removeEventListener('animationend', mobileSwitchAnimationHandler);
                mobileSwitchAnimationHandler = null;
            };
            image.addEventListener('animationend', mobileSwitchAnimationHandler);
            image.classList.add('focus-out');
        }

        function updateTypeButtonsUI() {
            const wrap = document.getElementById('type-buttons');
            if (wrap) wrap.classList.toggle('has-selection', Boolean(state.typeId));

            document.querySelectorAll('#type-buttons button').forEach(btn => {
                const active = btn.dataset.typeId === state.typeId;
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                btn.classList.toggle('is-selected', active);
            });
            const nextButton = document.getElementById('mobile-btn-switch');
            if (nextButton) {
                const hasType = Boolean(state.typeId);
                nextButton.disabled = !hasType;
                setMobileSwitchVisibility(
                    nextButton,
                    currentStep === 'form' || (currentStep === 'type' && hasType)
                );
            }
            document.querySelectorAll('[data-menu-step="form"], [data-menu-step="preview"]').forEach(button => {
                button.disabled = !state.typeId;
            });
        }

        /* =====================================================================
         * 5. 文字列を指定した最大横幅（maxWidth）で自動改行する関数
         * ===================================================================== */
        function wrapText(text, maxWidth) {
            const rawLines = (text || '').split(/\r?\n/);
            const lines = [];

            for (const raw of rawLines) {
                let current = '';
                for (const ch of raw) {
                    const test = current + ch;
                    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
                        lines.push(current);
                        current = ch;
                    } else {
                        current = test;
                    }
                }
                if (current.length > 0) {
                    lines.push(current);
                }
            }
            return lines;
        }

        function normalizeMessage(value) {
            const normalized = (value || '').replace(/\r\n?/g, '\n');
            const limited = Array.from(normalized).slice(0, 36).join('');
            return limited.split('\n').slice(0, 2).join('\n');
        }

        /* =====================================================================
         * 6. メイン描画処理
         * ===================================================================== */
        function drawCard() {
            if (!canvas || !ctx) return;
            const W = canvas.width;
            const H = canvas.height;

            ctx.clearRect(0, 0, W, H);

            if (baseImgLoaded) {
                ctx.drawImage(baseImg, 0, 0, W, H);
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, W, H);
                ctx.fillStyle = '#a8a29e';
                ctx.font = '600 22px "Shippori Mincho", serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('台紙画像を読み込み中...', W / 2, H / 2);
            }

            const template = CARD_TYPES.find(item => item.id === state.typeId) || CARD_TYPES[0];
            const layout = TEMPLATE_DATA.layouts[template.layoutId];
            if (!layout) throw new Error(`テンプレート ${template.id} のレイアウト設定が見つかりません`);
            ctx.textBaseline = 'middle';

            const fieldKeys = new Set([
                ...Object.keys(layout.fields),
                ...Object.keys(template.fields || {})
            ]);
            fieldKeys.forEach(key => {
                let value = '';
                if (key === 'oshi') {
                    value = joinListForCard(state.oshiList, 15);
                } else if (key === 'music') {
                    value = joinListForCard(state.musicList, 15);
                } else if (key === 'xid') {
                    const xid = Array.from((state.xid || '').trim().replace(/^@+/, '')).slice(0, 20).join('');
                    value = xid ? `@${xid}` : '';
                } else if (key === 'name') {
                    value = truncateWeightedText((state.name || '').trim(), 10);
                } else if (key === 'message') {
                    value = normalizeMessage((state.message || '').trim());
                } else {
                    value = (state[key] || '').trim();
                }
                if (!value) return;

                const cfg = { ...layout.fields[key], ...(template.fields?.[key] || {}) };
                const scaleX = W / template.baseSize.width;
                const scaleY = H / template.baseSize.height;
                const fontSize = cfg.fontSize * scaleX;
                const lineHeight = fontSize * 1.38;
                const drawX = cfg.x * scaleX;
                const drawY = cfg.y * scaleY;
                const maxW = cfg.maxWidth * scaleX;

                ctx.font = `600 ${fontSize}px "Shippori Mincho", serif`;
                ctx.textAlign = cfg.textAlign || 'center';
                ctx.fillStyle = cfg.color || template.textColor;

                let lines = wrapText(value, maxW);
                if (key === 'message') lines = lines.slice(0, 2);
                const totalH = (lines.length - 1) * lineHeight;
                const startY = cfg.direction === 'up'
                    ? drawY - totalH
                    : cfg.direction === 'down'
                        ? drawY
                        : drawY - totalH / 2;

                lines.forEach((line, idx) => {
                    ctx.fillText(line, drawX, startY + idx * lineHeight);
                });
            });
        }

        /* =====================================================================
         * 7. 保存・X投稿・通知・リセット機能
         * ===================================================================== */
        function showToast(msg) {
            const toast = document.getElementById('toast');
            const toastText = document.getElementById('toast-text');
            if (!toast || !toastText) return;
            toastText.textContent = msg;
            toast.classList.remove('hidden');
            clearTimeout(window._toastTimer);
            window._toastTimer = setTimeout(() => toast.classList.add('hidden'), 2200);
        }

        function downloadImage() {
            if (!canvas) return;
            try {
                const link = document.createElement('a');
                link.download = `touhou-intro-card-${state.typeId}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                showToast('画像を保存');
            } catch (err) {
                console.error(err);
                showToast('画像の保存に失敗しました');
            }
        }

        function openSaveModal() {
            if (!canvas) return;
            const modalImg = document.getElementById('modal-image');
            const modal = document.getElementById('save-modal');
            try {
                if (modalImg) modalImg.src = canvas.toDataURL('image/png');
                if (modal) modal.classList.remove('hidden');
            } catch (err) {
                console.error(err);
                showToast('表示用画像の生成に失敗しました');
            }
        }

        function openXPost() {
            const lines = ['【東方自己紹介カード】'];
            lines.push('', '#東方好きと繋がりたい');
            lines.push('', '#東方自己紹介カード #東方自己紹介カードメーカー');
            lines.push('', 'https:/link-A');
            const intentUrl = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(lines.join('\n'));
            window.open(intentUrl, '_blank', 'noopener,noreferrer');
        }

        function updateBreadcrumb(step) {
            const list = document.getElementById('breadcrumb-items');
            if (!list) return;

            const trails = {
                home: [{ label: 'ホーム', step: 'home' }],
                type: [
                    { label: 'ホーム', step: 'home' },
                    { label: 'テンプレート選択', step: 'type' }
                ],
                form: [
                    { label: 'ホーム', step: 'home' },
                    { label: 'テンプレート選択', step: 'type' },
                    { label: '入力フォーム', step: 'form' }
                ],
                preview: [
                    { label: 'ホーム', step: 'home' },
                    { label: 'テンプレート選択', step: 'type' },
                    { label: '入力フォーム', step: 'form' },
                    { label: 'プレビュー', step: 'preview' }
                ]
            };
            const trail = trails[step] || trails.home;
            list.replaceChildren();

            trail.forEach((item, index) => {
                const listItem = document.createElement('li');
                listItem.className = 'breadcrumb-item';
                if (index === trail.length - 1) {
                    const current = document.createElement('span');
                    current.textContent = item.label;
                    current.setAttribute('aria-current', 'page');
                    listItem.appendChild(current);
                } else {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.dataset.breadcrumbStep = item.step;
                    button.textContent = item.label;
                    listItem.appendChild(button);
                }
                list.appendChild(listItem);
            });
        }

        /* =====================================================================
         * 8. スマホ用タブ切替
         * ===================================================================== */
        function switchStep(step) {
            if ((step === 'form' || step === 'preview') && !state.typeId) return;

            const panelHome = document.getElementById('panel-home');
            const panelTypes = document.getElementById('panel-types');
            const panelForm = document.getElementById('panel-form');
            const panelPreview = document.getElementById('panel-preview');
            const mobileTabs = document.getElementById('mobile-tabs');
            const mobileBtn = document.getElementById('mobile-btn-switch');
            const mobileBack = document.getElementById('mobile-btn-back');
            const panelProfile = document.getElementById('panel-profile');
            const footer = document.getElementById('page-footer');

            if (!panelHome || !panelTypes || !panelProfile || !panelForm || !panelPreview || !mobileTabs || !mobileBtn || !mobileBack || !footer) return;
            currentStep = step;
            updateBreadcrumb(step);
            updateTypeButtonsUI();
            document.body.dataset.step = step;
            footer.classList.toggle('hidden', step !== 'preview' && step !== 'home');

            if (step === 'home') {
                panelHome.classList.remove('hidden');
                panelForm.classList.add('hidden');
                panelTypes.classList.add('hidden');
                panelProfile.classList.add('hidden');
                panelPreview.classList.add('hidden');
                mobileTabs.classList.add('hidden');
                mobileBack.classList.add('hidden');
            } else if (step === 'type') {
                panelHome.classList.add('hidden');
                panelForm.classList.remove('hidden');
                panelTypes.classList.remove('hidden');
                panelProfile.classList.add('hidden');
                panelPreview.classList.add('hidden');
                mobileTabs.classList.add('hidden');
                mobileBack.classList.remove('hidden');
                switchTab('form');
                mobileBtn.dataset.target = 'form';
                mobileBack.dataset.target = 'home';
            } else if (step === 'form') {
                panelHome.classList.add('hidden');
                panelForm.classList.remove('hidden');
                panelTypes.classList.add('hidden');
                panelProfile.classList.remove('hidden');
                panelPreview.classList.add('hidden');
                mobileTabs.classList.remove('hidden');
                mobileBack.classList.remove('hidden');
                switchTab('form');
                mobileBtn.dataset.target = 'preview';
                mobileBack.dataset.target = 'type';
            } else {
                panelHome.classList.add('hidden');
                panelTypes.classList.add('hidden');
                panelProfile.classList.add('hidden');
                mobileTabs.classList.remove('hidden');
                mobileBack.classList.add('hidden');
                switchTab('preview');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function setSiteMenuOpen(isOpen) {
            const menu = document.getElementById('site-menu');
            const toggle = document.getElementById('site-menu-toggle');
            const closeButton = document.getElementById('site-menu-close');
            if (!menu || !toggle) return;

            menu.classList.toggle('hidden', !isOpen);
            menu.setAttribute('aria-hidden', String(!isOpen));
            toggle.setAttribute('aria-expanded', String(isOpen));
            if (isOpen) {
                if (closeButton) closeButton.focus();
            } else {
                toggle.focus();
            }
        }

        function switchTab(tab) {
            const panelForm = document.getElementById('panel-form');
            const panelPreview = document.getElementById('panel-preview');
            const tabForm = document.getElementById('tab-form');
            const tabPreview = document.getElementById('tab-preview');

            if (!panelForm || !panelPreview || !tabForm || !tabPreview) return;

            if (tab === 'form') {
                panelForm.classList.remove('hidden');
                panelPreview.classList.add('hidden');
                tabForm.className = 'py-2.5 text-center border-b-2 border-[#A60000] text-[#A60000] bg-white transition';
                tabPreview.className = 'py-2.5 text-center border-b-2 border-transparent text-stone-500 transition';
            } else {
                panelForm.classList.add('hidden');
                panelPreview.classList.remove('hidden');
                tabPreview.className = 'py-2.5 text-center border-b-2 border-[#A60000] text-[#A60000] bg-white transition';
                tabForm.className = 'py-2.5 text-center border-b-2 border-transparent text-stone-500 transition';
                drawCard();
            }
        }

        /* =====================================================================
         * 9. イベントリスナーの登録
         * ===================================================================== */
        function bindEvents() {
            const fields = [
                ['input-name', 'name'],
                ['input-xid', 'xid'],
                ['input-age', 'age'],
                ['input-gender', 'gender'],
                ['input-message', 'message']
            ];

            fields.forEach(([id, key]) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.addEventListener('input', () => {
                    if (key === 'name') {
                        const attemptedCount = getWeightedCharacterCount(el.value);
                        if (attemptedCount > 10) {
                            el.value = truncateWeightedText(el.value, 10);
                        }
                        const warning = document.getElementById('name-limit-warning');
                        if (warning) {
                            warning.classList.toggle('hidden', attemptedCount <= 10);
                        }
                    }
                    if (key === 'xid') {
                        el.value = el.value.replace(/^@+/, '').slice(0, 20);
                    }
                    if (key === 'message') {
                        const normalized = normalizeMessage(el.value);
                        if (el.value !== normalized) el.value = normalized;
                        const warning = document.getElementById('message-limit-warning');
                        if (warning) {
                            warning.classList.toggle('hidden', Array.from(normalized).length < 36);
                        }
                    }
                    state[key] = key === 'xid' ? el.value.replace(/^@+/, '') : el.value;
                    if (key === 'xid' && el.value !== state[key]) el.value = state[key];
                    drawCard();
                });
                if (key === 'message') {
                    el.addEventListener('keydown', event => {
                        if (event.key !== 'Enter') return;
                        const newlineCount = (el.value.match(/\n/g) || []).length;
                        if (newlineCount >= 1) event.preventDefault();
                    });
                    el.addEventListener('paste', event => {
                        const pasted = event.clipboardData?.getData('text') || '';
                        const start = el.selectionStart ?? el.value.length;
                        const end = el.selectionEnd ?? start;
                        const projected = el.value.slice(0, start) + pasted + el.value.slice(end);
                        if (Array.from(projected.replace(/\r\n?/g, '\n')).length >= 36) {
                            const warning = document.getElementById('message-limit-warning');
                            if (warning) warning.classList.remove('hidden');
                        }
                    });
                }
            });

            const bindClick = (id, handler) => {
                const el = document.getElementById(id);
                if (el) el.addEventListener('click', handler);
            };

            bindClick('btn-download', downloadImage);
            bindClick('btn-modal-open', openSaveModal);
            bindClick('back-to-top', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
            bindClick('site-menu-toggle', () => setSiteMenuOpen(true));
            bindClick('site-menu-close', () => setSiteMenuOpen(false));
            bindClick('site-menu-backdrop', () => setSiteMenuOpen(false));
            document.querySelectorAll('.site-menu-links a').forEach(link => {
                link.addEventListener('click', () => setSiteMenuOpen(false));
            });
            document.querySelectorAll('[data-menu-step]').forEach(button => {
                button.addEventListener('click', () => {
                    const targetStep = button.dataset.menuStep;
                    if (!targetStep || button.disabled) return;
                    setSiteMenuOpen(false);
                    switchStep(targetStep);
                });
            });
            const breadcrumbList = document.getElementById('breadcrumb-items');
            if (breadcrumbList) {
                breadcrumbList.addEventListener('click', event => {
                    const button = event.target.closest('button[data-breadcrumb-step]');
                    if (button) switchStep(button.dataset.breadcrumbStep);
                });
            }
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !document.getElementById('site-menu')?.classList.contains('hidden')) {
                    setSiteMenuOpen(false);
                }
            });
            bindClick('btn-modal-close', () => {
                const modal = document.getElementById('save-modal');
                if (modal) modal.classList.add('hidden');
            });

            const backToTop = document.getElementById('back-to-top');
            if (backToTop) {
                const updateBackToTopVisibility = () => {
                    backToTop.classList.toggle('is-visible', window.scrollY > 240);
                };
                window.addEventListener('scroll', updateBackToTopVisibility, { passive: true });
                updateBackToTopVisibility();
            }

            const modalEl = document.getElementById('save-modal');
            if (modalEl) {
                modalEl.addEventListener('click', (e) => {
                    if (e.target.id === 'save-modal') e.currentTarget.classList.add('hidden');
                });
            }

            bindClick('btn-post-x', openXPost);
            bindClick('preview-back-button', () => switchStep('form'));
            bindClick('home-template-1', () => {
                state.typeId = '';
                updateTypeButtonsUI();
                switchStep('type');
            });

            bindClick('btn-add-oshi', () => {
                if (!Array.isArray(state.oshiList)) state.oshiList = [''];
                if (state.oshiList.length >= 3) return;
                state.oshiList.push('');
                renderDynamicInputs('oshiList', 'list-oshi', 'btn-add-oshi', '推しキャラ');
                drawCard();
            });

            bindClick('btn-add-music', () => {
                if (!Array.isArray(state.musicList)) state.musicList = [''];
                if (state.musicList.length >= 3) return;
                state.musicList.push('');
                renderDynamicInputs('musicList', 'list-music', 'btn-add-music', '推し曲');
                drawCard();
            });

            bindClick('tab-form', () => switchStep(currentStep === 'type' ? 'type' : 'form'));
            bindClick('tab-preview', () => switchStep('preview'));

            const mobileBtn = document.getElementById('mobile-btn-switch');
            if (mobileBtn) {
                mobileBtn.dataset.target = 'preview';
                mobileBtn.addEventListener('click', () => {
                    if (mobileBtn.dataset.target === 'preview') {
                        switchStep('preview');
                    } else if (mobileBtn.dataset.target === 'form') {
                        switchStep('form');
                    }
                });
            }

            const mobileBackBtn = document.getElementById('mobile-btn-back');
            if (mobileBackBtn) {
                mobileBackBtn.addEventListener('click', () => {
                    if (mobileBackBtn.dataset.target === 'home') switchStep('home');
                    else if (mobileBackBtn.dataset.target === 'type') switchStep('type');
                });
            }
        }

        /* =====================================================================
         * 10. ページ読み込み完了時の初期化処理
         * ===================================================================== */
        window.addEventListener('load', () => {
            const splash = document.getElementById('opening-splash');
            if (splash) {
                document.body.classList.add('splash-active');
                const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                const logoDuration = reduceMotion ? 350 : 1550;
                const fadeDuration = reduceMotion ? 180 : 450;

                window.setTimeout(() => {
                    splash.classList.add('is-leaving');
                    window.setTimeout(() => {
                        splash.remove();
                        document.body.classList.remove('splash-active');
                    }, fadeDuration);
                }, logoDuration);
            }

            canvas = document.getElementById('card-canvas');
            if (!canvas) {
                console.error('card-canvas 要素が見つかりません');
                return;
            }
            ctx = canvas.getContext('2d');

            // 描画用キャンバスの初期サイズ。台紙画像の読み込み後は画像本来のサイズに置き換わる。
            canvas.width = 768;
            canvas.height = 1086;

            setTodayDate();
            buildTypeButtons();
            renderDynamicInputs('oshiList', 'list-oshi', 'btn-add-oshi', '推しキャラ');
            renderDynamicInputs('musicList', 'list-music', 'btn-add-music', '推し曲');
            bindEvents();
            switchStep('home');

            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(drawCard);
            } else {
                drawCard();
            }
        });
