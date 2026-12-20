/**
 * MindSpring Cognitive Platform - Spatial Span Engine (spatialspan.js)
 * Corsi Block Tapping task with support for visual tap patterns, block numbers,
 * and voice recognition of sequence numbers (e.g., "1 - 5 - 3").
 */

(function (window) {
  'use strict';

  // Import Voice helper
  const Voice = window.MindSpring.Voice;

  const DAILY_SPATIAL_THEMES = [
    { en: 'Sunday Emerald Corsi Pattern', hi: 'रविवार पन्ना स्थानिक पैटर्न' },
    { en: 'Monday Ruby Block Sequence', hi: 'सोमवार माणिक ब्लॉक अनुक्रम' },
    { en: 'Tuesday Amber Visuospatial Flow', hi: 'मंगलवार अंबर स्थानिक प्रवाह' },
    { en: 'Wednesday Sapphire Grid Challenge', hi: 'बुधवार नीलम ग्रिड चुनौती' },
    { en: 'Thursday Golden Corsi Sequence', hi: 'गुरुवार स्वर्णिम कोर्सी अनुक्रम' },
    { en: 'Friday Amethyst Spatial Recall', hi: 'शुक्रवार जामुनी स्थानिक स्मरण' },
    { en: 'Saturday Turquoise Block Master', hi: 'शनिवार फ़िरोज़ी ब्लॉक मास्टर' }
  ];

  function getTodaySpatialTheme() {
    const t = DAILY_SPATIAL_THEMES[window.MindSpring.Daily.index(DAILY_SPATIAL_THEMES.length, 'spatial-theme')] || DAILY_SPATIAL_THEMES[0];
    return { en: window.MindSpring.Daily.noDay(t.en), hi: window.MindSpring.Daily.noDay(t.hi) };
  }

  const DIGIT_WORDS_MAP = {
    '1': 1, 'one': 1, 'एक': 1, 'ek': 1, 'वन': 1,
    '2': 2, 'two': 2, 'दो': 2, 'do': 2, 'टू': 2,
    '3': 3, 'three': 3, 'तीन': 3, 'teen': 3, 'थ्री': 3,
    '4': 4, 'four': 4, 'चार': 4, 'chaar': 4, 'फोर': 4,
    '5': 5, 'five': 5, 'पाँच': 5, 'panch': 5, 'पांच': 5, 'फाइव': 5,
    '6': 6, 'six': 6, 'छह': 6, 'छः': 6, 'chhah': 6, 'सिक्स': 6,
    '7': 7, 'seven': 7, 'सात': 7, 'saat': 7, 'सेवन': 7,
    '8': 8, 'eight': 8, 'आठ': 8, 'aath': 8, 'एट': 8,
    '9': 9, 'nine': 9, 'नौ': 9, 'nou': 9, 'नाइन': 9
  };

  let gameState = {
    currentLength: 2,
    trialInLength: 1,      // 1 or 2 trials per difficulty level
    sequence: [],          // Array of block indices (0-8)
    enteredSequence: [],   // Array of user-clicked indices
    trials: [],            // List of logged trials in this session
    maxSpan: 0,
    startTime: null,
    inputActive: false,
    startTimeout: null,
    flashTimeout: null,
    interBlockTimeout: null,
    tutorialTimeout: null,
    speechLang: 'hi-IN',   // Default voice language
    recognitionActive: false,
    tutorialPlaying: false
  };

  let onSessionCompleteCallback = null;
  let voiceLangToggle = 'hi-IN'; // Global language selection state
  let sessionToken = 0;
  let isSessionActive = false;
  const activeTimers = new Set();

  function clearTrackedTimers() {
    activeTimers.forEach(id => clearTimeout(id));
    activeTimers.clear();
    clearTimeout(gameState.tutorialTimeout);
    clearTimeout(gameState.startTimeout);
    clearTimeout(gameState.flashTimeout);
    clearTimeout(gameState.interBlockTimeout);
    gameState.tutorialTimeout = null;
    gameState.startTimeout = null;
    gameState.flashTimeout = null;
    gameState.interBlockTimeout = null;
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

  const SpatialSpan = {
    /**
     * Set up instructions and start button triggers
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;
      
      gameState.trials = [];
      gameState.currentLength = 2;
      gameState.trialInLength = 1;
      gameState.maxSpan = 0;
      gameState.inputActive = false;
      gameState.recognitionActive = false;
      gameState.tutorialPlaying = false;
      gameState.tutorialTimeout = null;

      voiceLangToggle = 'hi-IN';
      gameState.speechLang = voiceLangToggle;

      // Render Instructions
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');
      
      instrTitle.textContent = "Spatial Memory Span";
      instrIcon.textContent = "🟢";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Repeat the pattern of flashing circles in order.</p>
          <ul>
            <li>A grid of circles will appear. Some will light up in a sequence.</li>
            <li>Remember the sequence!</li>
            <li>Tap the circles in order, OR tap the microphone and speak their numbers (e.g. *"one, four"*).</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> चमकते गोल घेरों के पैटर्न को याद रखें और दोहराएं।</p>
          <ul>
            <li>स्क्रीन पर गोल घेरों का ग्रिड दिखेगा। कुछ घेरे एक निश्चित क्रम में चमकेंगे।</li>
            <li>चमकने का क्रम याद रखें!</li>
            <li>चमकना बंद होने पर, गोल घेरों को छुएं या माइक बटन दबाकर उनके नंबर बोलें (जैसे *"एक, चार"*)।</li>
          </ul>
        </div>

        <!-- Interactive Tutorial Container -->
        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.5rem; border: 2px dashed var(--border-color); border-radius: 8px;">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Interactive video guide is ready (वीडियो मार्गदर्शिका तैयार है)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem;">
              <button id="btn-ss-play-tutorial-hi" class="btn btn-secondary">▶️ Play in Hindi (हिंदी)</button>
              <button id="btn-ss-play-tutorial-en" class="btn btn-outline">▶️ Play in English (अंग्रेजी)</button>
            </div>
          </div>
        </div>
      `;

      // Bind tutorials
      document.getElementById('btn-ss-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('hi-IN'); };
      document.getElementById('btn-ss-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('en-US'); };

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.onclick = () => {
        Voice.stopListening();
        Voice.cancel();
        clearTrackedTimers();
        document.getElementById('game-instructions-screen').classList.add('hidden');
        document.getElementById('game-active-screen').classList.remove('hidden');
        this.startTrial();
      };
    },

    /**
     * Run simulated demonstration of corsi tapping (Caregiver Explainer Video Player)
     */
    playInteractiveTutorial(initialLang) {
      clearTrackedTimers();
      Voice.cancel();

      let tState = {
        lang: initialLang,
        isPlaying: true,
        currentStep: 0,
        speed: 1.0,
        subTimeout: null
      };
      const stepRunToken = sessionToken;

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.disabled = false;

      const container = document.querySelector('.tutorial-player-container');
      if (!container) return;

      container.innerHTML = `
        <div class="tutorial-video-player">
          <div class="tutorial-player-header">
            <h4>🎥 Interactive Video Explainer (वीडियो गाइड)</h4>
            <span class="tutorial-badge" id="ss-tut-badge">Step 1/4</span>
          </div>
          <div class="tutorial-main-area">
            <!-- Left Side: Assistant Caregiver -->
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="ss-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍⚕️</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="ss-tut-status">
                  Loading explainer...
                </div>
              </div>
            </div>
            <!-- Right Side: Simulated Game Screen -->
            <div class="demo-screen-column">
              <div id="ss-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction:column; align-items: center; justify-content: center; font-size: 1.8rem; width:100%; max-width:280px; border: 2px solid var(--border-color); position: relative; overflow: hidden; box-shadow: var(--shadow-sm);">
                <div style="display:flex; gap:10px;">
                  <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">1</span>
                  <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">2</span>
                  <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">3</span>
                </div>
              </div>
            </div>
          </div>
          <!-- Player Controls -->
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="ss-tut-progress-bar" title="Click timeline to seek step">
              <div class="player-progress-fill" id="ss-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-ss-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-ss-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button id="btn-ss-tut-lang" class="btn btn-outline btn-sm" style="min-height:38px; font-weight:600;">🌐 हिंदी</button>
                <select id="select-ss-tut-speed" class="player-dropdown-select">
                  <option value="0.75">Slower (धीमी)</option>
                  <option value="1.0" selected>Normal (सामान्य)</option>
                  <option value="1.25">Faster (तेज़)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      `;

      const steps = {
        'hi-IN': [
          { text: "नमस्ते! चलिए चमकते घेरों का खेल सीखते हैं। यहाँ कुछ घेरे हैं। इनमें से कुछ घेरे एक क्रम में चमकेंगे। देखिए, घेरा नंबर 3 चमका...", content: "Circle 3 flashes", speak: "नमस्ते! चलिए चमकते घेरों का खेल सीखते हैं। यहाँ कुछ घेरे हैं। इनमें से कुछ घेरे एक क्रम में चमकेंगे। देखिए, घेरा नंबर तीन चमका।" },
          { text: "चमकना बंद होने पर, आपको उसी क्रम में उन्हें छूना है।", content: "Circle 3 highlighted", speak: "चमकना बंद होने पर, आपको उसी क्रम में उन्हें छूना है।" },
          { text: "या फिर माइक बटन दबाकर बोलिए: 'तीन'। चलिए कोशिश करते हैं।", content: "🎙️ 'तीन'", speak: "या फिर माइक बटन दबाकर बोलिए: तीन। चलिए कोशिश करते हैं।" },
          { text: "बहुत बढ़िया! आपका जवाब बिल्कुल सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।", content: "🎉 Correct / सही!", speak: "बहुत बढ़िया! आपका जवाब बिल्कुल सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।" }
        ],
        'en-US': [
          { text: "Hello! Let's play a game with flashing circles. Some circles on the screen will light up in a pattern. Look, circle number 3 flashes green...", content: "Circle 3 flashes", speak: "Hello! Let's play a game with flashing circles. Some circles on the screen will light up in a pattern. Look, circle number three flashes green..." },
          { text: "Once the flashing stops, it is your turn to repeat the pattern.", content: "Circle 3 highlighted", speak: "Once the flashing stops, it is your turn to repeat the pattern." },
          { text: "Tap the circle, or click the mic and say: 'Three'.", content: "🎙️ 'Three'", speak: "Tap the circle, or click the mic and say: Three." },
          { text: "Excellent! That is correct. You are ready to start. Let's begin!", content: "🎉 Correct!", speak: "Excellent! That is correct. You are ready to start. Let's begin!" }
        ]
      };

      const updateUI = () => {
        const activeSteps = steps[tState.lang];
        const step = activeSteps[tState.currentStep];

        // Progress bar
        const progressPercent = (tState.currentStep / activeSteps.length) * 100;
        const fillEl = document.getElementById('ss-tut-progress-fill');
        const badgeEl = document.getElementById('ss-tut-badge');
        const statusEl = document.getElementById('ss-tut-status');
        if (fillEl) fillEl.style.width = progressPercent + '%';
        if (badgeEl) badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        if (statusEl) statusEl.textContent = step.text;

        // Demo screen area
        const demoEl = document.getElementById('ss-tutorial-screen-area');
        if (!demoEl) return;
        if (tState.currentStep === 0) {
          demoEl.innerHTML = `
            <div style="display:flex; gap:10px;">
              <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">1</span>
              <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">2</span>
              <span style="width:30px; height:30px; border-radius:50%; background:var(--secondary); display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:white; animation: pulse 1s infinite;">3</span>
            </div>
          `;
        } else if (tState.currentStep === 1) {
          demoEl.innerHTML = `
            <div style="display:flex; gap:10px;">
              <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">1</span>
              <span style="width:30px; height:30px; border-radius:50%; background:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:var(--text-muted);">2</span>
              <span style="width:30px; height:30px; border-radius:50%; background:var(--secondary); display:inline-flex; align-items:center; justify-content:center; font-weight:bold; color:white;">3</span>
            </div>
          `;
        } else {
          demoEl.innerHTML = `<span style="font-weight:bold; color:var(--primary); font-size:1.4rem;">${step.content}</span>`;
        }
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-ss-tut-play');
          const avatarEl = document.getElementById('ss-avatar-wrapper');
          const statusEl = document.getElementById('ss-tut-status');
          const fillEl = document.getElementById('ss-tut-progress-fill');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) statusEl.textContent = tState.lang === 'hi-IN' 
            ? "डेमो समाप्त! अब ऊपर दिए 'Start Activity' बटन से खेल शुरू करें।" 
            : "Demo finished! Now tap 'Start Activity' above to start.";
          if (fillEl) fillEl.style.width = '100%';
          if (startBtn) startBtn.disabled = false;
          return;
        }

        updateUI();

        const avatarWrapper = document.getElementById('ss-avatar-wrapper');
        if (avatarWrapper) avatarWrapper.classList.add('speaking');

        const step = activeSteps[tState.currentStep];
        const curTok = sessionToken;
        Voice.speak(step.speak, tState.lang, () => {
          if (avatarWrapper) avatarWrapper.classList.remove('speaking');
          if (tState.isPlaying && isSessionActive && curTok === sessionToken) {
            gameState.tutorialTimeout = scheduleTimeout(() => {
              tState.currentStep++;
              runStep();
            }, 1800);
          }
        }, tState.speed);
      };

      // Bind Play/Pause
      const playBtn = document.getElementById('btn-ss-tut-play');
      playBtn.onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          playBtn.textContent = "▶️ Play";
          clearTrackedTimers();
          clearTimeout(tState.subTimeout);
          Voice.cancel();
          const avatarEl = document.getElementById('ss-avatar-wrapper');
          if (avatarEl) avatarEl.classList.remove('speaking');
        } else {
          tState.isPlaying = true;
          playBtn.textContent = "⏸️ Pause";
          runStep();
        }
      };

      // Bind Restart
      const restartBtn = document.getElementById('btn-ss-tut-restart');
      restartBtn.onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        clearTimeout(tState.subTimeout);
        Voice.cancel();
        tState.currentStep = 0;
        tState.isPlaying = true;
        playBtn.textContent = "⏸️ Pause";
        runStep();
      };

      // Bind Language
      const langBtn = document.getElementById('btn-ss-tut-lang');
      langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
      langBtn.onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        clearTimeout(tState.subTimeout);
        Voice.cancel();

        tState.lang = tState.lang === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";

        tState.isPlaying = true;
        playBtn.textContent = "⏸️ Pause";
        runStep();
      };

      // Bind Speed dropdown
      const speedSelect = document.getElementById('select-ss-tut-speed');
      speedSelect.onchange = (e) => {
        e.stopPropagation();
        tState.speed = parseFloat(speedSelect.value);
        if (tState.isPlaying) {
          clearTrackedTimers();
          clearTimeout(tState.subTimeout);
          Voice.cancel();
          runStep();
        }
      };

      // Bind Timeline seek click
      const progressBar = document.getElementById('ss-tut-progress-bar');
      progressBar.onclick = (e) => {
        e.stopPropagation();
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        const clickPercent = clickX / width;
        const totalSteps = steps[tState.lang].length;
        const targetStep = Math.min(totalSteps - 1, Math.floor(clickPercent * totalSteps));

        clearTrackedTimers();
        clearTimeout(tState.subTimeout);
        Voice.cancel();

        tState.currentStep = targetStep;
        tState.isPlaying = true;
        playBtn.textContent = "⏸️ Pause";
        runStep();
      };

      // Run
      runStep();
    },

    /**
     * Generate Corsi Block indices sequence
     */
    generateSequence(length) {
      const seq = [];
      for (let i = 0; i < length; i++) {
        let blockIndex;
        do {
          blockIndex = Math.floor(Math.random() * 9); // Grid indices 0 to 8
        } while (seq.length > 0 && blockIndex === seq[seq.length - 1]); // Avoid consecutive duplicates
        seq.push(blockIndex);
      }
      return seq;
    },

    /**
     * Start active game trial
     */
    startTrial() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      gameState.sequence = this.generateSequence(gameState.currentLength);
      gameState.enteredSequence = [];
      gameState.inputActive = false;
      gameState.recognitionActive = false;

      // Render Grid Container with numbered circles and Mic toggle
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      activeScreen.innerHTML = `
        <div class="spatialspan-arena">
          <!-- Daily Challenge Banner -->
          <div style="background: linear-gradient(135deg, rgba(14,165,233,0.12), rgba(16,185,129,0.12)); border: 1px solid var(--secondary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--secondary); display: flex; align-items: center; justify-content: center; gap: 8px;">
            <span>📅</span>
            <span>${isHindi ? getTodaySpatialTheme().hi : getTodaySpatialTheme().en} · ${isHindi ? 'दैनिक स्तर ' + gameState.currentLength : 'Daily Level ' + gameState.currentLength}</span>
          </div>

          <div class="hanoi-stats-bar" style="max-width: 500px; margin-bottom:1rem;">
            <span>${isHindi ? 'अनुक्रम लंबाई' : 'Sequence Length'}: ${gameState.currentLength}</span>
            <span>${isHindi ? 'प्रयास' : 'Trial'}: ${gameState.trialInLength} ${isHindi ? '2 में से' : 'of 2'}</span>
          </div>

          <div class="spatialspan-status" id="ss-feedback">${isHindi ? 'पैटर्न देखें...' : 'Watch the pattern...'}</div>

          <!-- Language Selector -->
          <div style="margin-bottom: 1rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">
            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
            <button id="btn-ss-toggle-lang" class="btn btn-outline btn-sm" style="min-height:32px; padding: 0.2rem 0.6rem;">
              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}
            </button>
          </div>

          <!-- Mic Controls -->
          <div class="mr-voice-section card" style="width: 100%; max-width: 320px; padding: 0.8rem; text-align: center; margin-bottom: 1rem; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 8px;">
            <button id="btn-ss-mic" class="mic-pulse-btn" style="width: 50px; height: 50px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.3s ease;" disabled>
              🎙️
            </button>
            <div id="ss-speech-status" style="font-size:0.85rem; font-weight: 600; color: var(--text-secondary);">${isHindi ? 'प्रदर्शन के दौरान आवाज़ इनपुट बंद है' : 'Listening disabled during display'}</div>
          </div>

          <!-- Grid Board (Numbered circles) -->
          <div class="spatialspan-grid" id="spatial-grid-board">
            <div class="spatial-block" data-idx="0">1</div>
            <div class="spatial-block" data-idx="1">2</div>
            <div class="spatial-block" data-idx="2">3</div>
            <div class="spatial-block" data-idx="3">4</div>
            <div class="spatial-block" data-idx="4">5</div>
            <div class="spatial-block" data-idx="5">6</div>
            <div class="spatial-block" data-idx="6">7</div>
            <div class="spatial-block" data-idx="7">8</div>
            <div class="spatial-block" data-idx="8">9</div>
          </div>

          <div class="digitspan-span-counter" style="margin-top: 1rem;">
            Max Spatial Span: ${gameState.maxSpan}
          </div>
        </div>
      `;

      // Set up click handlers (deactivated initially)
      document.querySelectorAll('.spatial-block').forEach(block => {
        block.onclick = () => {
          if (!gameState.inputActive) return;
          Voice.stopListening();
          const idx = parseInt(block.getAttribute('data-idx'), 10);
          this.handleBlockClick(idx, block);
        };
      });

      // Start flashing sequence after a brief pause
      gameState.startTimeout = scheduleTimeout(() => {
        this.playSequence(0);
      }, 1000);
    },

    /**
     * Recurse through sequence to flash circles (800ms flash, 300ms interval)
     */
    playSequence(stepIndex) {
      if (!isSessionActive) return;
      if (stepIndex >= gameState.sequence.length) {
        // Unlock user inputs
        const feedbackEl = document.getElementById('ss-feedback');
        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "आपकी बारी! गोल घेरों को छुएं या नंबर बोलें:" : "Your turn! Tap or say the numbers:";
          feedbackEl.style.color = "var(--secondary)";
        }
        
        gameState.inputActive = true;
        gameState.startTime = new Date();

        // Enable Voice Mic controls
        const micBtn = document.getElementById('btn-ss-mic');
        const micStatus = document.getElementById('ss-speech-status');
        if (micBtn) micBtn.disabled = false;
        if (micStatus) micStatus.textContent = isHindi ? "माइक इनपुट तैयार है" : "Microphone ready";

        this.bindVoiceEvents();

        // Speak guidance audio
        const speechPrompt = voiceLangToggle.startsWith('hi')
          ? "अब आपकी बारी है। गोल घेरों को छुएं या उनके नंबर बोलें।"
          : "Your turn. Tap the circles or speak their numbers.";
        Voice.speak(speechPrompt, voiceLangToggle);
        return;
      }

      const blockIdx = gameState.sequence[stepIndex];
      const blockEl = document.querySelector(`.spatial-block[data-idx="${blockIdx}"]`);
      if (!blockEl) return;
      
      // Light up block
      blockEl.classList.add('flash-active');
      
      gameState.flashTimeout = scheduleTimeout(() => {
        // Dim block
        if (blockEl) blockEl.classList.remove('flash-active');
        
        // Wait interval
        gameState.interBlockTimeout = scheduleTimeout(() => {
          this.playSequence(stepIndex + 1);
        }, 300);
      }, 800);
    },

    bindVoiceEvents() {
      const micBtn = document.getElementById('btn-ss-mic');
      const micStatus = document.getElementById('ss-speech-status');
      
      const langBtn = document.getElementById('btn-ss-toggle-lang');
      langBtn.onclick = () => {
        voiceLangToggle = voiceLangToggle === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English';
        gameState.speechLang = voiceLangToggle;
        Voice.stopListening();
        micBtn.style.background = 'var(--secondary)';
        micBtn.classList.remove('mic-listening-pulse');
        micStatus.textContent = 'Voice input ready';
        micStatus.style.color = 'var(--text-secondary)';
      };

      micBtn.onclick = () => {
        if (gameState.recognitionActive) {
          Voice.stopListening();
          gameState.recognitionActive = false;
          micBtn.style.background = 'var(--secondary)';
          micBtn.classList.remove('mic-listening-pulse');
        } else {
          gameState.recognitionActive = true;
          micBtn.style.background = 'var(--accent-red)';
          micBtn.classList.add('mic-listening-pulse');

          Voice.listen(gameState.speechLang, 
            (result) => {
              this.parseSpeechTaps(result);
            },
            (state, statusMsg) => {
              micStatus.textContent = statusMsg;
              if (state === 'listening') {
                micStatus.style.color = 'var(--accent-red)';
              } else if (state === 'processing') {
                micStatus.style.color = 'var(--accent-orange)';
              } else if (state === 'error') {
                micStatus.style.color = 'var(--accent-red)';
                micBtn.style.background = 'var(--secondary)';
                micBtn.classList.remove('mic-listening-pulse');
                gameState.recognitionActive = false;
              } else if (state === 'done') {
                micStatus.style.color = 'var(--text-secondary)';
                micBtn.style.background = 'var(--secondary)';
                micBtn.classList.remove('mic-listening-pulse');
                gameState.recognitionActive = false;
              }
            }
          );
        }
      };
    },

    /**
     * Map voice transcripts to sequential block tap clicks
     */
    parseSpeechTaps(transcript) {
      const micStatus = document.getElementById('ss-speech-status');
      const cleaned = transcript.toLowerCase().replace(/[,.-]/g, ' ');
      const words = cleaned.split(/\s+/);
      const tempDigits = [];

      words.forEach(word => {
        if (DIGIT_WORDS_MAP[word] !== undefined) {
          tempDigits.push(DIGIT_WORDS_MAP[word]);
        } else {
          // Fallback digits extraction
          for (let i = 0; i < word.length; i++) {
            const char = word[i];
            const num = parseInt(char, 10);
            if (!isNaN(num) && num >= 1 && num <= 9) {
              tempDigits.push(num);
            }
          }
        }
      });

      if (tempDigits.length > 0) {
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `सुनाई दिया: ${tempDigits.join(' ')} (क्लिक हो रहा है)` : `Heard: ${tempDigits.join(' ')} (taps executing)`;
        micStatus.style.color = 'var(--accent-green)';
        
        // Sequentially execute click actions
        this.executeSpeechTaps(tempDigits, 0);
      } else {
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `सुनाई दिया: "${transcript}" (कोई नंबर नहीं मिला)` : `Heard: "${transcript}" (No numbers parsed)`;
        micStatus.style.color = 'var(--accent-orange)';
      }
    },

    /**
     * Triggers clicks sequentially so visual flash displays clearly
     */
    executeSpeechTaps(digitsList, listIndex) {
      if (!isSessionActive || listIndex >= digitsList.length || !gameState.inputActive) return;

      const blockNum = digitsList[listIndex];
      const blockIdx = blockNum - 1; // map 1-9 to index 0-8
      const blockEl = document.querySelector(`.spatial-block[data-idx="${blockIdx}"]`);

      if (blockEl) {
        // Trigger click visually
        this.handleBlockClick(blockIdx, blockEl);
        
        // Continue queue with 400ms interval
        scheduleTimeout(() => {
          this.executeSpeechTaps(digitsList, listIndex + 1);
        }, 400);
      }
    },

    /**
     * Handle user click logic
     */
    handleBlockClick(clickedIdx, blockElement) {
      if (!isSessionActive || !gameState.inputActive) return;
      const stepIdx = gameState.enteredSequence.length;
      const expectedIdx = gameState.sequence[stepIdx];

      gameState.enteredSequence.push(clickedIdx);

      if (clickedIdx === expectedIdx) {
        // Correct click so far
        blockElement.classList.add('tap-correct');
        scheduleTimeout(() => blockElement.classList.remove('tap-correct'), 200);

        // Check if full sequence completed
        if (gameState.enteredSequence.length === gameState.sequence.length) {
          this.evaluateTrial(true);
        }
      } else {
        // Incorrect click: FAIL trial immediately
        blockElement.classList.add('tap-error');
        scheduleTimeout(() => blockElement.classList.remove('tap-error'), 250);
        this.evaluateTrial(false);
      }
    },

    evaluateTrial(correct) {
      if (!isSessionActive) return;
      gameState.inputActive = false;
      const duration = new Date() - gameState.startTime;

      // Log trial details
      const trialLog = {
        level: gameState.currentLength,
        length: gameState.currentLength,
        sequence: [...gameState.sequence],
        entered: [...gameState.enteredSequence],
        correct: correct,
        duration: duration
      };
      gameState.trials.push(trialLog);

      const feedbackEl = document.getElementById('ss-feedback');
      let responseSpeech = "";
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      if (correct) {
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "बिल्कुल सही! बहुत बढ़िया याददाश्त।" : "Correct! Great memory.";
          feedbackEl.style.color = "var(--accent-green)";
        }
        gameState.maxSpan = Math.max(gameState.maxSpan, gameState.currentLength);

        // Auto-save spatial span progress immediately
        if (onSessionCompleteCallback) {
          onSessionCompleteCallback(gameState.trials, {
            spatialSpanMax: gameState.maxSpan,
            spatialSpanMaxForward: gameState.maxSpan,
            spatialSpanMaxBackward: 0
          });
        }
        
        responseSpeech = voiceLangToggle.startsWith('hi') ? "बिल्कुल सही! बहुत बढ़िया।" : "Correct! Well done.";

        // Step difficulty up, capped at max level 6
        if (gameState.currentLength < 6) {
          gameState.currentLength++;
          gameState.trialInLength = 1;
          Voice.speak(responseSpeech, voiceLangToggle);
          scheduleTimeout(() => this.startTrial(), 1500);
        } else {
          // Reached Max Level 6! Finish session
          const maxLevelMsg = voiceLangToggle.startsWith('hi')
            ? "बधाई हो! आपने अधिकतम स्तर छह पार कर लिया है।"
            : "Congratulations! You have completed the maximum level six.";
          if (feedbackEl) feedbackEl.textContent = maxLevelMsg;
          Voice.speak(maxLevelMsg, voiceLangToggle);
          scheduleTimeout(() => this.finishSession(), 2500);
        }

      } else {
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "गलत क्रम।" : "Incorrect sequence.";
          feedbackEl.style.color = "var(--accent-red)";
        }
        
        responseSpeech = voiceLangToggle.startsWith('hi') ? "गलत जवाब।" : "Incorrect response.";

        if (gameState.trialInLength === 1) {
          // If first failure, repeat same difficulty level
          gameState.trialInLength = 2;
          if (feedbackEl) feedbackEl.textContent += isHindi ? " इसी लंबाई का एक और प्रयास करें।" : " Try another one of the same length.";
          responseSpeech += voiceLangToggle.startsWith('hi') 
            ? " कृपया इसी लंबाई का एक और प्रयास करें।" 
            : " Let's try another sequence of the same length.";
          
          Voice.speak(responseSpeech, voiceLangToggle);
          scheduleTimeout(() => this.startTrial(), 1800);
        } else {
          // Double failure: terminate game
          if (feedbackEl) feedbackEl.textContent += isHindi 
            ? ` खेल समाप्त हुआ। आपकी अधिकतम क्षमता: ${gameState.maxSpan}`
            : ` Game finished. Maximum span achieved: ${gameState.maxSpan}`;
          responseSpeech += voiceLangToggle.startsWith('hi')
            ? ` टास्क समाप्त हुआ।`
            : ` Task completed.`;
          
          Voice.speak(responseSpeech, voiceLangToggle);
          scheduleTimeout(() => this.finishSession(), 2000);
        }
      }
    },

    finishSession() {
      this.cleanup();

      const summary = {
        spatialSpanMax: gameState.maxSpan
      };

      document.getElementById('game-active-screen').classList.add('hidden');
      const resultsScreen = document.getElementById('game-results-screen');
      resultsScreen.classList.remove('hidden');

      const statsContainer = document.getElementById('results-stats-container');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      statsContainer.innerHTML = `
        <div class="result-metric">
          <div class="metric-val">${gameState.maxSpan}</div>
          <div class="metric-lbl">${isHindi ? 'अधिकतम स्थानिक क्षमता' : 'Max Spatial Span'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.length}</div>
          <div class="metric-lbl">${isHindi ? 'कुल प्रयास' : 'Total Trials Played'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.filter(t => t.correct).length}</div>
          <div class="metric-lbl">${isHindi ? 'सफल ब्लॉक' : 'Successful Blocks'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    exitAndSave() {
      this.cleanup();
      const summary = {
        spatialSpanMax: gameState.maxSpan || 0,
        spatialSpanMaxForward: gameState.maxSpan || 0,
        spatialSpanMaxBackward: 0
      };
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
      gameState.inputActive = false;
      gameState.recognitionActive = false;
    }
  };

  // Bind to namespace
  window.MindSpring = window.MindSpring || {};
  window.MindSpring.SpatialSpan = SpatialSpan;

})(window);
