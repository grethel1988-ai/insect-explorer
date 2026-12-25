// js/app.js
// 主控流程：首頁探險地圖、繪本閱讀器、多元測驗、探險護照與 LocalStorage 進度紀錄

(function (global) {
  const { CURRICULUM, STORIES = {}, soundManager, QuizEngine } = global.InsectApp;

const STORAGE_KEY = 'insect_explorer_g2_v1';

const defaultProgress = () => ({
  readDone: {},     // { topicId: true }
  quizStars: {},    // { topicId: 1|2|3 }
  storyStars: {},   // { topicId: 1|2|3 } 繪本閱讀測驗星等
  zhuyin: true,
  sound: true
});

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    return { ...defaultProgress(), ...JSON.parse(raw) };
  } catch {
    return defaultProgress();
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 忽略隱私模式存檔錯誤
  }
}

class InsectExplorerApp {
  constructor() {
    this.progress = loadProgress();
    this.activeTopic = null;
    this.readPageIndex = 0;
    this.activeStory = null;
    this.storyPageIndex = 0;
    this.isFlipping = false;

    this._cacheElements();
    this._applySettings();
    this._bindEvents();

    this.quizEngine = new QuizEngine(
      this.els.quizStage,
      this.els.quizStepLabel,
      this.els.quizTypeLabel,
      this.els.quizProgressFill,
      result => this._handleQuizComplete(result)
    );

    this.renderHome();
    this.showView('home');
  }

  _cacheElements() {
    this.views = {
      home: document.getElementById('view-home'),
      read: document.getElementById('view-read'),
      story: document.getElementById('view-story'),
      quiz: document.getElementById('view-quiz'),
      passport: document.getElementById('view-passport')
    };

    this.els = {
      btnHome: document.getElementById('btn-home'),
      btnToggleZhuyin: document.getElementById('btn-toggle-zhuyin'),
      btnToggleSound: document.getElementById('btn-toggle-sound'),
      btnPassport: document.getElementById('btn-passport'),
      badgeCountPill: document.getElementById('badge-count-pill'),

      btnStartWarmup: document.getElementById('btn-start-warmup'),
      btnSpeakIntro: document.getElementById('btn-speak-intro'),
      homeProgressText: document.getElementById('home-progress-text'),
      homeProgressFill: document.getElementById('home-progress-fill'),
      topicGrid: document.getElementById('topic-grid'),

      btnReadBack: document.getElementById('btn-read-back'),
      btnReadToStory: document.getElementById('btn-read-to-story'),
      btnJumpQuiz: document.getElementById('btn-jump-quiz'),
      readTopicBadge: document.getElementById('read-topic-badge'),
      readPageTag: document.getElementById('read-page-tag'),
      readCardTitle: document.getElementById('read-card-title'),
      btnReadSpeak: document.getElementById('btn-read-speak'),
      readVisualBox: document.getElementById('read-visual-box'),
      readFunfactText: document.getElementById('read-funfact-text'),
      readContent: document.getElementById('read-content'),
      readHighlights: document.getElementById('read-highlights'),
      btnReadPrev: document.getElementById('btn-read-prev'),
      btnReadNext: document.getElementById('btn-read-next'),
      readDots: document.getElementById('read-dots'),

      btnStoryBack: document.getElementById('btn-story-back'),
      btnStoryToRead: document.getElementById('btn-story-to-read'),
      btnStoryToQuiz: document.getElementById('btn-story-to-quiz'),
      storyTopicBadge: document.getElementById('story-topic-badge'),
      storybookBook: document.getElementById('storybook-book'),
      bookFlipLayer: document.getElementById('book-flip-layer'),
      storyPageImg: document.getElementById('story-page-img'),
      storyNumLeft: document.getElementById('story-num-left'),
      storyNumRight: document.getElementById('story-num-right'),
      storyChapterTag: document.getElementById('story-chapter-tag'),
      btnStorySpeak: document.getElementById('btn-story-speak'),
      storyPageTitle: document.getElementById('story-page-title'),
      storyPageText: document.getElementById('story-page-text'),
      btnStoryPrev: document.getElementById('btn-story-prev'),
      btnStoryNext: document.getElementById('btn-story-next'),
      storyDots: document.getElementById('story-dots'),
      storyPageCounter: document.getElementById('story-page-counter'),

      btnQuizBack: document.getElementById('btn-quiz-back'),
      btnBackToRead: document.getElementById('btn-back-to-read'),
      quizTopicBadge: document.getElementById('quiz-topic-badge'),
      quizStepLabel: document.getElementById('quiz-step-label'),
      quizTypeLabel: document.getElementById('quiz-type-label'),
      quizProgressFill: document.getElementById('quiz-progress-fill'),
      quizStage: document.getElementById('quiz-stage'),

      btnPassportBack: document.getElementById('btn-passport-back'),
      btnResetProgress: document.getElementById('btn-reset-progress'),
      passportSummary: document.getElementById('passport-summary'),
      badgeGrid: document.getElementById('badge-grid'),

      modalCelebrate: document.getElementById('modal-celebrate'),
      modalBadgeEmoji: document.getElementById('modal-badge-emoji'),
      modalTitle: document.getElementById('modal-title'),
      modalSubtitle: document.getElementById('modal-subtitle'),
      modalStars: document.getElementById('modal-stars'),
      btnModalPassport: document.getElementById('btn-modal-passport'),
      btnModalHome: document.getElementById('btn-modal-home')
    };
  }

