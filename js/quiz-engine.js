// js/quiz-engine.js
// 多元互動測驗引擎：選擇題 (choice)、連連看 (matching)、拖曳排序 (drag-order)、拖曳分類 (drag-category)
// 同時支援滑鼠拖曳與低年級平板友善的「點選 → 點放」雙操作模式

(function (global) {
  global.InsectApp = global.InsectApp || {};
  const { soundManager } = global.InsectApp;

const TYPE_LABELS = {
  choice: '💡 情境選擇題',
  matching: '🔗 趣味連連看',
  'drag-order': '🧩 拖曳排排看',
  'drag-category': '🧺 拖曳分一分',
  pairing: '📝 綜合配合題（8 小題）',
  memory: '🃏 8 張卡片翻翻樂'
};

const LINE_COLORS = ['#22c55e', '#0284c7', '#f59e0b', '#a855f7', '#ec4899'];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class QuizEngine {
  constructor(stageEl, stepLabelEl, typeLabelEl, progressFillEl, onComplete) {
    this.stageEl = stageEl;
    this.stepLabelEl = stepLabelEl;
    this.typeLabelEl = typeLabelEl;
    this.progressFillEl = progressFillEl;
    this.onComplete = onComplete;

    this.topic = null;
    this.currentIndex = 0;
    this.mistakes = 0;
    this._resizeHandler = null;
  }

  start(topic) {
    this.cleanup();
    this.topic = topic;
    this.currentIndex = 0;
    this.mistakes = 0;
    this.renderCurrent();
  }

  cleanup() {
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }
    soundManager.stopSpeaking();
  }

  renderCurrent() {
    this.cleanup();
    const total = this.topic.quizzes.length;
    const q = this.topic.quizzes[this.currentIndex];

    this.stepLabelEl.textContent = `第 ${this.currentIndex + 1} 題 / 共 ${total} 題`;
    this.typeLabelEl.textContent = TYPE_LABELS[q.type] || '小測驗';
    this.progressFillEl.style.width = `${(this.currentIndex / total) * 100}%`;

    this.stageEl.innerHTML = '';

    // 題目頁首與朗讀按鈕
    const header = document.createElement('div');
    header.className = 'quiz-question-header';
    header.innerHTML = `
      <h3 class="quiz-prompt">${q.promptHtml}</h3>
      <button type="button" class="btn-speak" id="btn-quiz-speak">🔊 唸題目給我聽</button>
    `;
    this.stageEl.appendChild(header);

    const speakBtn = header.querySelector('#btn-quiz-speak');
    speakBtn.addEventListener('click', () => {
      if (soundManager.isSpeaking) {
        soundManager.stopSpeaking();
      } else {
        const audioUrl = `assets/audio/${this.topic.id}-q${this.currentIndex}.mp3`;
        soundManager.speak(q.speakText || q.promptHtml.replace(/<[^>]+>/g, ''), audioUrl);
      }
    });

    const bodyContainer = document.createElement('div');
    bodyContainer.className = 'quiz-body';
    this.stageEl.appendChild(bodyContainer);

    const feedbackEl = document.createElement('div');
    feedbackEl.className = 'quiz-feedback';
    this.stageEl.appendChild(feedbackEl);

    const footerEl = document.createElement('div');
    footerEl.className = 'quiz-footer';
    this.stageEl.appendChild(footerEl);

    const showFeedback = (isSuccess, html) => {
      feedbackEl.className = `quiz-feedback show ${isSuccess ? 'success' : 'retry'}`;
      feedbackEl.innerHTML = (isSuccess ? '🌟 ' : '💪 ') + html;
    };

    const showNextButton = () => {
      this.progressFillEl.style.width = `${((this.currentIndex + 1) / total) * 100}%`;
      footerEl.innerHTML = '';
      const spacer = document.createElement('div');
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-primary btn-lg';
      const isLast = this.currentIndex === total - 1;
      nextBtn.textContent = isLast ? '🏆 完成測驗，領取徽章！' : '下一題 ▶';
      nextBtn.addEventListener('click', () => {
        soundManager.playClick();
        if (isLast) {
          this.cleanup();
          const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
          this.onComplete({ stars, mistakes: this.mistakes });
        } else {
          this.currentIndex += 1;
          this.renderCurrent();
        }
      });
      footerEl.appendChild(spacer);
      footerEl.appendChild(nextBtn);
    };

    if (q.type === 'choice') {
      this._renderChoice(q, bodyContainer, showFeedback, showNextButton);
    } else if (q.type === 'matching') {
      this._renderMatching(q, bodyContainer, showFeedback, showNextButton);
    } else if (q.type === 'drag-order') {
      this._renderDragOrder(q, bodyContainer, footerEl, showFeedback, showNextButton);
    } else if (q.type === 'drag-category') {
      this._renderDragCategory(q, bodyContainer, footerEl, showFeedback, showNextButton);
    } else if (q.type === 'pairing') {
      this._renderPairing(q, bodyContainer, footerEl, showFeedback, showNextButton);
    } else if (q.type === 'memory') {
      this._renderMemory(q, bodyContainer, showFeedback, showNextButton);
    }
  }

  // =========================================================================
  // 題型 1：情境選擇題
  // =========================================================================
  _renderChoice(q, container, showFeedback, showNextButton) {
    let solved = false;
    const grid = document.createElement('div');
    grid.className = 'choice-grid';

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-emoji">${opt.emoji}</span><span>${opt.textHtml}</span>`;
      btn.addEventListener('click', () => {
        if (solved) return;
        if (idx === q.answerIndex) {
          solved = true;
          btn.classList.add('correct');
          grid.querySelectorAll('.choice-btn').forEach(b => (b.disabled = true));
          soundManager.playCorrect();
          showFeedback(true, q.explanationHtml);
          showNextButton();
        } else {
          this.mistakes += 1;
          btn.classList.remove('wrong');
          void btn.offsetWidth; // 觸發重播動畫
          btn.classList.add('wrong');
          soundManager.playTryAgain();
          showFeedback(false, q.retryHintHtml || '差一點點，再仔細想一想喔！');
        }
      });
      grid.appendChild(btn);
    });

    container.appendChild(grid);
  }

  // =========================================================================
  // 題型 2：SVG 連線連連看
  // =========================================================================
  _renderMatching(q, container, showFeedback, showNextButton) {
    const helper = document.createElement('p');
    helper.className = 'quiz-helper-note';
    helper.textContent = '👆 操作小提示：先點一下左邊的卡片，再點一下右邊配對的卡片，就會自動畫出彩色連線喔！';
    container.appendChild(helper);

    const board = document.createElement('div');
    board.className = 'matching-board';

    const leftCol = document.createElement('div');
    leftCol.className = 'matching-col';

    const spacer = document.createElement('div');
    spacer.className = 'matching-spacer';

    const rightCol = document.createElement('div');
    rightCol.className = 'matching-col';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'matching-svg');

    board.appendChild(leftCol);
    board.appendChild(spacer);
    board.appendChild(rightCol);
    board.appendChild(svg);
    container.appendChild(board);

    const leftItems = q.pairs;
    let rightItems = shuffleArray(q.pairs);
    // 確保不會剛好每一條都是水平對齊
    if (rightItems.every((item, i) => item.id === leftItems[i].id) && rightItems.length > 1) {
      [rightItems[0], rightItems[1]] = [rightItems[1], rightItems[0]];
    }

    let selectedLeft = null;
    let selectedRight = null;
    const matchedPairs = []; // { id, leftEl, rightEl, color }

    const drawLines = () => {
      const boardRect = board.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
      svg.innerHTML = '';

      matchedPairs.forEach(pair => {
        const lRect = pair.leftEl.getBoundingClientRect();
        const rRect = pair.rightEl.getBoundingClientRect();
        const x1 = lRect.right - boardRect.left;
        const y1 = lRect.top + lRect.height / 2 - boardRect.top;
        const x2 = rRect.left - boardRect.left;
        const y2 = rRect.top + rRect.height / 2 - boardRect.top;
        const midX = (x1 + x2) / 2;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`);
        path.setAttribute('stroke', pair.color);
        path.setAttribute('stroke-width', '5');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('fill', 'none');
        svg.appendChild(path);

        // 端點圓點
        [[x1, y1], [x2, y2]].forEach(([cx, cy]) => {
          const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('cx', cx);
          dot.setAttribute('cy', cy);
          dot.setAttribute('r', '6');
          dot.setAttribute('fill', pair.color);
          svg.appendChild(dot);
        });
      });
    };

    this._resizeHandler = drawLines;
    window.addEventListener('resize', this._resizeHandler);

    const checkPair = () => {
      if (!selectedLeft || !selectedRight) return;
      const lEl = selectedLeft;
      const rEl = selectedRight;
      selectedLeft = null;
      selectedRight = null;

      if (lEl.dataset.id === rEl.dataset.id) {
        lEl.classList.remove('selected');
        rEl.classList.remove('selected');
        lEl.classList.add('matched');
        rEl.classList.add('matched');
        const color = LINE_COLORS[matchedPairs.length % LINE_COLORS.length];
        matchedPairs.push({ id: lEl.dataset.id, leftEl: lEl, rightEl: rEl, color });
        soundManager.playCorrect();
        drawLines();

        if (matchedPairs.length === q.pairs.length) {
          showFeedback(true, q.explanationHtml);
          showNextButton();
        }
      } else {
        this.mistakes += 1;
        lEl.classList.remove('selected');
        rEl.classList.remove('selected');
        lEl.classList.add('wrong');
        rEl.classList.add('wrong');
        soundManager.playTryAgain();
        showFeedback(false, '這兩個不是好搭檔喔，再試試看別張卡片！');
        setTimeout(() => {
          lEl.classList.remove('wrong');
          rEl.classList.remove('wrong');
        }, 480);
      }
    };

    leftItems.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-node';
      btn.dataset.id = item.id;
      btn.innerHTML = `<span>${item.leftHtml}</span>`;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('matched')) return;
        soundManager.playClick();
        leftCol.querySelectorAll('.match-node.selected').forEach(el => el.classList.remove('selected'));
        btn.classList.add('selected');
        selectedLeft = btn;
        checkPair();
      });
      leftCol.appendChild(btn);
    });

    rightItems.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-node';
      btn.dataset.id = item.id;
      btn.innerHTML = `<span>${item.rightHtml}</span>`;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('matched')) return;
        soundManager.playClick();
        rightCol.querySelectorAll('.match-node.selected').forEach(el => el.classList.remove('selected'));
        btn.classList.add('selected');
        selectedRight = btn;
        checkPair();
      });
      rightCol.appendChild(btn);
    });
  }

  // =========================================================================
  // 題型 3A：拖曳排序題（支援滑鼠拖曳 ＋ 觸控點選放置）
  // =========================================================================
  _renderDragOrder(q, container, footerEl, showFeedback, showNextButton) {
    const helper = document.createElement('p');
    helper.className = 'quiz-helper-note';
    helper.textContent = '🖐️ 操作小提示：可以把卡片「拖曳」進編號格子，或是「點一下卡片，再點一下格子」放進去喔！';
    container.appendChild(helper);

    const pool = document.createElement('div');
    pool.className = 'drag-pool';
    container.appendChild(pool);

    const slotsWrap = document.createElement('div');
    slotsWrap.className = 'order-slots';
    container.appendChild(slotsWrap);

    let selectedCard = null;
    let solved = false;
    const slotContents = new Array(q.correctOrder.length).fill(null);
    const shuffled = shuffleArray(q.items);

    const clearSelection = () => {
      container.querySelectorAll('.drag-card.selected').forEach(c => c.classList.remove('selected'));
      selectedCard = null;
    };

    const makeCard = item => {
      const card = document.createElement('div');
      card.className = 'drag-card';
      card.draggable = true;
      card.dataset.id = item.id;
      card.innerHTML = `<span>${item.emoji}</span><span>${item.labelHtml}</span>`;

      card.addEventListener('dragstart', e => {
        if (solved) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', item.id);
        card.classList.add('dragging');
        clearSelection();
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));

      card.addEventListener('click', e => {
        e.stopPropagation();
        if (solved) return;
        soundManager.playClick();
        // 如果卡片已經在格子裡且沒被選中，點一下直接退回卡片池
        if (card.parentElement && card.parentElement.classList.contains('order-slot')) {
          const slotIdx = Number(card.parentElement.dataset.slotIndex);
          slotContents[slotIdx] = null;
          card.classList.remove('wrong', 'correct', 'selected');
          pool.appendChild(card);
          updatePlaceholders();
          clearSelection();
          return;
        }
        if (selectedCard === card) {
          clearSelection();
        } else {
          clearSelection();
          selectedCard = card;
          card.classList.add('selected');
        }
      });

      return card;
    };

    const cardMap = {};
    shuffled.forEach(item => {
      const card = makeCard(item);
      cardMap[item.id] = card;
      pool.appendChild(card);
    });

    const slotEls = [];
    const updatePlaceholders = () => {
      slotEls.forEach((slot, idx) => {
        const ph = slot.querySelector('.slot-placeholder');
        ph.style.display = slotContents[idx] ? 'none' : 'block';
      });
    };

    const placeCardInSlot = (cardId, slotIdx) => {
      if (solved) return;
      const card = cardMap[cardId];
      if (!card) return;

      // 先從原本的 slot 移除（如果在別的 slot）
      const prevIdx = slotContents.indexOf(cardId);
      if (prevIdx !== -1) {
        slotContents[prevIdx] = null;
      }

      // 若目標 slot 已有其他卡片，將原卡片退回 pool
      if (slotContents[slotIdx]) {
        const oldCard = cardMap[slotContents[slotIdx]];
        oldCard.classList.remove('wrong', 'correct');
        pool.appendChild(oldCard);
      }

      slotContents[slotIdx] = cardId;
      card.classList.remove('wrong', 'correct', 'selected');
      slotEls[slotIdx].appendChild(card);
      clearSelection();
      updatePlaceholders();
      soundManager.playClick();
    };

    q.correctOrder.forEach((_, idx) => {
      const slot = document.createElement('div');
      slot.className = 'order-slot';
      slot.dataset.slotIndex = String(idx);
      slot.innerHTML = `
        <span class="slot-number">第 ${idx + 1} 步</span>
        <span class="slot-placeholder">放進這裡</span>
      `;

      slot.addEventListener('dragover', e => {
        if (solved) return;
        e.preventDefault();
        slot.classList.add('drag-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', e => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        if (id) placeCardInSlot(id, idx);
      });

      slot.addEventListener('click', () => {
        if (solved || !selectedCard) return;
        placeCardInSlot(selectedCard.dataset.id, idx);
      });

      slotEls.push(slot);
      slotsWrap.appendChild(slot);
    });

    // 底部檢查與重排按鈕
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn-outline';
    resetBtn.textContent = '🔄 全部放回重排';
    resetBtn.addEventListener('click', () => {
      if (solved) return;
      soundManager.playClick();
      slotContents.fill(null);
      Object.values(cardMap).forEach(card => {
        card.classList.remove('wrong', 'correct', 'selected');
        pool.appendChild(card);
      });
      clearSelection();
      updatePlaceholders();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-primary btn-lg';
    checkBtn.textContent = '✅ 檢查答案';
    checkBtn.addEventListener('click', () => {
      if (solved) return;
      if (slotContents.some(id => id === null)) {
        soundManager.playTryAgain();
        showFeedback(false, '還有空格子還沒放卡片喔！把全部卡片排進格子再檢查吧！');
        return;
      }

      let allCorrect = true;
      slotContents.forEach((id, idx) => {
        const card = cardMap[id];
        card.classList.remove('correct', 'wrong');
        if (id === q.correctOrder[idx]) {
          card.classList.add('correct');
        } else {
          card.classList.add('wrong');
          allCorrect = false;
        }
      });

      if (allCorrect) {
        solved = true;
        soundManager.playCorrect();
        showFeedback(true, q.explanationHtml);
        showNextButton();
      } else {
        this.mistakes += 1;
        soundManager.playTryAgain();
        showFeedback(false, '有幾張卡片順序不對喔（紅色的卡片），點一下紅色卡片可以拿出來重排！');
      }
    });

    footerEl.appendChild(resetBtn);
    footerEl.appendChild(checkBtn);
  }

  // =========================================================================
  // 題型 3B：拖曳分類題（支援滑鼠拖曳 ＋ 觸控點選放置）
  // =========================================================================
  _renderDragCategory(q, container, footerEl, showFeedback, showNextButton) {
    const helper = document.createElement('p');
    helper.className = 'quiz-helper-note';
    helper.textContent = '🖐️ 操作小提示：把卡片「拖曳」進正確的籃子，或是「點一下卡片，再點一下籃子」放進去喔！';
    container.appendChild(helper);

    const pool = document.createElement('div');
    pool.className = 'drag-pool';
    container.appendChild(pool);

    const binsWrap = document.createElement('div');
    binsWrap.className = 'category-bins';
    container.appendChild(binsWrap);

    let selectedCard = null;
    let solved = false;
    const placement = {}; // itemId -> binId | null
    const cardMap = {};
    const binItemsMap = {};

    const clearSelection = () => {
      container.querySelectorAll('.drag-card.selected').forEach(c => c.classList.remove('selected'));
      selectedCard = null;
    };

    const moveToBin = (itemId, binId) => {
      if (solved) return;
      const card = cardMap[itemId];
      if (!card) return;
      placement[itemId] = binId;
      card.classList.remove('wrong', 'correct', 'selected');
      if (binId && binItemsMap[binId]) {
        binItemsMap[binId].appendChild(card);
      } else {
        pool.appendChild(card);
      }
      clearSelection();
      soundManager.playClick();
    };

    shuffleArray(q.items).forEach(item => {
      placement[item.id] = null;
      const card = document.createElement('div');
      card.className = 'drag-card';
      card.draggable = true;
      card.dataset.id = item.id;
      card.innerHTML = `<span>${item.emoji}</span><span>${item.labelHtml}</span>`;

      card.addEventListener('dragstart', e => {
        if (solved) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', item.id);
        card.classList.add('dragging');
        clearSelection();
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));

      card.addEventListener('click', e => {
        e.stopPropagation();
        if (solved) return;
        if (placement[item.id] !== null) {
          // 若目前有選取其他卡片，點擊籃子內任何位置都視為把選取的卡片放進這個籃子
          if (selectedCard && selectedCard !== card) {
            moveToBin(selectedCard.dataset.id, placement[item.id]);
            return;
          }
          // 否則點一下已放置的卡片即可退回卡片池
          moveToBin(item.id, null);
          return;
        }
        soundManager.playClick();
        if (selectedCard === card) {
          clearSelection();
        } else {
          clearSelection();
          selectedCard = card;
          card.classList.add('selected');
        }
      });

      cardMap[item.id] = card;
      pool.appendChild(card);
    });

    q.bins.forEach(bin => {
      const binEl = document.createElement('div');
      binEl.className = 'category-bin';
      binEl.dataset.binId = bin.id;
      binEl.innerHTML = `
        <div class="bin-header">${bin.label}</div>
        <div class="bin-items"></div>
      `;
      const itemsBox = binEl.querySelector('.bin-items');
      binItemsMap[bin.id] = itemsBox;

      binEl.addEventListener('dragover', e => {
        if (solved) return;
        e.preventDefault();
        binEl.classList.add('drag-over');
      });
      binEl.addEventListener('dragleave', () => binEl.classList.remove('drag-over'));
      binEl.addEventListener('drop', e => {
        e.preventDefault();
        binEl.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        if (id) moveToBin(id, bin.id);
      });

      binEl.addEventListener('click', () => {
        if (solved || !selectedCard) return;
        moveToBin(selectedCard.dataset.id, bin.id);
      });

      binsWrap.appendChild(binEl);
    });

    // 允許拖回卡片池
    pool.addEventListener('dragover', e => { if (!solved) e.preventDefault(); });
    pool.addEventListener('drop', e => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      if (id) moveToBin(id, null);
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn-outline';
    resetBtn.textContent = '🔄 全部放回';
    resetBtn.addEventListener('click', () => {
      if (solved) return;
      soundManager.playClick();
      q.items.forEach(item => {
        placement[item.id] = null;
        const card = cardMap[item.id];
        card.classList.remove('wrong', 'correct', 'selected');
        pool.appendChild(card);
      });
      clearSelection();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-primary btn-lg';
    checkBtn.textContent = '✅ 檢查分類';
    checkBtn.addEventListener('click', () => {
      if (solved) return;
      const unplaced = q.items.some(item => !placement[item.id]);
      if (unplaced) {
        soundManager.playTryAgain();
        showFeedback(false, '還有卡片留在上面喔！請把全部卡片都放進籃子再檢查！');
        return;
      }

      let allCorrect = true;
      q.items.forEach(item => {
        const card = cardMap[item.id];
        card.classList.remove('correct', 'wrong');
        if (placement[item.id] === item.binId) {
          card.classList.add('correct');
        } else {
          card.classList.add('wrong');
          allCorrect = false;
        }
      });

      if (allCorrect) {
        solved = true;
        soundManager.playCorrect();
        showFeedback(true, q.explanationHtml);
        showNextButton();
      } else {
        this.mistakes += 1;
        soundManager.playTryAgain();
        showFeedback(false, '有幾張卡片放錯籃子囉（紅色的卡片），點一下紅色卡片就能拿出來重放！');
      }
    });

    footerEl.appendChild(resetBtn);
    footerEl.appendChild(checkBtn);
  }

  // =========================================================================
  // 題型 4：綜合配合題（8 小題，2x4 雙欄格 ＋ 答案銀行，支援點擊與拖曳）
  // =========================================================================
  _renderPairing(q, container, footerEl, showFeedback, showNextButton) {
    const helper = document.createElement('p');
    helper.className = 'quiz-helper-note';
    helper.textContent = '🖐️ 操作小提示：先點上方一張答案卡，再點下面對應的小題空格放進去（也可以直接拖曳）！點已放進的卡片可退回。';
    container.appendChild(helper);

    const pool = document.createElement('div');
    pool.className = 'drag-pool pairing-pool';
    container.appendChild(pool);

    const grid = document.createElement('div');
    grid.className = 'pairing-grid';
    container.appendChild(grid);

    let selectedCard = null;
    let solved = false;
    const slotContents = new Array(q.pairs.length).fill(null); // index -> pairId
    const cardMap = {};
    const slotDropEls = [];

    const clearSelection = () => {
      container.querySelectorAll('.drag-card.selected').forEach(c => c.classList.remove('selected'));
      selectedCard = null;
    };

    const placeInSlot = (cardId, slotIdx) => {
      if (solved) return;
      const card = cardMap[cardId];
      if (!card) return;

      const prevIdx = slotContents.indexOf(cardId);
      if (prevIdx !== -1) {
        slotContents[prevIdx] = null;
        slotDropEls[prevIdx].querySelector('.pairing-placeholder').style.display = 'inline';
      }

      if (slotContents[slotIdx]) {
        const oldCard = cardMap[slotContents[slotIdx]];
        oldCard.classList.remove('wrong', 'correct');
        pool.appendChild(oldCard);
      }

      slotContents[slotIdx] = cardId;
      card.classList.remove('wrong', 'correct', 'selected');
      slotDropEls[slotIdx].querySelector('.pairing-placeholder').style.display = 'none';
      slotDropEls[slotIdx].appendChild(card);
      clearSelection();
      soundManager.playClick();
    };

    const shuffledAnswers = shuffleArray(q.pairs);
    shuffledAnswers.forEach(item => {
      const card = document.createElement('div');
      card.className = 'drag-card pairing-chip';
      card.draggable = true;
      card.dataset.id = item.id;
      card.innerHTML = item.answerHtml;

      card.addEventListener('dragstart', e => {
        if (solved) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', item.id);
        card.classList.add('dragging');
        clearSelection();
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));

      card.addEventListener('click', e => {
        e.stopPropagation();
        if (solved) return;
        const parentDrop = card.closest('.pairing-drop');
        if (parentDrop) {
          const sIdx = Number(parentDrop.dataset.slotIndex);
          if (selectedCard && selectedCard !== card) {
            placeInSlot(selectedCard.dataset.id, sIdx);
            return;
          }
          soundManager.playClick();
          slotContents[sIdx] = null;
          card.classList.remove('wrong', 'correct', 'selected');
          parentDrop.querySelector('.pairing-placeholder').style.display = 'inline';
          pool.appendChild(card);
          clearSelection();
          return;
        }
        soundManager.playClick();
        if (selectedCard === card) {
          clearSelection();
        } else {
          clearSelection();
          selectedCard = card;
          card.classList.add('selected');
        }
      });

      cardMap[item.id] = card;
      pool.appendChild(card);
    });

    q.pairs.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'pairing-row';
      row.innerHTML = `
        <div class="pairing-clue"><span class="pairing-num">${idx + 1}</span><span>${item.clueHtml}</span></div>
        <div class="pairing-drop" data-slot-index="${idx}">
          <span class="pairing-placeholder">點此放入</span>
        </div>
      `;
      const dropEl = row.querySelector('.pairing-drop');
      dropEl.addEventListener('dragover', e => {
        if (solved) return;
        e.preventDefault();
        dropEl.classList.add('drag-over');
      });
      dropEl.addEventListener('dragleave', () => dropEl.classList.remove('drag-over'));
      dropEl.addEventListener('drop', e => {
        e.preventDefault();
        dropEl.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        if (id) placeInSlot(id, idx);
      });
      dropEl.addEventListener('click', () => {
        if (solved || !selectedCard) return;
        placeInSlot(selectedCard.dataset.id, idx);
      });
      slotDropEls.push(dropEl);
      grid.appendChild(row);
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn-outline';
    resetBtn.textContent = '🔄 全部放回';
    resetBtn.addEventListener('click', () => {
      if (solved) return;
      soundManager.playClick();
      slotContents.fill(null);
      slotDropEls.forEach(d => (d.querySelector('.pairing-placeholder').style.display = 'inline'));
      Object.values(cardMap).forEach(card => {
        card.classList.remove('wrong', 'correct', 'selected');
        pool.appendChild(card);
      });
      clearSelection();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-primary btn-lg';
    checkBtn.textContent = '✅ 檢查 8 小題';
    checkBtn.addEventListener('click', () => {
      if (solved) return;
      if (slotContents.some(id => id === null)) {
        soundManager.playTryAgain();
        showFeedback(false, '還有空白的小題還沒放答案喔！把 8 題都配對完再檢查吧！');
        return;
      }

      let allCorrect = true;
      slotContents.forEach((id, idx) => {
        const card = cardMap[id];
        card.classList.remove('correct', 'wrong');
        if (id === q.pairs[idx].id) {
          card.classList.add('correct');
        } else {
          card.classList.add('wrong');
          allCorrect = false;
        }
      });

      if (allCorrect) {
        solved = true;
        soundManager.playCorrect();
        showFeedback(true, q.explanationHtml);
        showNextButton();
      } else {
        this.mistakes += 1;
        soundManager.playTryAgain();
        showFeedback(false, '紅色卡片配錯題目囉，點一下紅色卡片可以退回上方重新配對！');
      }
    });

    footerEl.appendChild(resetBtn);
    footerEl.appendChild(checkBtn);
  }

  // =========================================================================
  // 題型 5：8 張卡片翻翻樂（記憶配對，4 組 × 2 張 = 8 張）
  // =========================================================================
  _renderMemory(q, container, showFeedback, showNextButton) {
    const helper = document.createElement('p');
    helper.className = 'quiz-helper-note';
    helper.textContent = '🃏 翻翻樂規則：每次翻開 2 張牌，把「昆蟲主角」和「對應特徵」配成一對！全部 4 對（8 張牌）配對成功就過關！';
    container.appendChild(helper);

    const grid = document.createElement('div');
    grid.className = 'memory-grid';
    container.appendChild(grid);

    const deck = [];
    q.pairs.forEach(pair => {
      deck.push({ pairId: pair.id, side: 'a', emoji: pair.aEmoji, textHtml: pair.aHtml });
      deck.push({ pairId: pair.id, side: 'b', emoji: pair.bEmoji, textHtml: pair.bHtml });
    });
    const shuffledDeck = shuffleArray(deck);

    let firstCard = null;
    let secondCard = null;
    let lockBoard = false;
    let matchedCount = 0;

    shuffledDeck.forEach((cardData, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'memory-card';
      btn.dataset.pairId = cardData.pairId;
      btn.dataset.index = String(idx);
      btn.innerHTML = `
        <div class="memory-card-inner">
          <div class="memory-face memory-back">
            <span class="memory-back-icon">🌿</span>
            <span class="memory-back-num">?</span>
          </div>
          <div class="memory-face memory-front ${cardData.side === 'a' ? 'side-a' : 'side-b'}">
            <span class="memory-front-emoji">${cardData.emoji}</span>
            <span class="memory-front-text">${cardData.textHtml}</span>
          </div>
        </div>
      `;

      btn.addEventListener('click', () => {
        if (lockBoard || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
        soundManager.playClick();
        btn.classList.add('flipped');

        if (!firstCard) {
          firstCard = btn;
          return;
        }

        secondCard = btn;
        lockBoard = true;

        if (firstCard.dataset.pairId === secondCard.dataset.pairId) {
          const c1 = firstCard;
          const c2 = secondCard;
          setTimeout(() => {
            c1.classList.add('matched');
            c2.classList.add('matched');
            soundManager.playCorrect();
            matchedCount += 1;
            firstCard = null;
            secondCard = null;
            lockBoard = false;

            if (matchedCount === q.pairs.length) {
              showFeedback(true, q.explanationHtml);
              showNextButton();
            }
          }, 260);
        } else {
          this.mistakes += 1;
          const c1 = firstCard;
          const c2 = secondCard;
          setTimeout(() => {
            soundManager.playTryAgain();
          }, 200);
          setTimeout(() => {
            c1.classList.remove('flipped');
            c2.classList.remove('flipped');
            firstCard = null;
            secondCard = null;
            lockBoard = false;
          }, 950);
        }
      });

      grid.appendChild(btn);
    });
  }
}

  global.InsectApp.QuizEngine = QuizEngine;
})(window);
