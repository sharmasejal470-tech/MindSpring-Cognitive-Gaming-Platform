/**
 * MindSpring Cognitive Platform - Table Preparation Engine (tablepreptask.js)
 * Table Preparation Task game designed for elderly dementia memory assistance,
 * visuospatial orientation, spatial placement, and executive planning.
 */

(function (window) {
  'use strict';

  const Voice = window.MindSpring.Voice;

  // Sound synthesis helpers for Sahi/Galat feedback
  function playSynthAudio(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'sahi') {
        // High pleasant double-chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'galat') {
        // Low siren warning tone
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
        osc.frequency.linearRampToValueAtTime(130, ctx.currentTime + 0.3); // C3
        gain.gain.setValueAtTime(0.4, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
      }
    } catch (e) {
      console.log('Audio synth error:', e);
    }
  }

  const TABLEWARE = [
    { id: 'plate', nameEn: 'Plate', nameHi: 'थाली', icon: '🍽️', defaultZone: 'center' },
    { id: 'glass', nameEn: 'Glass', nameHi: 'गिलास', icon: '🥛', defaultZone: 'topright' },
    { id: 'fork', nameEn: 'Fork', nameHi: 'कांटा (Fork)', icon: '🍴', defaultZone: 'left' },
    { id: 'spoon', nameEn: 'Spoon', nameHi: 'चम्मच', icon: '🥄', defaultZone: 'right' },
    { id: 'knife', nameEn: 'Knife', nameHi: 'छुरी (Knife)', icon: '🔪', defaultZone: 'right' },
    { id: 'napkin', nameEn: 'Napkin', nameHi: 'नेपकिन', icon: '🧻', defaultZone: 'left' }
  ];

  const DISTRACTORS = [
    { id: 'bowl', nameEn: 'Soup Bowl', nameHi: 'कटोरी', icon: '🥣' },
    { id: 'cup', nameEn: 'Tea Cup', nameHi: 'कप', icon: '☕' },
    { id: 'vase', nameEn: 'Flower Vase', nameHi: 'फूलदान', icon: '🏺' }
  ];

  const LEVEL_CONFIGS = [
    { level: 1, peopleCount: 1, itemsPerPerson: ['plate', 'glass', 'fork', 'spoon'], descEn: 'Table for 1 Guest', descHi: '1 व्यक्ति के लिए टेबल' },
    { level: 2, peopleCount: 2, itemsPerPerson: ['plate', 'glass', 'fork', 'spoon', 'knife'], descEn: 'Table for 2 Guests', descHi: '2 लोगों के लिए टेबल' },
    { level: 3, peopleCount: 3, itemsPerPerson: ['plate', 'glass', 'fork', 'spoon', 'knife', 'napkin'], descEn: 'Table for 3 Guests', descHi: '3 लोगों के लिए टेबल' },
    { level: 4, peopleCount: 4, itemsPerPerson: ['plate', 'glass', 'fork', 'spoon', 'knife', 'napkin'], descEn: 'Formal Dining Table (4 Guests)', descHi: '4 लोगों के लिए औपचारिक टेबल' }
  ];

  let gameState = {
    level: 1,
    currentConfig: null,
    tableState: {}, // seatIndex -> { center, left, right, topright }
    selectedItem: null, // item being moved from tray
    errorsInRound: 0,
    trials: [],
    maxLevel: 1,
    startTime: null,
    levelStartTime: null,
    isProcessing: false,
    tutorialTimeout: null,
    recognitionActive: false
  };

  let onSessionCompleteCallback = null;
  let sessionToken = 0;
  let isSessionActive = false;
  const activeTimers = new Set();

  function clearTrackedTimers() {
    activeTimers.forEach(id => clearTimeout(id));
    activeTimers.clear();
    clearTimeout(gameState.tutorialTimeout);
    gameState.tutorialTimeout = null;
  }

  function scheduleTimeout(fn, delay) {
    const token = sessionToken;
    const id = setTimeout(() => {
      activeTimers.delete(id);
      if (!isSessionActive || token !== sessionToken) return;
      fn();
    }, delay);
    activeTimers.add(id);
    return id;
  }

  const TablePrepTask = {
    /**
     * Initialize engine
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;

      gameState.level = 1;
      gameState.trials = [];
      gameState.maxLevel = 1;
      gameState.isProcessing = false;
      gameState.recognitionActive = false;
      gameState.tutorialTimeout = null;

      // Render Instructions Screen
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');

      instrTitle.textContent = "Table Preparation Task (टेबल तैयारी टास्क)";
      instrIcon.textContent = "🍽️";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Set the dining table accurately for the required number of guests!</p>
          <ul>
            <li>First, note how many guests you need to set the table for (e.g., 2 People).</li>
            <li>Identify and place required tableware for each seat:</li>
            <ul>
              <li><strong>Center:</strong> Plate (🍽️)</li>
              <li><strong>Left side:</strong> Fork (🍴) / Napkin (🧻)</li>
              <li><strong>Right side:</strong> Spoon (🥄) / Knife (🔪)</li>
              <li><strong>Top-Right:</strong> Glass (🥛)</li>
            </ul>
            <li>Tap an item from the tray below, then tap the target seat slot to place it!</li>
            <li>Tap <strong>"Verify Table Setting"</strong> when all seats are set.</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> दिए गए मेहमानों की संख्या के लिए सही तरीके से टेबल सेट करें!</p>
          <ul>
            <li>सबसे पहले देखें कि कितने लोगों के लिए टेबल तैयार करनी है (उदा. 2 लोग)।</li>
            <li>प्रत्येक सीट के लिए सही स्थान पर बर्तन रखें:</li>
            <ul>
              <li><strong>बीच में (Center):</strong> थाली (🍽️)</li>
              <li><strong>बाईं ओर (Left):</strong> कांटा/फ़ॉर्क (🍴) / नेपकिन (🧻)</li>
              <li><strong>दाहिनी ओर (Right):</strong> चम्मच (🥄) / छुरी (🔪)</li>
              <li><strong>ऊपर-दाएं (Top-Right):</strong> गिलास (🥛)</li>
            </ul>
            <li>ट्रे से बर्तन पर क्लिक करें, फिर सीट के स्लॉट पर क्लिक करके उसे रखें!</li>
            <li>सभी सीटें सेट होने पर <strong>"टेबल जांचें (Verify Table)"</strong> दबाएं।</li>
          </ul>
        </div>

        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.5rem; border: 2px dashed var(--border-color); border-radius: 8px;">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Interactive guide is ready (टेबल सेट करने की गाइड तैयार है)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem;">
              <button id="btn-tpt-play-tutorial-hi" class="btn btn-secondary">▶️ Play in Hindi (हिंदी)</button>
              <button id="btn-tpt-play-tutorial-en" class="btn btn-outline">▶️ Play in English (अंग्रेजी)</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-tpt-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playTutorial('hi-IN'); };
      document.getElementById('btn-tpt-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playTutorial('en-US'); };

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.disabled = false; // Enabled by default unless active video playing
      startBtn.onclick = () => {
        Voice.stopListening();
        Voice.cancel();
        clearTrackedTimers();
        document.getElementById('game-instructions-screen').classList.add('hidden');
        document.getElementById('game-active-screen').classList.remove('hidden');
        gameState.startTime = new Date();
        this.startLevel();
      };
    },

    /**
     * Interactive guide video with PAUSE-TO-START-ACTIVITY capability
     */
    playTutorial(lang) {
      if (!isSessionActive) return;
      clearTrackedTimers();
      Voice.cancel();
      const stepRunToken = sessionToken;

      let tState = {
        lang: lang,
        isPlaying: true,
        currentStep: 0,
        speed: 0.9
      };

      const startBtn = document.getElementById('btn-start-playing');
      if (startBtn) startBtn.disabled = false; // Always enabled to allow starting activity anytime in between

      const container = document.querySelector('.tutorial-player-container');
      if (!container) return;

      container.innerHTML = `
        <div class="tutorial-video-player">
          <div class="tutorial-player-header">
            <h4>🍽️ Table Prep Explainer Guide (टेबल सेट गाइड)</h4>
            <span class="tutorial-badge" id="tpt-tut-badge">Step 1/4</span>
          </div>
          <div class="tutorial-main-area">
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="tpt-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👨‍🍳</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="tpt-tut-status">Loading guide...</div>
              </div>
            </div>
            <div class="demo-screen-column">
              <div id="tpt-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; width: 100%; max-width: 280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm);">
                <div style="font-size: 2rem;" id="tpt-tut-icon">🍽️</div>
                <div style="font-weight: bold; margin-top: 5px; color: var(--primary);" id="tpt-tut-title">2 People Dining Table</div>
                <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 5px;">Plate Center | Fork Left | Spoon Right</div>
              </div>
            </div>
          </div>
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="tpt-tut-progress-bar">
              <div class="player-progress-fill" id="tpt-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-tpt-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-tpt-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <button id="btn-tpt-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>
            </div>
          </div>
        </div>
      `;

      const steps = {
        'hi-IN': [
          { text: "नमस्ते! इस टास्क में आपको भोजन के लिए सही टेबल तैयार करनी है।", speak: "नमस्ते! इस टास्क में आपको भोजन के लिए सही टेबल तैयार करनी है।" },
          { text: "उदाहरण: 2 लोगों के लिए: 2 थालियाँ, 2 गिलास, 2 कांटे (Forks), और 2 चम्मच।", speak: "उदाहरण: दो लोगों के लिए: दो थालियाँ, दो गिलास, दो कांटे, और दो चम्मच।" },
          { text: "ध्यान रखें: थाली बीच में, कांटा बाईं ओर, चम्मच दाहिनी ओर और गिलास ऊपर-दाएं रखें!", speak: "ध्यान रखें: थाली बीच में, कांटा बाईं ओर, चम्मच दाहिनी ओर और गिलास ऊपर-दाएं रखें!" },
          { text: "बहुत बढ़िया! यदि आप चाहें तो नीचे 'Start Activity' बटन दबाकर अभी गेम शुरू कर सकते हैं।", speak: "बहुत बढ़िया! यदि आप चाहें तो नीचे स्टार्ट बटन दबाकर अभी गेम शुरू कर सकते हैं।" }
        ],
        'en-US': [
          { text: "Hello! In this task you need to set the dining table for guests.", speak: "Hello! In this task you need to set the dining table for guests." },
          { text: "Example for 2 people: Place 2 plates, 2 glasses, 2 forks, and 2 spoons.", speak: "Example for 2 people: Place 2 plates, 2 glasses, 2 forks, and 2 spoons." },
          { text: "Remember spatial positions: Plate in middle, Fork on left, Spoon/Knife on right, Glass top-right!", speak: "Remember spatial positions: Plate in middle, Fork on left, Spoon Knife on right, Glass top-right!" },
          { text: "Great! You can tap 'Start Activity' below whenever you are ready.", speak: "Great! You can tap Start Activity below whenever you are ready." }
        ]
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-tpt-tut-play');
          const avatarEl = document.getElementById('tpt-avatar-wrapper');
          const statusEl = document.getElementById('tpt-tut-status');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) {
            statusEl.textContent = tState.lang === 'hi-IN' 
              ? "गाइड समाप्त! ऊपर या नीचे दिए बटन से खेल शुरू करें।" 
              : "Guide finished! Tap Start Activity below to begin.";
          }
          if (startBtn) startBtn.disabled = false; // Enable when finished
          return;
        }

        const step = activeSteps[tState.currentStep];
        const badgeEl = document.getElementById('tpt-tut-badge');
        const fillEl = document.getElementById('tpt-tut-progress-fill');
        const statusEl = document.getElementById('tpt-tut-status');
        if (!badgeEl || !fillEl || !statusEl) return;
        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';
        statusEl.textContent = step.text;

        const avatar = document.getElementById('tpt-avatar-wrapper');
        if (avatar) avatar.classList.add('speaking');

        const curTok = sessionToken;
        Voice.speak(step.speak, tState.lang, () => {
          if (avatar) avatar.classList.remove('speaking');
          if (tState.isPlaying && isSessionActive && curTok === sessionToken) {
            gameState.tutorialTimeout = scheduleTimeout(() => {
              tState.currentStep++;
              runStep();
            }, 2500);
          }
        }, tState.speed);
      };

      // PAUSE BUTTON CLICK HANDLER: Enable Start Activity immediately when paused!
      document.getElementById('btn-tpt-tut-play').onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          document.getElementById('btn-tpt-tut-play').textContent = "▶️ Play";
          clearTrackedTimers();
          Voice.cancel();
          // KEY REQUIREMENT: ENABLE START ACTIVITY ON PAUSE!
          if (startBtn) startBtn.disabled = false;
        } else {
          tState.isPlaying = true;
          document.getElementById('btn-tpt-tut-play').textContent = "⏸️ Pause";
          runStep();
        }
      };

      document.getElementById('btn-tpt-tut-restart').onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        tState.currentStep = 0;
        tState.isPlaying = true;
        document.getElementById('btn-tpt-tut-play').textContent = "⏸️ Pause";
        runStep();
      };

      const langBtn = document.getElementById('btn-tpt-tut-lang');
      langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
      langBtn.onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        tState.lang = tState.lang === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
        tState.currentStep = 0;
        tState.isPlaying = true;
        runStep();
      };

      runStep();
    },

    /**
     * Start active game level
     */
    startLevel() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      gameState.levelStartTime = new Date();
      gameState.errorsInRound = 0;
      gameState.isProcessing = false;
      gameState.selectedItem = null;

      const config = LEVEL_CONFIGS.find(c => c.level === gameState.level) || LEVEL_CONFIGS[0];
      gameState.currentConfig = config;

      // Reset empty tableState for each guest seat
      gameState.tableState = {};
      for (let i = 0; i < config.peopleCount; i++) {
        gameState.tableState[i] = {
          center: null,
          left: null,
          right: null,
          topright: null
        };
      }

      // Phase 1: Meal Briefing Screen
      this.renderBriefingScreen();
    },

    /**
     * Phase 1: Briefing Screen
     */
    renderBriefingScreen() {
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const config = gameState.currentConfig;

      const requiredItemsList = config.itemsPerPerson.map(itemId => {
        const itemObj = TABLEWARE.find(t => t.id === itemId);
        return {
          item: itemObj,
          count: config.peopleCount
        };
      });

      activeScreen.innerHTML = `
        <div class="tableprep-arena-3d" style="max-width: 700px; margin: 0 auto; text-align: center;">
          <div class="hanoi-stats-bar" style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <button id="btn-tpt-leave-briefing" class="btn-game-exit-top">
              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>
            </button>
            <div style="display: flex; gap: 12px; font-weight: bold;">
              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>
              <span>👨‍👩‍👧 ${isHindi ? 'मेहमानों की संख्या' : 'Guest Count'}: <strong>${config.peopleCount} ${isHindi ? 'लोग' : 'People'}</strong></span>
            </div>
          </div>

          <div style="background: linear-gradient(135deg, rgba(230, 81, 0, 0.08), rgba(255, 152, 0, 0.08)); border: 2px solid var(--accent-orange); border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--shadow-md);">
            <div style="font-size: 3.5rem; margin-bottom: 0.3rem;">🍽️</div>
            <h2 style="color: var(--primary); margin-bottom: 0.5rem; font-size: 2rem;">
              ${isHindi ? `${config.peopleCount} लोगों के लिए टेबल तैयार करें` : `Prepare Table for ${config.peopleCount} ${config.peopleCount === 1 ? 'Person' : 'People'}`}
            </h2>
            <p style="font-weight: 600; color: var(--text-secondary); margin-bottom: 1.2rem;">
              🧠 ${isHindi ? 'प्रत्येक सीट के लिए आवश्यक बर्तनों की कुल संख्या याद रखें:' : 'Remember total tableware count required for all guests:'}
            </p>

            <!-- Required Tableware Summary Cards -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; margin-bottom: 1.5rem;">
              ${requiredItemsList.map(req => `
                <div class="tpt-tray-btn-3d" style="background: var(--bg-card); border: 2px solid var(--primary); border-radius: 12px; padding: 10px; text-align: center;">
                  <div style="font-size: 2.4rem;">${req.item.icon}</div>
                  <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary); margin-top: 4px;">${isHindi ? req.item.nameHi : req.item.nameEn}</div>
                  <div style="margin-top: 6px;">
                    <span style="background: var(--secondary); color: white; padding: 2px 10px; border-radius: 12px; font-weight: bold; font-size: 0.9rem;">Qty: ${req.count}</span>
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="background: var(--bg-card); padding: 10px 16px; border-radius: 8px; border: 1px dashed var(--border-color); font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1.5rem; text-align: left;">
              📌 <strong>${isHindi ? 'स्थान निर्देश' : 'Placement Guide'}:</strong><br>
              • ${isHindi ? 'थाली (Plate): बीच में' : 'Plate: Center slot'}<br>
              • ${isHindi ? 'कांटा/नेपकिन (Fork/Napkin): बाईं ओर (Left slot)' : 'Fork/Napkin: Left slot'}<br>
              • ${isHindi ? 'चम्मच/छुरी (Spoon/Knife): दाहिनी ओर (Right slot)' : 'Spoon/Knife: Right slot'}<br>
              • ${isHindi ? 'गिलास (Glass): ऊपर-दाएं (Top-Right slot)' : 'Glass: Top-Right slot'}
            </div>

            <button id="btn-tpt-start-prep" class="btn btn-primary btn-lg" style="font-size: 1.2rem; padding: 0.8rem 2rem;">
              🍽️ ${isHindi ? 'याद रख लिया! टेबल सेट करें' : 'I Memorized It! Set Table'} ➔
            </button>
          </div>
        </div>
      `;

      const spokenPrompt = isHindi 
        ? `${config.peopleCount} लोगों के लिए टेबल तैयार करें। सही बर्तन और उनकी संख्या याद रखें।` 
        : `Prepare dining table for ${config.peopleCount} people. Memorize required counts and placement.`;
      Voice.speak(spokenPrompt, isHindi ? 'hi-IN' : 'en-US');

      document.getElementById('btn-tpt-leave-briefing').onclick = () => {
        if (window.MindSpring && window.MindSpring.navigateToView) {
          this.exitAndSave();
          window.MindSpring.navigateToView('view-home');
        } else {
          this.exitAndSave();
        }
      };

      document.getElementById('btn-tpt-start-prep').onclick = () => {
        Voice.cancel();
        this.renderTableScreen();
      };
    },

    /**
     * Phase 2: Interactive Table Preparation Arena Screen
     */
    renderTableScreen() {
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const config = gameState.currentConfig;

      // Tableware Tray items: required items + distractors
      const requiredItems = config.itemsPerPerson.map(id => TABLEWARE.find(t => t.id === id));
      const trayItems = [...requiredItems, ...DISTRACTORS].sort(() => 0.5 - Math.random());

      activeScreen.innerHTML = `
        <div class="tableprep-arena-3d" style="max-width: 820px; margin: 0 auto;">
          <div class="hanoi-stats-bar" style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
            <button id="btn-tpt-leave-active" class="btn-game-exit-top">
              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>
            </button>
            <div style="display: flex; gap: 14px; font-weight: bold; font-size: 0.95rem;">
              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>
              <span>👨‍👩‍👧 ${isHindi ? 'टेबल लक्ष्य' : 'Goal'}: <strong>${config.peopleCount} ${isHindi ? 'सीटें तैयार करें' : 'Seats Setup'}</strong></span>
            </div>
          </div>

          <!-- Siren Banner Alert -->
          <div id="tpt-siren-banner" class="sart-siren-banner hidden"></div>

          <!-- Voice Assistant Mode Box -->
          <div class="card" style="margin-bottom: 1.2rem; padding: 0.85rem 1.2rem; text-align: center; border: 2px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--bg-card);">
            <div style="text-align: left;">
              <h4 style="margin: 0; color: var(--primary); display: flex; align-items: center; gap: 6px; font-size: 1.05rem;">
                <span>🎙️</span> <span>${isHindi ? 'आवाज़ सहायक (Speak Table Setup):' : 'Voice Input (Speak Table Setup):'}</span>
              </h4>
              <div id="tpt-mic-status" style="font-weight: 600; font-size: 0.85rem; margin-top: 3px; color: var(--text-secondary);">
                ${isHindi ? 'माइक दबाएं और बर्तन व स्थान बोलें (उदा: "थाली बीच में" या "जांचें")' : 'Tap mic and speak item & slot (e.g., "plate center" or "verify")'}
              </div>
            </div>

            <button id="btn-tpt-mic" class="mic-pulse-btn" style="width: 54px; height: 54px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); flex-shrink: 0;">
              🎙️
            </button>
          </div>

          <!-- 3D Dining Table Surface Layout -->
          <div class="tpt-dining-table-3d">
            <h4 style="margin: 0 0 1rem 0; color: #ffffff; text-align: center; font-size: 1.15rem; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">
              🪑 ${isHindi ? 'डाइनिंग टेबल (प्रत्येक सीट पर सही बर्तन रखें):' : 'Dining Table (Place items in correct slots for each guest):'}
            </h4>

            <!-- Seat Grids in 3D -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px;">
              ${Array.from({ length: config.peopleCount }).map((_, seatIdx) => `
                <div class="tpt-seat-card-3d">
                  <div style="font-weight: 700; font-size: 0.95rem; color: var(--primary); text-align: center; margin-bottom: 8px; border-bottom: 1px dashed var(--border-color); padding-bottom: 4px;">
                    👤 ${isHindi ? `सीट ${seatIdx + 1} (Guest ${seatIdx + 1})` : `Guest Seat ${seatIdx + 1}`}
                  </div>

                  <!-- 4 Spatial Placement Target Slots per Guest -->
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; justify-items: center; align-items: center; padding: 6px;">
                    
                    <!-- Left Slot (Fork / Napkin) -->
                    <div class="tpt-slot tpt-slot-3d" data-seat="${seatIdx}" data-zone="left" style="width: 72px; height: 72px; border: 2.5px dashed #38b000; background: rgba(56, 176, 0, 0.15); border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: bold; color: #38b000; cursor: pointer; position: relative; z-index: 10;">
                      <span>Left (🍴)</span>
                      <span class="slot-val" style="font-size: 1.6rem;">${gameState.tableState[seatIdx].left ? gameState.tableState[seatIdx].left.icon : '🍴'}</span>
                    </div>

                    <!-- Top-Right Slot (Glass) -->
                    <div class="tpt-slot tpt-slot-3d" data-seat="${seatIdx}" data-zone="topright" style="width: 72px; height: 72px; border: 2.5px dashed #3a86ff; background: rgba(58, 134, 255, 0.15); border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: bold; color: #3a86ff; cursor: pointer; position: relative; z-index: 10;">
                      <span>Glass (🥛)</span>
                      <span class="slot-val" style="font-size: 1.6rem;">${gameState.tableState[seatIdx].topright ? gameState.tableState[seatIdx].topright.icon : '🥛'}</span>
                    </div>

                    <!-- Center Slot (Plate) -->
                    <div class="tpt-slot tpt-slot-3d" data-seat="${seatIdx}" data-zone="center" style="width: 82px; height: 82px; border: 2.5px dashed #ff0054; background: rgba(255, 0, 84, 0.15); border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: bold; color: #ff0054; cursor: pointer; position: relative; z-index: 10;">
                      <span>Plate (🍽️)</span>
                      <span class="slot-val" style="font-size: 1.9rem;">${gameState.tableState[seatIdx].center ? gameState.tableState[seatIdx].center.icon : '🍽️'}</span>
                    </div>

                    <!-- Right Slot (Spoon / Knife) -->
                    <div class="tpt-slot tpt-slot-3d" data-seat="${seatIdx}" data-zone="right" style="width: 72px; height: 72px; border: 2.5px dashed #ffb703; background: rgba(255, 183, 3, 0.15); border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: bold; color: #d48800; cursor: pointer; position: relative; z-index: 10;">
                      <span>Right (🥄)</span>
                      <span class="slot-val" style="font-size: 1.6rem;">${gameState.tableState[seatIdx].right ? gameState.tableState[seatIdx].right.icon : '🥄'}</span>
                    </div>

                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Cutlery & Tableware Storage Tray (3D Elevated) -->
          <div style="background: var(--bg-card); border: 2px solid var(--border-color); border-radius: 14px; padding: 1.2rem; margin-bottom: 1.5rem; text-align: center; box-shadow: var(--shadow-sm);">
            <h4 style="margin: 0 0 0.8rem 0; color: var(--text-secondary);">
              🧰 ${isHindi ? 'बर्तनों की ट्रे (बर्तन पर क्लिक करें, फिर सीट के स्लॉट में रखें):' : 'Tableware Tray (Click an item, then click target slot on table):'}
            </h4>

            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 12px;" id="tpt-tray-container">
              ${trayItems.map(item => `
                <button class="tpt-tray-btn tpt-tray-btn-3d btn btn-outline" data-id="${item.id}" style="padding: 8px 16px; font-size: 1.05rem; display: inline-flex; align-items: center; gap: 6px; border-width: 2px;">
                  <span style="font-size: 1.6rem;">${item.icon}</span>
                  <span style="font-weight: bold;">${isHindi ? item.nameHi : item.nameEn}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Verification Action & Guidance Buttons -->
          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; text-align: center;">
            <button id="btn-tpt-guide-peek" class="btn btn-outline btn-lg" style="font-size: 1.05rem; padding: 0.85rem 1.5rem;">
              💡 ${isHindi ? 'गाइड देखें (Placement Guide)' : 'Placement Guide'}
            </button>
            <button id="btn-tpt-verify" class="btn btn-primary btn-lg" style="font-size: 1.2rem; padding: 0.85rem 2.5rem;">
              ✅ ${isHindi ? 'टेबल जांचें (Verify Table Setting)' : 'Verify Table Setting'} ➔
            </button>
          </div>
        </div>
      `;

      // Bind Exit Game Buttons
      document.getElementById('btn-tpt-leave-active').onclick = () => {
        if (window.MindSpring && window.MindSpring.navigateToView) {
          this.exitAndSave();
          window.MindSpring.navigateToView('view-home');
        } else {
          this.exitAndSave();
        }
      };

      // Bind Placement Guide Peek
      document.getElementById('btn-tpt-guide-peek').onclick = () => {
        this.renderBriefingScreen();
      };

      // Bind Tray Item Buttons
      document.querySelectorAll('.tpt-tray-btn').forEach(btn => {
        btn.onclick = () => {
          const itemId = btn.getAttribute('data-id');
          this.selectTrayItem(itemId, btn);
        };
      });

      // Bind Table Seat Target Slots
      document.querySelectorAll('.tpt-slot').forEach(slot => {
        slot.onclick = () => {
          const seatIdx = parseInt(slot.getAttribute('data-seat'), 10);
          const zone = slot.getAttribute('data-zone');
          this.placeItemInSlot(seatIdx, zone, slot);
        };
      });

      // Bind Verify button
      document.getElementById('btn-tpt-verify').onclick = () => {
        this.verifyTableSetting();
      };

      // Bind Mic Button
      const micBtn = document.getElementById('btn-tpt-mic');
      const micStatus = document.getElementById('tpt-mic-status');

      if (micBtn) {
        micBtn.onclick = () => {
          if (gameState.recognitionActive) {
            Voice.stopListening();
            gameState.recognitionActive = false;
            micBtn.style.background = 'var(--secondary)';
            micBtn.classList.remove('mic-listening-pulse');
            micStatus.textContent = isHindi ? 'माइक बंद। तैयार।' : 'Mic stopped. Ready.';
          } else {
            gameState.recognitionActive = true;
            micBtn.style.background = 'var(--accent-red)';
            micBtn.classList.add('mic-listening-pulse');

            const speechLang = isHindi ? 'hi-IN' : 'en-US';
            Voice.listen(speechLang,
              (result) => {
                this.parseSpeechTableware(result);
              },
              (state, statusMsg) => {
                if (micStatus) micStatus.textContent = statusMsg;
                if (state === 'listening') {
                  micBtn.style.background = 'var(--accent-red)';
                } else if (state === 'done' || state === 'error') {
                  micBtn.style.background = 'var(--secondary)';
                  micBtn.classList.remove('mic-listening-pulse');
                  gameState.recognitionActive = false;
                }
              }
            );
          }
        };
      }

      const promptMsg = isHindi ? `बर्तन चुनें और सीट के स्लॉट पर रखें।` : `Select tableware and place in seat slots.`;
      Voice.speak(promptMsg, isHindi ? 'hi-IN' : 'en-US');
    },

    /**
     * Handle tray item selection
     */
    selectTrayItem(itemId, btnElement) {
      const allItems = [...TABLEWARE, ...DISTRACTORS];
      const itemObj = allItems.find(i => i.id === itemId);
      if (!itemObj) return;

      gameState.selectedItem = itemObj;

      // Highlight selected tray button
      document.querySelectorAll('.tpt-tray-btn').forEach(b => {
        b.style.borderColor = 'var(--border-color)';
        b.style.background = 'white';
      });
      btnElement.style.borderColor = 'var(--primary)';
      btnElement.style.background = 'var(--primary-light)';
    },

    /**
     * Handle slot placement
     */
    placeItemInSlot(seatIdx, zone, slotElement) {
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const existingItem = gameState.tableState[seatIdx] ? gameState.tableState[seatIdx][zone] : null;

      if (!gameState.selectedItem) {
        if (existingItem) {
          // Clear item from slot if clicked without tray item selected
          gameState.tableState[seatIdx][zone] = null;
          const valSpan = slotElement.querySelector('.slot-val');
          if (valSpan) {
            const defaultIcons = { center: '🍽️', left: '🍴', right: '🥄', topright: '🥛' };
            valSpan.textContent = defaultIcons[zone] || '❓';
          }
          slotElement.style.borderStyle = 'dashed';
          slotElement.style.background = 'rgba(255,255,255,0.2)';
          playSynthAudio('galat');
          return;
        } else {
          const defaultIcons = { center: 'Plate (थाली)', left: 'Fork / Napkin (कांटा)', right: 'Spoon / Knife (चम्मच)', topright: 'Glass (गिलास)' };
          const tipMsg = isHindi 
            ? `पहले ट्रे से बर्तन चुनें, फिर ${defaultIcons[zone] || zone} पर रखें।` 
            : `Select an item from the tray below, then tap here to place ${defaultIcons[zone] || zone}.`;
          Voice.speak(tipMsg, isHindi ? 'hi-IN' : 'en-US');
          return;
        }
      }

      const item = gameState.selectedItem;
      if (!gameState.tableState[seatIdx]) {
        gameState.tableState[seatIdx] = { center: null, left: null, right: null, topright: null };
      }
      gameState.tableState[seatIdx][zone] = item;
      playSynthAudio('sahi');

      // Update Slot DOM
      const valSpan = slotElement.querySelector('.slot-val');
      if (valSpan) {
        valSpan.textContent = item.icon;
        valSpan.style.animation = 'animate-pop-in 0.3s ease';
      }

      slotElement.style.borderStyle = 'solid';
      slotElement.style.background = '#eef7f2';

      // Reset active selection
      gameState.selectedItem = null;
      document.querySelectorAll('.tpt-tray-btn').forEach(b => {
        b.style.borderColor = 'var(--border-color)';
        b.style.background = 'white';
      });
    },

    /**
     * Verify table setting accuracy
     */
    verifyTableSetting() {
      if (!isSessionActive || gameState.isProcessing) return;

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const config = gameState.currentConfig;
      const sirenBanner = document.getElementById('tpt-siren-banner');

      let isCorrect = true;
      let errorReason = '';

      // Check each seat for required items and correct zones
      for (let seatIdx = 0; seatIdx < config.peopleCount; seatIdx++) {
        const seatState = gameState.tableState[seatIdx];

        config.itemsPerPerson.forEach(reqItemId => {
          const reqItem = TABLEWARE.find(t => t.id === reqItemId);
          if (!reqItem) return;

          const defaultZone = reqItem.defaultZone; // e.g. center, left, right, topright
          const placedInDefaultZone = seatState[defaultZone];

          // Check if item is placed in correct spatial zone
          if (!placedInDefaultZone || placedInDefaultZone.id !== reqItemId) {
            // Also check if placed in another zone of seat
            const placedAnywhereInSeat = Object.values(seatState).some(item => item && item.id === reqItemId);
            if (!placedAnywhereInSeat) {
              isCorrect = false;
              errorReason = isHindi 
                ? `सीट ${seatIdx + 1} पर ${reqItem.nameHi} गायब है!` 
                : `Seat ${seatIdx + 1} is missing ${reqItem.nameEn}!`;
            } else {
              isCorrect = false;
              errorReason = isHindi 
                ? `सीट ${seatIdx + 1} पर ${reqItem.nameHi} गलत स्थान पर रखा है!` 
                : `${reqItem.nameEn} on Seat ${seatIdx + 1} is placed in the wrong position!`;
            }
          }
        });
      }

      if (isCorrect) {
        // SAHI JAWAB!
        gameState.isProcessing = true;
        playSynthAudio('sahi');

        sirenBanner.className = 'sart-siren-banner sahi-jawabs-banner';
        sirenBanner.innerHTML = `
          <span style="font-size: 1.5rem;">✅</span>
          <span>${isHindi ? 'सही जवाब! (Sahi Jawab!)' : 'PERFECT TABLE SETTING!'} - ${isHindi ? 'सभी बर्तन और स्थान बिल्कुल सही हैं!' : 'All items and spatial positions are accurate!'}</span>
        `;
        sirenBanner.classList.remove('hidden');

        gameState.maxLevel = Math.max(gameState.maxLevel, gameState.level);
        const duration = new Date() - gameState.levelStartTime;
        const totalItems = config.peopleCount * config.itemsPerPerson.length;
        const accuracyPct = Math.max(0, Math.round(((totalItems - gameState.errorsInRound) / totalItems) * 100));

        gameState.trials.push({
          level: gameState.level,
          peopleCount: config.peopleCount,
          itemsPerSeat: config.itemsPerPerson.length,
          errors: gameState.errorsInRound,
          accuracyPct: accuracyPct,
          correct: (gameState.errorsInRound === 0),
          duration: duration
        });

        Voice.speak(isHindi ? `शाबाश! सही जवाब, टेबल पूरी तरह तैयार है!` : `Great job! Table is perfectly set!`, isHindi ? 'hi-IN' : 'en-US');

        scheduleTimeout(() => {
          if (sirenBanner) sirenBanner.classList.add('hidden');
          this.handleLevelCompleted();
        }, 1500);

      } else {
        // GALAT JAWAB!
        gameState.errorsInRound++;
        playSynthAudio('galat');

        sirenBanner.className = 'sart-siren-banner galat-jawabs-banner siren-pulse';
        sirenBanner.innerHTML = `
          <span style="font-size: 1.5rem;">🚨</span>
          <span>${isHindi ? 'गलत जवाब! (Galat Jawab!)' : 'INCORRECT SETTING!'} - ${errorReason}</span>
        `;
        sirenBanner.classList.remove('hidden');

        Voice.speak(isHindi ? `गलत जवाब! स्थान और बर्तन जांचें।` : `Incorrect table setting! Check item positions.`, isHindi ? 'hi-IN' : 'en-US');
        scheduleTimeout(() => {
          if (sirenBanner) sirenBanner.classList.add('hidden');
        }, 2000);
      }
    },

    /**
     * Level finished handler
     */
    handleLevelCompleted() {
      if (!isSessionActive) return;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      let promptTitle = isHindi ? "टेबल सफलतापूर्वक सेट हो गई! 🍽️" : "Table Prep Completed! 🍽️";
      let promptBody = isHindi 
        ? `आपने स्तर ${gameState.level} की टेबल तैयारी पूरी कर ली!`
        : `You set the table for Level ${gameState.level} guests!`;

      if (gameState.level < 4) {
        gameState.level++;
        promptBody += isHindi 
          ? ` चलिए अगले स्तर ${gameState.level} की टेबल चुनौती पर चलते हैं।`
          : ` Moving on to level ${gameState.level} table setup!`;

        const activeScreen = document.getElementById('game-active-screen');
        activeScreen.innerHTML = `
          <div class="game-sub-screen">
            <div class="results-celebration">🍽️</div>
            <h2>${promptTitle}</h2>
            <p style="font-size: 1.25rem; margin: 1rem 0 2rem 0; max-width: 600px;">${promptBody}</p>
            <div class="results-actions">
              <button id="btn-tpt-finish" class="btn btn-outline">${isHindi ? 'सहेजें और बाहर निकलें' : 'Save & Exit'}</button>
              <button id="btn-tpt-next" class="btn btn-primary">${isHindi ? 'अगला स्तर ➔' : 'Next Level ➔'}</button>
            </div>
          </div>
        `;

        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');

        document.getElementById('btn-tpt-next').onclick = () => {
          this.startLevel();
        };
        document.getElementById('btn-tpt-finish').onclick = () => {
          this.finishSession();
        };
      } else {
        promptBody += isHindi 
          ? ` बधाई हो! आप टेबल तैयारी और विजुओस्पेशियल मास्टर बन गए हैं!`
          : ` Congratulations! You mastered all table prep levels!`;
        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');
        scheduleTimeout(() => this.finishSession(), 2000);
      }
    },

    /**
     * Terminate session
     */
    finishSession() {
      this.cleanup();
      const summary = {
        tablePrepTaskMax: gameState.maxLevel
      };

      document.getElementById('game-active-screen').classList.add('hidden');
      const resultsScreen = document.getElementById('game-results-screen');
      resultsScreen.classList.remove('hidden');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const statsContainer = document.getElementById('results-stats-container');
      statsContainer.innerHTML = `
        <div class="result-metric">
          <div class="metric-val">${gameState.maxLevel}</div>
          <div class="metric-lbl">${isHindi ? 'अधिकतम स्तर पार किया' : 'Max Level Cleared'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.length}</div>
          <div class="metric-lbl">${isHindi ? 'टेबल दौर पूर्ण' : 'Table Prep Tasks Cleared'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    /**
     * Parse vocalized speech to select or place tableware
     */
    parseSpeechTableware(transcript) {
      const phrase = transcript.toLowerCase().trim();
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      // Check for Verify command
      const verifySynonyms = ['verify', 'check', 'done', 'finish', 'janch', 'jaanch', 'जांचें', 'चेक', 'सफल'];
      if (verifySynonyms.some(w => phrase.includes(w))) {
        this.verifyTableSetting();
        return;
      }

      // Map item names & synonyms
      const ITEM_MAP = {
        plate: ['plate', 'thali', 'थाली', 'प्लेट'],
        glass: ['glass', 'gilas', 'gilass', 'गिलास', 'ग्लास'],
        fork: ['fork', 'kanta', 'kante', 'कांटा', 'फॉर्क'],
        spoon: ['spoon', 'chammach', 'chamach', 'चम्मच', 'स्पून'],
        knife: ['knife', 'chhuri', 'churi', 'छुरी', 'चाकू'],
        napkin: ['napkin', 'napkin', 'नेपकिन'],
        bowl: ['bowl', 'katori', 'कटोरी'],
        cup: ['cup', 'kap', 'कप'],
        vase: ['vase', 'phooldan', 'fuldan', 'फूलदान']
      };

      // Detect item
      let matchedItem = null;
      const allItems = [...TABLEWARE, ...DISTRACTORS];

      Object.entries(ITEM_MAP).forEach(([itemId, synonyms]) => {
        if (synonyms.some(s => phrase.includes(s))) {
          matchedItem = allItems.find(i => i.id === itemId);
        }
      });

      if (!matchedItem) {
        const notFoundMsg = isHindi ? "बर्तन का नाम समझ नहीं आया। फिर से बोलें।" : "Could not identify tableware. Please try again.";
        Voice.speak(notFoundMsg, isHindi ? 'hi-IN' : 'en-US');
        return;
      }

      // Detect seat target slot if specified
      let seatIndex = 0; // default to first seat
      if (phrase.includes('seat 2') || phrase.includes('guest 2') || phrase.includes('dusri') || phrase.includes('दूसरी') || phrase.includes('दो')) {
        seatIndex = 1;
      } else if (phrase.includes('seat 3') || phrase.includes('guest 3') || phrase.includes('teesri') || phrase.includes('तीसरी') || phrase.includes('तीन')) {
        seatIndex = 2;
      } else if (phrase.includes('seat 4') || phrase.includes('guest 4') || phrase.includes('chauthi') || phrase.includes('चौथी') || phrase.includes('चार')) {
        seatIndex = 3;
      }

      // Detect target spatial zone if specified
      let zone = matchedItem.defaultZone || 'center';
      if (phrase.includes('top right') || phrase.includes('top-right') || phrase.includes('top') || phrase.includes('upper') || phrase.includes('ऊपर') || matchedItem.id === 'glass') {
        zone = 'topright';
      } else if (phrase.includes('left') || phrase.includes('bai') || phrase.includes('baaye') || phrase.includes('बायां') || phrase.includes('बाईं')) {
        zone = 'left';
      } else if (phrase.includes('right') || phrase.includes('dai') || phrase.includes('daaye') || phrase.includes('दायां') || phrase.includes('दाहिनी')) {
        zone = 'right';
      } else if (phrase.includes('center') || phrase.includes('middle') || phrase.includes('bich') || phrase.includes('बीच')) {
        zone = 'center';
      }

      // Place item in tableState
      if (gameState.tableState[seatIndex]) {
        gameState.tableState[seatIndex][zone] = matchedItem;

        // Update DOM element for that target slot
        const slotEl = document.querySelector(`.tpt-slot[data-seat="${seatIndex}"][data-zone="${zone}"]`);
        if (slotEl) {
          const valSpan = slotEl.querySelector('.slot-val');
          if (valSpan) {
            valSpan.textContent = matchedItem.icon;
            valSpan.style.animation = 'animate-pop-in 0.3s ease';
          }
          slotEl.style.borderStyle = 'solid';
          slotEl.style.background = '#eef7f2';
        }

        const itemName = isHindi ? matchedItem.nameHi : matchedItem.nameEn;
        const msg = isHindi 
          ? `${itemName} सीट ${seatIndex + 1} पर रखा गया!` 
          : `${itemName} placed on seat ${seatIndex + 1}!`;
        Voice.speak(msg, isHindi ? 'hi-IN' : 'en-US');
      }
    },

    exitAndSave() {
      this.cleanup();
      const summary = { tablePrepTaskMax: gameState.maxLevel };
      if (onSessionCompleteCallback && gameState.trials.length > 0) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
      return { trials: gameState.trials, summary };
    },

    cleanup() {
      isSessionActive = false;
      sessionToken++;
      Voice.stopListening();
      Voice.cancel();
      clearTrackedTimers();
      gameState.isProcessing = false;
      gameState.recognitionActive = false;
    }
  };

  window.MindSpring = window.MindSpring || {};
  window.MindSpring.TablePrepTask = TablePrepTask;

})(window);