  _applySettings() {
    document.body.classList.toggle('show-zhuyin', Boolean(this.progress.zhuyin));
    this.els.btnToggleZhuyin.classList.toggle('active', Boolean(this.progress.zhuyin));
    this.els.btnToggleZhuyin.setAttribute('aria-pressed', String(Boolean(this.progress.zhuyin)));
    this.els.btnToggleZhuyin.querySelector('.pill-label').textContent =
      `難字注音：${this.progress.zhuyin ? '開' : '關'}`;

    soundManager.setSoundEnabled(Boolean(this.progress.sound));
    this.els.btnToggleSound.classList.toggle('active', Boolean(this.progress.sound));
    this.els.btnToggleSound.setAttribute('aria-pressed', String(Boolean(this.progress.sound)));
    this.els.btnToggleSound.querySelector('.pill-label').textContent =
      `音效：${this.progress.sound ? '開' : '關'}`;
  }

  _bindEvents() {
    soundManager.onSpeakStateChange = speaking => {
      document.querySelectorAll('.btn-speak').forEach(btn => {
        btn.classList.toggle('speaking', speaking);
      });
    };

    this.els.btnHome.addEventListener('click', () => {
      soundManager.playClick();
      this.showView('home');
    });

    this.els.btnToggleZhuyin.addEventListener('click', () => {
      soundManager.playClick();
      this.progress.zhuyin = !this.progress.zhuyin;
      saveProgress(this.progress);
      this._applySettings();
    });

    this.els.btnToggleSound.addEventListener('click', () => {
      this.progress.sound = !this.progress.sound;
      saveProgress(this.progress);
      this._applySettings();
      if (this.progress.sound) soundManager.playClick();
    });

    this.els.btnPassport.addEventListener('click', () => {
      soundManager.playClick();
      this.renderPassport();
      this.showView('passport');
    });

    this.els.btnStartWarmup.addEventListener('click', () => {
      soundManager.playClick();
      this.openRead('warmup');
    });

    this.els.btnSpeakIntro.addEventListener('click', () => {
      if (soundManager.isSpeaking) {
        soundManager.stopSpeaking();
      } else {
        soundManager.speak(this.els.btnSpeakIntro.dataset.speak, 'assets/audio/intro.mp3');
      }
    });

    // 閱讀頁導覽
    this.els.btnReadBack.addEventListener('click', () => {
      soundManager.playClick();
      this.showView('home');
    });

    this.els.btnReadToStory.addEventListener('click', () => {
      soundManager.playClick();
      if (this.activeTopic && STORIES[this.activeTopic.id]) {
        this.openStory(this.activeTopic.id);
      }
    });

    this.els.btnJumpQuiz.addEventListener('click', () => {
      soundManager.playClick();
      if (this.activeTopic) this.openQuiz(this.activeTopic.id);
    });

    this.els.btnReadSpeak.addEventListener('click', () => {
      if (!this.activeTopic) return;
      if (soundManager.isSpeaking) {
        soundManager.stopSpeaking();
      } else {
        const page = this.activeTopic.pages[this.readPageIndex];
        const audioUrl = `assets/audio/${this.activeTopic.id}-p${this.readPageIndex}.mp3`;
        soundManager.speak(page.speakText, audioUrl);
      }
    });

    this.els.btnReadPrev.addEventListener('click', () => {
      if (!this.activeTopic || this.readPageIndex <= 0) return;
      soundManager.playClick();
      this.readPageIndex -= 1;
      this.renderReadPage();
    });

    this.els.btnReadNext.addEventListener('click', () => {
      if (!this.activeTopic) return;
      soundManager.playClick();
      if (this.readPageIndex < this.activeTopic.pages.length - 1) {
        this.readPageIndex += 1;
        this.renderReadPage();
      } else {
        // 讀完最後一頁，記錄閱讀完成並前往測驗
        this.progress.readDone[this.activeTopic.id] = true;
        saveProgress(this.progress);
        this.openQuiz(this.activeTopic.id);
      }
    });

    // 繪本故事電子書導覽
    this.els.btnStoryBack.addEventListener('click', () => {
      soundManager.playClick();
      this.showView('home');
    });

    this.els.btnStoryToRead.addEventListener('click', () => {
      soundManager.playClick();
      if (this.activeStory) this.openRead(this.activeStory.topicId);
    });

    this.els.btnStoryToQuiz.addEventListener('click', () => {
      soundManager.playClick();
      if (this.activeStory) this.openStoryQuiz(this.activeStory.topicId);
    });

    this.els.btnStorySpeak.addEventListener('click', () => {
      if (!this.activeStory) return;
      if (soundManager.isSpeaking) {
        soundManager.stopSpeaking();
      } else {
        const page = this.activeStory.pages[this.storyPageIndex];
        const audioUrl = `assets/audio/story-${this.activeStory.topicId}-p${this.storyPageIndex}.mp3`;
        soundManager.speak(page.speakText, audioUrl);
      }
    });

    this.els.btnStoryPrev.addEventListener('click', () => {
      if (!this.activeStory || this.storyPageIndex <= 0 || this.isFlipping) return;
      this.turnStoryPage(this.storyPageIndex - 1);
    });

    this.els.btnStoryNext.addEventListener('click', () => {
      if (!this.activeStory || this.isFlipping) return;
      if (this.storyPageIndex < this.activeStory.pages.length - 1) {
        this.turnStoryPage(this.storyPageIndex + 1);
      } else {
        soundManager.playClick();
        this.openStoryQuiz(this.activeStory.topicId);
      }
    });

    document.addEventListener('keydown', e => {
      if (!this.views.story.classList.contains('active') || !this.activeStory || this.isFlipping) return;
      if (e.key === 'ArrowRight' && this.storyPageIndex < this.activeStory.pages.length - 1) {
        this.turnStoryPage(this.storyPageIndex + 1);
      } else if (e.key === 'ArrowLeft' && this.storyPageIndex > 0) {
        this.turnStoryPage(this.storyPageIndex - 1);
      }
    });

    // 平板／手機觸控左右滑動翻頁（繪本故事 ＋ 小學堂）
    this._bindSwipeNavigation(
      this.els.storybookBook,
      () => {
        if (!this.views.story.classList.contains('active') || !this.activeStory || this.isFlipping) return;
        if (this.storyPageIndex < this.activeStory.pages.length - 1) {
          this.turnStoryPage(this.storyPageIndex + 1);
        }
      },
      () => {
        if (!this.views.story.classList.contains('active') || !this.activeStory || this.isFlipping) return;
        if (this.storyPageIndex > 0) {
          this.turnStoryPage(this.storyPageIndex - 1);
        }
      }
    );

    this._bindSwipeNavigation(
      document.getElementById('reader-card'),
      () => {
        if (!this.views.read.classList.contains('active') || !this.activeTopic) return;
        if (this.readPageIndex < this.activeTopic.pages.length - 1) {
          soundManager.playClick();
          this.readPageIndex += 1;
          this.renderReadPage();
        }
      },
      () => {
        if (!this.views.read.classList.contains('active') || !this.activeTopic) return;
        if (this.readPageIndex > 0) {
          soundManager.playClick();
          this.readPageIndex -= 1;
          this.renderReadPage();
        }
      }
    );

    // 測驗頁導覽
    this.els.btnQuizBack.addEventListener('click', () => {
      soundManager.playClick();
      this.quizEngine.cleanup();
      this.showView('home');
    });

    this.els.btnBackToRead.addEventListener('click', () => {
      soundManager.playClick();
      this.quizEngine.cleanup();
      if (this.activeTopic && this.activeTopic.isStoryQuiz) {
        this.openStory(this.activeTopic.sourceTopicId);
      } else if (this.activeTopic && this.activeTopic.pages.length > 0) {
        this.openRead(this.activeTopic.id);
      }
    });

    // 護照頁
    this.els.btnPassportBack.addEventListener('click', () => {
      soundManager.playClick();
      this.showView('home');
    });

    this.els.btnResetProgress.addEventListener('click', () => {
      if (confirm('確定要清除所有徽章與進度，重新開始探險嗎？')) {
        this.progress = defaultProgress();
        saveProgress(this.progress);
        this._applySettings();
        this.renderHome();
        this.renderPassport();
      }
    });

    // 頒獎彈窗
    this.els.btnModalPassport.addEventListener('click', () => {
      soundManager.playClick();
      this.els.modalCelebrate.classList.add('hidden');
      this.renderPassport();
      this.showView('passport');
    });

    this.els.btnModalHome.addEventListener('click', () => {
      soundManager.playClick();
      this.els.modalCelebrate.classList.add('hidden');
      this.renderHome();
      this.showView('home');
    });
  }

