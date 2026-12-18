/* =====================================================================
         * 1. 台紙タイプ設定（imageフォルダ内の全台紙画像）
         * ===================================================================== */
        const CARD_TYPES = [
            { id: 'type1', label: 'タイプ1', src: 'image/type1.png' },
            { id: 'type2_a', label: 'タイプ2-A', src: 'image/type2_A.png' },
            { id: 'type2_b', label: 'タイプ2-B', src: 'image/type2_B.png' },
            { id: 'type3_a', label: 'タイプ3-A', src: 'image/type3_A.png' },
            { id: 'type3_b', label: 'タイプ3-B', src: 'image/type3_B.png' },
            { id: 'type4_a', label: 'タイプ4-A', src: 'image/type4_A.png' },
            { id: 'type4_b', label: 'タイプ4-B', src: 'image/type4_B.png' },
            { id: 'type5_a', label: 'タイプ5-A', src: 'image/type5_A.png' },
            { id: 'type5_b', label: 'タイプ5-B', src: 'image/type5_B.png' },
            { id: 'type6_a', label: 'タイプ6-A', src: 'image/type6_A.png' },
            { id: 'type6_b', label: 'タイプ6-B', src: 'image/type6_B.png' }
        ];
        const CARD_TYPE_TEXT_COLORS = {
            type1: '#000000',
            type2: '#600606',
            type3: '#925F04',
            type4: '#032653',
            type5: '#114B49',
            type6: '#B43E1A'
        };

        /* =====================================================================
         * 2. 文字の配置・初期サイズ設定（画像サイズに対する割合 % で指定）
         * ===================================================================== */
        const LAYOUT = {
            name:    { x: 50,   y: 31.5, size: 4.0, align: 'center', maxW: 60 },
            xid:     { x: 50,   y: 40.3, size: 2.8, align: 'center', maxW: 60 },
            age:     { x: 34,   y: 48.0, size: 2.8, align: 'center', maxW: 26 },
            gender:  { x: 66,   y: 48.0, size: 2.8, align: 'center', maxW: 26 },
            oshi:    { x: 50,   y: 56.0, size: 2.7, align: 'center', maxW: 58 },
            music:   { x: 50,   y: 64.0, size: 2.5, align: 'center', maxW: 58 },
            message: { x: 50,   y: 76.5, size: 2.5, align: 'center', maxW: 58, valign: 'bottom' },
            year:    { x: 65.0, y: 83.0, size: 2.0, align: 'right',  maxW: 12 },
            month:   { x: 69.5, y: 83.0, size: 2.0, align: 'right',  maxW: 8  },
            day:     { x: 74.4, y: 83.0, size: 2.0, align: 'right',  maxW: 8  }
        };

        /* =====================================================================
         * 3. 入力内容と現在選択中のタイプ・文字サイズを管理する状態オブジェクト
         * ===================================================================== */
        const state = {
            typeId: CARD_TYPES[0].id,
            name: '',
            xid: '',
            age: '',
            gender: '',
            oshiList: [''],
            musicList: [''],
            message: '',
            year: '',
            month: '',
            day: '',
            sizes: Object.fromEntries(
                Object.keys(LAYOUT).map(k => [k, LAYOUT[k].size])
            )
        };

        let canvas = null;
        let ctx = null;
        const baseImg = new Image();
        let baseImgLoaded = false;

        // 配列内の空欄を除いて「 / 」で連結するヘルパー関数
        function joinListForCard(list) {
            return (list || [])
                .map(s => (s || '').trim())
                .filter(Boolean)
                .join(' / ');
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
                const row = document.createElement('div');
                row.className = 'flex items-center gap-2';

                const input = document.createElement('input');
                input.type = 'text';
                input.maxLength = 30;
                input.value = val || '';
                input.placeholder = listKey === 'oshiList'
                    ? (oshiExamples[idx] || placeholderPrefix)
                    : (musicExamples[idx] || placeholderPrefix);
                input.className = 'flex-1 px-3.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm font-shippori focus:outline-none focus:ring-2 focus:ring-stone-800/20 focus:border-stone-800 transition';
                input.addEventListener('input', (e) => {
                    state[listKey][idx] = e.target.value;
                    drawCard();
                });

                row.appendChild(input);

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

                container.appendChild(row);
            });

            if (addBtn) {
                const isMax = list.length >= 3;
                addBtn.disabled = isMax;
                addBtn.classList.toggle('opacity-40', isMax);
                addBtn.classList.toggle('cursor-not-allowed', isMax);
            }
        }

        function setTypeStatus(text) {
            const el = document.getElementById('type-status');
            if (el) el.textContent = text;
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
            setTypeStatus('読込中...');
            updateTypeButtonsUI();

            baseImg.onload = () => {
                baseImgLoaded = true;
                canvas.width = baseImg.naturalWidth;
                canvas.height = baseImg.naturalHeight;
                const sizeLabel = document.getElementById('canvas-size-label');
                if (sizeLabel) sizeLabel.textContent = `${canvas.width}×${canvas.height}px`;
                setTypeStatus(`${target.label} 読込済`);

                canvas.classList.remove('canvas-fade');
                void canvas.offsetWidth;
                canvas.classList.add('canvas-fade');

                drawCard();
            };

            baseImg.onerror = () => {
                baseImgLoaded = false;
                setTypeStatus(`${target.src} が見つかりません`);
                drawCard();
            };

            baseImg.src = target.src;
        }

        function buildTypeButtons() {
            const wrap = document.getElementById('type-buttons');
            if (!wrap) return;
            wrap.innerHTML = '';

            const createButton = (t) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.typeId = t.id;
                btn.setAttribute('aria-label', t.label);
                btn.innerHTML = `
                    <img src="${t.src}" alt="" class="w-full aspect-[768/1086] object-cover rounded-lg border border-stone-200 bg-stone-100">
                    <span class="block mt-1.5 text-[11px] leading-tight font-bold">${t.label}</span>
                `;
                btn.addEventListener('click', () => loadCardType(t.id));
                return btn;
            };

            const type1 = CARD_TYPES.find(t => t.id === 'type1');
            if (type1) {
                const group = document.createElement('div');
                group.className = 'grid grid-cols-2 gap-2';
                group.appendChild(createButton(type1));
                group.appendChild(document.createElement('div'));
                wrap.appendChild(group);
            }

            for (let typeNumber = 2; typeNumber <= 6; typeNumber += 1) {
                const groupTypes = CARD_TYPES.filter(t => t.id.startsWith(`type${typeNumber}_`));
                if (groupTypes.length === 0) continue;

                const group = document.createElement('div');
                group.className = 'grid grid-cols-2 gap-2';
                groupTypes.forEach(t => group.appendChild(createButton(t)));
                wrap.appendChild(group);
            }

            updateTypeButtonsUI();
        }

        function updateTypeButtonsUI() {
            document.querySelectorAll('#type-buttons button').forEach(btn => {
                const active = btn.dataset.typeId === state.typeId;
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                btn.className = active
                    ? 'motion-btn min-w-0 p-2 rounded-xl text-stone-900 bg-white border-2 border-stone-900 shadow-md ring-2 ring-stone-900/10'
                    : 'motion-btn min-w-0 p-2 rounded-xl text-stone-600 bg-stone-50 border border-stone-200 hover:bg-stone-100';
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

            const typeFamily = state.typeId.match(/^type[1-6]/)?.[0] || 'type1';
            ctx.fillStyle = CARD_TYPE_TEXT_COLORS[typeFamily];
            ctx.textBaseline = 'middle';

            Object.keys(LAYOUT).forEach(key => {
                let value = '';
                if (key === 'oshi') {
                    value = joinListForCard(state.oshiList);
                } else if (key === 'music') {
                    value = joinListForCard(state.musicList);
                } else if (key === 'xid') {
                    const xid = (state.xid || '').trim().replace(/^@+/, '');
                    value = xid ? `@${xid}` : '';
                } else {
                    value = (state[key] || '').trim();
                }
                if (!value) return;

                const cfg = LAYOUT[key];
                const currentSize = state.sizes[key] !== undefined ? state.sizes[key] : cfg.size;
                const fontSize = (currentSize / 100) * W;
                const lineHeight = fontSize * 1.38;
                const drawX = (cfg.x / 100) * W;
                const drawY = (cfg.y / 100) * H;
                const maxW = (cfg.maxW / 100) * W;

                ctx.font = `600 ${fontSize}px "Shippori Mincho", serif`;
                ctx.textAlign = cfg.align || 'center';

                const lines = wrapText(value, maxW);
                const totalH = (lines.length - 1) * lineHeight;
                const startY = cfg.valign === 'bottom' ? drawY - totalH : drawY - totalH / 2;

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

        function resetFontSizes() {
            Object.keys(LAYOUT).forEach(k => {
                state.sizes[k] = LAYOUT[k].size;
                const slider = document.querySelector(`.size-slider[data-size-key="${k}"]`);
                const valEl = document.getElementById(`val-size-${k}`);
                if (slider) slider.value = LAYOUT[k].size;
                if (valEl) valEl.textContent = Number(LAYOUT[k].size).toFixed(1);
            });
            drawCard();
            showToast('文字サイズを初期値に戻しました');
        }

        /* =====================================================================
         * 8. スマホ用タブ切替
         * ===================================================================== */
        function switchTab(tab) {
            const panelForm = document.getElementById('panel-form');
            const panelPreview = document.getElementById('panel-preview');
            const tabForm = document.getElementById('tab-form');
            const tabPreview = document.getElementById('tab-preview');
            const mobileBtn = document.getElementById('mobile-btn-switch');

            if (!panelForm || !panelPreview || !tabForm || !tabPreview || !mobileBtn) return;

            if (tab === 'form') {
                panelForm.classList.remove('hidden');
                panelPreview.classList.add('hidden');
                tabForm.className = 'py-2.5 text-center border-b-2 border-stone-800 text-stone-900 bg-white transition';
                tabPreview.className = 'py-2.5 text-center border-b-2 border-transparent text-stone-500 transition';
                mobileBtn.innerHTML = '<i class="fa-regular fa-image"></i>カードを確認・保存';
                mobileBtn.dataset.target = 'preview';
            } else {
                panelForm.classList.add('hidden');
                panelPreview.classList.remove('hidden');
                tabPreview.className = 'py-2.5 text-center border-b-2 border-stone-800 text-stone-900 bg-white transition';
                tabForm.className = 'py-2.5 text-center border-b-2 border-transparent text-stone-500 transition';
                mobileBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i>入力に戻る';
                mobileBtn.dataset.target = 'form';
                drawCard();
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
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
                    state[key] = key === 'xid' ? el.value.replace(/^@+/, '') : el.value;
                    if (key === 'xid' && el.value !== state[key]) el.value = state[key];
                    drawCard();
                });
            });

            const bindClick = (id, handler) => {
                const el = document.getElementById(id);
                if (el) el.addEventListener('click', handler);
            };

            bindClick('btn-download', downloadImage);
            bindClick('btn-modal-open', openSaveModal);
            bindClick('btn-modal-close', () => {
                const modal = document.getElementById('save-modal');
                if (modal) modal.classList.add('hidden');
            });

            const modalEl = document.getElementById('save-modal');
            if (modalEl) {
                modalEl.addEventListener('click', (e) => {
                    if (e.target.id === 'save-modal') e.currentTarget.classList.add('hidden');
                });
            }

            bindClick('btn-post-x', openXPost);
            bindClick('btn-reset-size', resetFontSizes);

            document.querySelectorAll('.size-slider').forEach(slider => {
                const key = slider.dataset.sizeKey;
                const valEl = document.getElementById(`val-size-${key}`);
                slider.addEventListener('input', () => {
                    const num = parseFloat(slider.value);
                    state.sizes[key] = num;
                    if (valEl) valEl.textContent = num.toFixed(1);
                    drawCard();
                });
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

            bindClick('tab-form', () => switchTab('form'));
            bindClick('tab-preview', () => switchTab('preview'));

            const mobileBtn = document.getElementById('mobile-btn-switch');
            if (mobileBtn) {
                mobileBtn.dataset.target = 'preview';
                mobileBtn.addEventListener('click', () => switchTab(mobileBtn.dataset.target));
            }
        }

        /* =====================================================================
         * 10. ページ読み込み完了時の初期化処理
         * ===================================================================== */
        window.addEventListener('load', () => {
            canvas = document.getElementById('card-canvas');
            if (!canvas) {
                console.error('card-canvas 要素が見つかりません');
                return;
            }
            ctx = canvas.getContext('2d');

            canvas.width = 768;
            canvas.height = 1086;

            setTodayDate();
            buildTypeButtons();
            renderDynamicInputs('oshiList', 'list-oshi', 'btn-add-oshi', '推しキャラ');
            renderDynamicInputs('musicList', 'list-music', 'btn-add-music', '推し曲');
            bindEvents();
            loadCardType(state.typeId);

            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(drawCard);
            } else {
                drawCard();
            }
        });