  _bindSwipeNavigation(el, onSwipeLeft, onSwipeRight) {
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let tracking = false;

    el.addEventListener('touchstart', e => {
      if (!e.touches || e.touches.length !== 1) {
        tracking = false;
        return;
      }
      if (e.target && e.target.closest('button, a, input, select, textarea, .diagram-step.clickable')) {
        tracking = false;
        return;
      }
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      tracking = true;
    }, { passive: true });

    el.addEventListener('touchcancel', () => {
      tracking = false;
    }, { passive: true });

    el.addEventListener('touchend', e => {
      if (!tracking || !e.changedTouches || e.changedTouches.length !== 1) return;
      tracking = false;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const dt = Date.now() - startTime;

      if (dt > 800) return;
      if (Math.abs(dx) < 48) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.35) return;

      if (dx < 0) onSwipeLeft();
      else onSwipeRight();
    }, { passive: true });
  }

  showView(name) {
    soundManager.stopSpeaking();
    Object.entries(this.views).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    window.scrollTo(0, 0);
    if (name === 'home') {
      this.renderHome();
    }
  }

  _getBadgeCount() {
    return CURRICULUM.filter(t => Boolean(this.progress.quizStars[t.id])).length;
  }

  renderHome() {
    const total = CURRICULUM.length;
    const earned = this._getBadgeCount();
    this.els.badgeCountPill.textContent = `${earned} / ${total}`;
    this.els.homeProgressText.textContent = `已收集 ${earned} / ${total} 枚徽章`;
    this.els.homeProgressFill.style.width = `${(earned / total) * 100}%`;

    this.els.topicGrid.innerHTML = '';
    CURRICULUM.forEach(topic => {
      const stars = this.progress.quizStars[topic.id] || 0;
      const isDone = stars > 0;
      const hasPages = topic.pages.length > 0;
      const hasStory = Boolean(STORIES[topic.id]);
      const storyStars = (this.progress.storyStars && this.progress.storyStars[topic.id]) || 0;
      const actionsClass = hasPages && hasStory ? 'three-col' : (hasPages ? '' : 'single');

      const card = document.createElement('article');
      card.className = `topic-card ${topic.themeClass}`;
      card.innerHTML = `
        <div class="topic-card-img">
          <img src="${topic.coverImage}" alt="${topic.title}" loading="lazy" />
          <span class="topic-status-ribbon ${isDone ? 'done' : ''}">
            ${isDone ? `⭐×${stars} 已過關` : '尚未過關'}
          </span>
        </div>
        <div class="topic-card-body">
          <span class="topic-subtitle-tag">${topic.subtitle}</span>
          <h3>${topic.emoji} ${topic.title}</h3>
          <p>${topic.summary}</p>
          <div class="topic-card-actions ${actionsClass}">
            ${hasPages ? `<button type="button" class="btn-card-read" data-action="read" data-id="${topic.id}">📖 ${topic.readLabel || '讀繪本'}</button>` : ''}
            ${hasStory ? `<button type="button" class="btn-card-story" data-action="story" data-id="${topic.id}">🎨 繪本故事${storyStars ? ' ⭐' : ''}</button>` : ''}
            <button type="button" class="btn-card-quiz" data-action="quiz" data-id="${topic.id}">🎮 玩測驗</button>
          </div>
        </div>
      `;

      card.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          soundManager.playClick();
          const { action, id } = btn.dataset;
          if (action === 'read') this.openRead(id);
          else if (action === 'story') this.openStory(id);
          else this.openQuiz(id);
        });
      });

      this.els.topicGrid.appendChild(card);
    });
  }

  openRead(topicId) {
    const topic = CURRICULUM.find(t => t.id === topicId);
    if (!topic || topic.pages.length === 0) {
      this.openQuiz(topicId);
      return;
    }
    this.activeTopic = topic;
    this.readPageIndex = 0;
    this.els.readTopicBadge.textContent = `${topic.emoji} ${topic.title}`;
    this.els.btnReadToStory.classList.toggle('hidden', !STORIES[topicId]);
    this.renderReadPage();
    this.showView('read');
  }

  openStory(topicId) {
    const story = STORIES[topicId];
    if (!story) return;
    this.activeStory = story;
    this.storyPageIndex = 0;
    this.isFlipping = false;
    this.els.bookFlipLayer.innerHTML = '';
    this.els.storyTopicBadge.innerHTML = `${story.emoji} 繪本故事：${story.insectName}`;
    this.renderStoryPage();
    this.showView('story');
  }

  _applyStoryLeft(page, idx) {
    const plainTitle = page.title.replace(/<[^>]+>/g, '');
    this.els.storyPageImg.src = page.image;
    this.els.storyPageImg.alt = plainTitle;
    this.els.storyNumLeft.textContent = String(idx * 2 + 1);
  }

  _applyStoryRight(page, idx) {
    this.els.storyChapterTag.textContent = page.chapter;
    this.els.storyPageTitle.innerHTML = page.title;
    this.els.storyPageText.innerHTML = page.storyHtml;
    this.els.storyNumRight.textContent = String(idx * 2 + 2);
  }

  _updateStoryControls() {
    const total = this.activeStory.pages.length;
    const idx = this.storyPageIndex;
    this.els.btnStoryPrev.disabled = idx === 0;
    const isLast = idx === total - 1;
    this.els.btnStoryNext.textContent = isLast ? '📝 讀完囉！挑戰 5 題閱讀測驗 ▶' : '下一頁 ▶';
    this.els.storyPageCounter.textContent = `第 ${idx + 1} / ${total} 頁`;

    this.els.storyDots.innerHTML = this.activeStory.pages
      .map((_, i) => `<button type="button" class="page-dot clickable ${i === idx ? 'active' : ''}" data-page-idx="${i}" aria-label="跳至第 ${i + 1} 頁"></button>`)
      .join('');

    this.els.storyDots.querySelectorAll('.page-dot.clickable').forEach(dot => {
      dot.addEventListener('click', () => {
        const target = Number(dot.dataset.pageIdx);
        if (target === this.storyPageIndex || this.isFlipping) return;
        this.turnStoryPage(target);
      });
    });
  }

  renderStoryPage() {
    soundManager.stopSpeaking();
    const page = this.activeStory.pages[this.storyPageIndex];
    this._applyStoryLeft(page, this.storyPageIndex);
    this._applyStoryRight(page, this.storyPageIndex);
    this._updateStoryControls();
  }

  turnStoryPage(targetIdx) {
    const story = this.activeStory;
    if (!story || targetIdx < 0 || targetIdx >= story.pages.length || targetIdx === this.storyPageIndex) return;

    const oldIdx = this.storyPageIndex;
    const direction = targetIdx > oldIdx ? 'next' : 'prev';
    const oldPage = story.pages[oldIdx];
    const newPage = story.pages[targetIdx];

    soundManager.stopSpeaking();
    soundManager.playPageFlip();

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCompact = window.innerWidth <= 900;

    if (prefersReduced || isCompact) {
      this.storyPageIndex = targetIdx;
      this.els.storybookBook.classList.remove('mobile-turn-next', 'mobile-turn-prev');
      void this.els.storybookBook.offsetWidth;
      if (!prefersReduced) {
        this.els.storybookBook.classList.add(direction === 'next' ? 'mobile-turn-next' : 'mobile-turn-prev');
      }
      this.renderStoryPage();
      return;
    }

    this.isFlipping = true;
    this.storyPageIndex = targetIdx;
    this._updateStoryControls();

    const flipLayer = this.els.bookFlipLayer;
    flipLayer.innerHTML = '';

    const sheet = document.createElement('div');
    sheet.className = `book-flip-sheet flip-${direction}`;

    const plainOld = oldPage.title.replace(/<[^>]+>/g, '');
    const plainNew = newPage.title.replace(/<[^>]+>/g, '');

    if (direction === 'next') {
      // 右頁底下先換成新頁文字，左頁維持舊頁插圖直到翻頁完成
      this._applyStoryRight(newPage, targetIdx);
      sheet.innerHTML = `
        <div class="flip-face flip-face-front flip-page-right">
          <div class="storybook-right-head">
            <span class="story-chapter-tag">${oldPage.chapter}</span>
          </div>
          <h2 class="story-page-title">${oldPage.title}</h2>
          <div class="story-page-text">${oldPage.storyHtml}</div>
          <div class="storybook-page-num right">${oldIdx * 2 + 2}</div>
          <div class="flip-shade"></div>
        </div>
        <div class="flip-face flip-face-back flip-page-left">
          <div class="storybook-art-frame">
            <img src="${newPage.image}" alt="${plainNew}" />
          </div>
          <div class="storybook-page-num left">${targetIdx * 2 + 1}</div>
          <div class="flip-shade"></div>
        </div>
      `;
    } else {
      // 左頁底下先換成新頁插圖，右頁維持舊頁文字直到翻頁完成
      this._applyStoryLeft(newPage, targetIdx);
      sheet.innerHTML = `
        <div class="flip-face flip-face-front flip-page-left">
          <div class="storybook-art-frame">
            <img src="${oldPage.image}" alt="${plainOld}" />
          </div>
          <div class="storybook-page-num left">${oldIdx * 2 + 1}</div>
          <div class="flip-shade"></div>
        </div>
        <div class="flip-face flip-face-back flip-page-right">
          <div class="storybook-right-head">
            <span class="story-chapter-tag">${newPage.chapter}</span>
          </div>
          <h2 class="story-page-title">${newPage.title}</h2>
          <div class="story-page-text">${newPage.storyHtml}</div>
          <div class="storybook-page-num right">${targetIdx * 2 + 2}</div>
          <div class="flip-shade"></div>
        </div>
      `;
    }

    flipLayer.appendChild(sheet);

    const finishFlip = () => {
      if (!this.isFlipping) return;
      this.isFlipping = false;
      this._applyStoryLeft(newPage, targetIdx);
      this._applyStoryRight(newPage, targetIdx);
      flipLayer.innerHTML = '';
    };

    sheet.addEventListener('animationend', finishFlip, { once: true });
    setTimeout(finishFlip, 650);
  }

  openStoryQuiz(topicId) {
    const story = STORIES[topicId];
    if (!story || !story.quizzes || story.quizzes.length === 0) return;

    const storyQuizTopic = {
      id: `story-${story.topicId}`,
      sourceTopicId: story.topicId,
      isStoryQuiz: true,
      emoji: story.emoji,
      badgeEmoji: story.badgeEmoji || '📖',
      badgeName: story.badgeName,
      title: `${story.insectName}繪本故事`,
      pages: story.pages,
      quizzes: story.quizzes
    };

    this.activeTopic = storyQuizTopic;
    this.els.quizTopicBadge.textContent = `🎨 ${story.insectName}繪本・5 題閱讀測驗`;
    this.els.btnBackToRead.style.display = 'inline-flex';
    this.els.btnBackToRead.textContent = '📖 再看一次繪本';
    this.showView('quiz');
    this.quizEngine.start(storyQuizTopic);
  }

  renderReadPage() {
    soundManager.stopSpeaking();
    const topic = this.activeTopic;
    const total = topic.pages.length;
    const page = topic.pages[this.readPageIndex];

    this.els.readPageTag.textContent = `第 ${this.readPageIndex + 1} / ${total} 頁`;
    this.els.readCardTitle.innerHTML = page.title;

    const isLifecycle = Boolean(page.lifecycle && Array.isArray(page.lifecycle.stages));
    document.getElementById('reader-card').classList.toggle('is-lifecycle-page', isLifecycle);

    // 圖片與圖解膠囊條
    const diagramHtml = page.diagram && page.diagram.length
      ? `<div class="visual-diagram-bar">
          ${page.diagram.map((step, i) => `
            <span class="diagram-step${isLifecycle ? ' clickable' : ''}" data-stage-idx="${i}">${step}</span>
            ${i < page.diagram.length - 1 ? '<span class="diagram-arrow">➔</span>' : ''}
          `).join('')}
        </div>`
      : '';

    const plainTitle = page.title.replace(/<[^>]+>/g, '');
    if (isLifecycle) {
      const firstSpot = page.lifecycle.stages[0].spot || { x: 50, y: 50, r: 24 };
      this.els.readVisualBox.innerHTML = `
        <div class="lifecycle-img-wrap">
          <div class="lifecycle-img-stage">
            <img src="${page.image}" alt="${plainTitle}" />
            <svg class="spotlight-svg" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <filter id="spot-blur" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.2" />
                </filter>
                <mask id="spot-mask">
                  <rect width="100" height="75" fill="white" />
                  <circle id="spot-hole" cx="${firstSpot.x}" cy="${(firstSpot.y * 0.75).toFixed(2)}" r="${firstSpot.r}" fill="black" filter="url(#spot-blur)" />
                </mask>
              </defs>
              <rect width="100" height="75" fill="rgba(22, 30, 24, 0.54)" mask="url(#spot-mask)" />
              <circle id="spot-ring" class="spotlight-ring" cx="${firstSpot.x}" cy="${(firstSpot.y * 0.75).toFixed(2)}" r="${firstSpot.r}" fill="none" stroke="#facc15" stroke-width="1.35" />
            </svg>
          </div>
        </div>
        ${diagramHtml}
      `;
    } else {
      this.els.readVisualBox.innerHTML = `
        <img src="${page.image}" alt="${plainTitle}" />
        ${diagramHtml}
      `;
    }

    this.els.readFunfactText.innerHTML = page.funFactHtml;

    if (isLifecycle) {
      this.els.readContent.innerHTML = '';
      this._renderLifecyclePanel(topic.id, page.lifecycle);
    } else {
      this.els.readContent.innerHTML = page.contentHtml;
      this.els.readHighlights.innerHTML = (page.highlights || [])
        .map(h => `<div class="highlight-item"><span>🌟</span><span>${h}</span></div>`)
        .join('');
    }

    this.els.btnReadPrev.disabled = this.readPageIndex === 0;
    const isLast = this.readPageIndex === total - 1;
    this.els.btnReadNext.textContent = isLast ? '🎮 讀完了！去玩測驗 ▶' : '下一頁 ▶';

    this.els.readDots.innerHTML = topic.pages
      .map((_, i) => `<span class="page-dot ${i === this.readPageIndex ? 'active' : ''}"></span>`)
      .join('');
  }

  _renderLifecyclePanel(topicId, lifecycle) {
    const container = this.els.readHighlights;
    container.innerHTML = '';

    const panel = document.createElement('div');
    panel.className = 'lifecycle-panel';

    const badgeClass = lifecycle.badgeStyle === 'incomplete' ? 'incomplete' : 'complete';
    panel.innerHTML = `
      <div class="meta-banner">
        <span class="meta-badge ${badgeClass}">${lifecycle.metamorphosisType}</span>
        <span class="meta-note">${lifecycle.metamorphosisNote}</span>
      </div>
      <div class="stage-tabs" role="tablist"></div>
      <div class="stage-detail-card"></div>
    `;

    const tabsEl = panel.querySelector('.stage-tabs');
    const detailEl = panel.querySelector('.stage-detail-card');
    let activeStageIdx = 0;

    const updateSpotlight = idx => {
      const st = lifecycle.stages[idx];
      if (!st || !st.spot) return;
      const hole = this.els.readVisualBox.querySelector('#spot-hole');
      const ring = this.els.readVisualBox.querySelector('#spot-ring');
      const cx = String(st.spot.x);
      const cy = (st.spot.y * 0.75).toFixed(2);
      const rVal = String(st.spot.r);
      if (hole) {
        hole.setAttribute('cx', cx);
        hole.setAttribute('cy', cy);
        hole.setAttribute('r', rVal);
      }
      if (ring) {
        ring.setAttribute('cx', cx);
        ring.setAttribute('cy', cy);
        ring.setAttribute('r', rVal);
      }
      this.els.readVisualBox.querySelectorAll('.diagram-step').forEach((el, i) => {
        el.classList.toggle('active', i === idx);
      });
    };

    const renderStageDetail = idx => {
      activeStageIdx = idx;
      const st = lifecycle.stages[idx];
      tabsEl.querySelectorAll('.stage-tab').forEach((btn, i) => {
        btn.classList.toggle('active', i === idx);
        btn.setAttribute('aria-selected', String(i === idx));
      });
      updateSpotlight(idx);

      detailEl.innerHTML = `
        <div class="stage-detail-head">
          <div class="stage-detail-title">
            <span class="stage-detail-emoji">${st.emoji}</span>
            <span>${st.nameHtml}</span>
          </div>
          <button type="button" class="btn-speak btn-speak-sm" id="btn-stage-speak">🔊 唸這階段</button>
        </div>
        <div class="stage-grid">
          <div class="stage-info-box">
            <div class="stage-info-label">👀 長什麼樣子</div>
            <div class="stage-info-val">${st.lookHtml}</div>
          </div>
          <div class="stage-info-box">
            <div class="stage-info-label">🏠 住在哪裡</div>
            <div class="stage-info-val">${st.homeHtml}</div>
          </div>
          <div class="stage-info-box">
            <div class="stage-info-label">🍽️ 吃什麼／照護</div>
            <div class="stage-info-val">${st.foodHtml}</div>
          </div>
          <div class="stage-info-box">
            <div class="stage-info-label">✨ 變身下一步</div>
            <div class="stage-info-val">${st.nextHtml}</div>
          </div>
        </div>
      `;

      const speakBtn = detailEl.querySelector('#btn-stage-speak');
      speakBtn.addEventListener('click', () => {
        if (soundManager.isSpeaking) {
          soundManager.stopSpeaking();
        } else {
          const audioUrl = `assets/audio/${topicId}-stage${idx}.mp3`;
          soundManager.speak(st.speakText, audioUrl);
        }
      });
    };

    lifecycle.stages.forEach((st, idx) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.className = 'stage-tab';
      tab.innerHTML = `<span class="stage-tab-emoji">${st.emoji}</span><span>${st.step}</span>`;
      tab.addEventListener('click', () => {
        if (idx === activeStageIdx) return;
        soundManager.stopSpeaking();
        soundManager.playClick();
        renderStageDetail(idx);
      });
      tabsEl.appendChild(tab);

      if (idx < lifecycle.stages.length - 1) {
        const arrow = document.createElement('span');
        arrow.className = 'stage-tab-arrow';
        arrow.textContent = lifecycle.badgeStyle === 'incomplete' && idx === 1 ? '➔ (無蛹) ➔' : '➔';
        tabsEl.appendChild(arrow);
      }
    });

    // 讓圖片下方的步驟膠囊也可以直接點擊切換階段與聚光燈
    this.els.readVisualBox.querySelectorAll('.diagram-step.clickable').forEach((el, idx) => {
      if (idx >= lifecycle.stages.length) return;
      el.addEventListener('click', () => {
        if (idx === activeStageIdx) return;
        soundManager.stopSpeaking();
        soundManager.playClick();
        renderStageDetail(idx);
      });
    });

    renderStageDetail(0);
    container.appendChild(panel);
  }

  openQuiz(topicId) {
    const topic = CURRICULUM.find(t => t.id === topicId);
    if (!topic) return;
    this.activeTopic = topic;
    this.els.quizTopicBadge.textContent = `${topic.emoji} ${topic.title}・互動測驗`;
    this.els.btnBackToRead.style.display = topic.pages.length > 0 ? 'inline-flex' : 'none';
    if (topic.readLabel) {
      this.els.btnBackToRead.textContent = `📖 回${topic.readLabel}`;
    }
    this.showView('quiz');
    this.quizEngine.start(topic);
  }

  _handleQuizComplete({ stars }) {
    const topic = this.activeTopic;
    if (topic.isStoryQuiz) {
      if (!this.progress.storyStars) this.progress.storyStars = {};
      const prev = this.progress.storyStars[topic.sourceTopicId] || 0;
      this.progress.storyStars[topic.sourceTopicId] = Math.max(prev, stars);
      saveProgress(this.progress);

      soundManager.playCelebrate();
      this.els.modalBadgeEmoji.textContent = topic.badgeEmoji || '📖';
      this.els.modalTitle.textContent = `太棒了！獲得「${topic.badgeName}」`;
      this.els.modalSubtitle.textContent = `你已經成功完成「${topic.title}」的 5 題閱讀測驗！`;
      this.els.modalStars.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
      this.els.modalCelebrate.classList.remove('hidden');
      this.renderHome();
      return;
    }

    const prev = this.progress.quizStars[topic.id] || 0;
    this.progress.quizStars[topic.id] = Math.max(prev, stars);
    saveProgress(this.progress);

    soundManager.playCelebrate();
    this.els.modalBadgeEmoji.textContent = topic.badgeEmoji || topic.emoji;
    this.els.modalTitle.textContent = `太棒了！獲得「${topic.badgeName}」`;
    this.els.modalSubtitle.textContent = `你已經成功完成「${topic.title}」的所有挑戰！`;
    this.els.modalStars.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    this.els.modalCelebrate.classList.remove('hidden');
    this.renderHome();
  }

  renderPassport() {
    const total = CURRICULUM.length;
    const earned = this._getBadgeCount();
    this.els.passportSummary.textContent =
      earned === total
        ? '🎉 恭喜你收集全部 6 枚徽章！你已經是名副其實的「昆蟲小博士」囉！'
        : `目前已經收集 ${earned} / ${total} 枚徽章，繼續加油收集剩下的昆蟲徽章吧！`;

    this.els.badgeGrid.innerHTML = '';
    CURRICULUM.forEach(topic => {
      const stars = this.progress.quizStars[topic.id] || 0;
      const unlocked = stars > 0;
      const card = document.createElement('div');
      card.className = `badge-card ${unlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="badge-medal">${topic.badgeEmoji || topic.emoji}</div>
        <h3>${topic.badgeName}</h3>
        <p>${topic.title}</p>
        <span class="badge-tag">
          ${unlocked ? `已解鎖・${'⭐'.repeat(stars)}` : '尚未解鎖'}
        </span>
      `;
      this.els.badgeGrid.appendChild(card);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new InsectExplorerApp();
});
})(window);
