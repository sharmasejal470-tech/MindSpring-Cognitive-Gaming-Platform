/**
 * MindSpring Cognitive Platform - Digit Span Engine (digitspan.js)
 * Asks users to recall flashing numerical sequences (Forward or Backward)
 * with support for Touch keypad or Voice Assistant Speech Recognition.
 */

(function (window) {
  'use strict';

  // Import Voice helper
  const Voice = window.MindSpring.Voice;

  const DAILY_DIGIT_THEMES = [
    { en: 'Sunday Focus Numbers', hi: 'रविवार एकाग्रता अंक' },
    { en: 'Monday Sharp Memory Sequence', hi: 'सोमवार स्मरण अंक अनुक्रम' },
    { en: 'Tuesday Dynamic Span', hi: 'मंगलवार सक्रिय अंक अनुक्रम' },
    { en: 'Wednesday Mind Balance Digits', hi: 'बुधवार संतुलन अंक अनुक्रम' },
    { en: 'Thursday Wisdom Flow Digits', hi: 'गुरुवार प्रवाह अंक अनुक्रम' },
    { en: 'Friday Active Recall Digits', hi: 'शुक्रवार सक्रिय स्मरण अंक' },
    { en: 'Saturday Weekend Master Digits', hi: 'शनिवार मास्टर अंक अनुक्रम' }
  ];

  function getTodayDigitTheme() {
    const t = DAILY_DIGIT_THEMES[window.MindSpring.Daily.index(DAILY_DIGIT_THEMES.length, 'digit-theme')] || DAILY_DIGIT_THEMES[0];
    return { en: window.MindSpring.Daily.noDay(t.en), hi: window.MindSpring.Daily.noDay(t.hi) };
  }

  // Dictionary mapping spoken terms in Hindi/English to numerical digits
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
    direction: 'Forward', // 'Forward' or 'Backward'
    currentLength: 3,
    trialInLength: 1,      // 1 or 2 trials per length
    sequence: [],
    enteredSequence: [],
    trials: [],
    startTime: null,
    maxForward: 0,
    maxBackward: 0,
    inputActive: false,
    displayTimeout: null,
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
    clearTimeout(gameState.displayTimeout);
    gameState.tutorialTimeout = null;
    gameState.displayTimeout = null;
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

  const DigitSpan = {
    /**
     * Set up Digit Span game instructions and callbacks
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;
      
      gameState.trials = [];
      gameState.direction = 'Forward';
      gameState.currentLength = 3;
      gameState.trialInLength = 1;
      gameState.maxForward = 0;
      gameState.maxBackward = 0;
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
      
      instrTitle.textContent = "Digit Memory Span";
      instrIcon.textContent = "🔢";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Recall the flashing numbers in the correct order.</p>
          <ul>
            <li>Numbers will flash on screen. Remember their sequence!</li>
            <li>When the <strong>?</strong> appears:
              <ul>
                <li><strong>Forward:</strong> Speak or type them in the <strong>same order</strong>.</li>
                <li><strong>Backward:</strong> Speak or type them in <strong>reverse order</strong>.</li>
              </ul>
            </li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> चमकते नंबरों को याद रखें और उन्हें सही क्रम में दर्ज करें।</p>
          <ul>
            <li>स्क्रीन पर नंबर एक-एक करके चमकेंगे। उनका क्रम याद रखें!</li>
            <li>चमकना बंद होने पर:
              <ul>
                <li><strong>सीधा क्रम (Forward):</strong> नंबरों को उसी क्रम में बोलें या दर्ज करें।</li>
                <li><strong>उल्टा क्रम (Backward):</strong> नंबरों को उल्टे (विपरीत) क्रम में बोलें या दर्ज करें।</li>
              </ul>
            </li>
          </ul>
        </div>

        <!-- Interactive Tutorial Container -->
        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
              <button id="btn-ds-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>
              <button id="btn-ds-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>
            </div>
          </div>
        </div>
      `;

      // Bind tutorial trigger
      document.getElementById('btn-ds-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('hi-IN'); };
      document.getElementById('btn-ds-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('en-US'); };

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
     * Run simulated demo sequence for patient training (Caregiver Explainer Video Player)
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
            <span class="tutorial-badge" id="ds-tut-badge">Step 1/5</span>
          </div>
          <div class="tutorial-main-area">
            <!-- Left Side: Assistant Caregiver -->
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="ds-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍⚕️</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="ds-tut-status">
                  Loading explainer...
                </div>
              </div>
            </div>
            <!-- Right Side: Simulated Game Screen -->
            <div class="demo-screen-column">
              <div id="ds-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction:column; align-items: center; justify-content: center; font-size: 3rem; font-weight:bold; width:100%; max-width:280px; border: 2px solid var(--border-color); position: relative; overflow: hidden; box-shadow: var(--shadow-sm);">
                <div id="ds-tut-demo-item">-</div>
              </div>
            </div>
          </div>
          <!-- Player Controls -->
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="ds-tut-progress-bar" title="Click timeline to seek step">
              <div class="player-progress-fill" id="ds-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-ds-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-ds-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button id="btn-ds-tut-lang" class="btn btn-outline btn-sm" style="min-height:38px; font-weight:600;">🌐 हिंदी</button>
                <select id="select-ds-tut-speed" class="player-dropdown-select">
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
          { text: "नमस्ते! चलिए नंबरों को याद रखने का अभ्यास करते हैं। स्क्रीन पर कुछ नंबर एक-एक करके चमकेंगे। उन्हें ध्यान से देखें, जैसे पहले आया 5...", content: "5", speak: "नमस्ते! चलिए नंबरों को याद रखने का अभ्यास करते हैं। स्क्रीन पर कुछ नंबर एक-एक करके चमकेंगे। उन्हें ध्यान से देखें, जैसे पहले आया पाँच।" },
          { text: "और अब आया 2... इन दोनों को याद रखें...", content: "2", speak: "और अब आया दो। इन दोनों को याद रखें।" },
          { text: "अब नंबर गायब हो गए हैं और सवालिया निशान आया है। अब आपकी बारी है!", content: "?", speak: "अब नंबर गायब हो गए हैं और सवालिया निशान आया है। अब आपकी बारी है!" },
          { text: "माइक बटन दबाएं और बोलें: 'पाँच, दो'। आप स्क्रीन के बटनों को भी छू सकते हैं।", content: "🎙️ 'पाँच दो'", speak: "माइक बटन दबाएं और बोलें: पाँच, दो। या आप स्क्रीन के बटनों को भी छू सकते हैं।" },
          { text: "बहुत बढ़िया! आपका जवाब सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।", content: "🎉 Correct / सही!", speak: "बहुत बढ़िया! आपका जवाब सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।" }
        ],
        'en-US': [
          { text: "Hello! Let's practice remembering numbers. Some numbers will flash on the screen one by one. Look, first comes 5...", content: "5", speak: "Hello! Let's practice remembering numbers. Some numbers will flash on the screen one by one. Look, first comes five." },
          { text: "And next is 2... Keep them in mind...", content: "2", speak: "And next is two. Keep them in mind." },
          { text: "Now the numbers disappear, and a question mark appears. It is your turn!", content: "?", speak: "Now the numbers disappear, and a question mark appears. It is your turn!" },
          { text: "Tap the microphone and speak them in order: 'Five, Two'. You can also tap the numbers on screen.", content: "🎙️ 'Five Two'", speak: "Tap the microphone and speak them in order: Five, Two. You can also tap the numbers on screen." },
          { text: "Wonderful! Correct answer. You are ready to start. Click the button below to begin!", content: "🎉 Correct!", speak: "Wonderful! Correct answer. You are ready to start. Click the button below to begin!" }
        ]
      };

      const updateUI = () => {
        const activeSteps = steps[tState.lang];
        const step = activeSteps[tState.currentStep];

        // Progress bar
        const progressPercent = (tState.currentStep / activeSteps.length) * 100;
        const fillEl = document.getElementById('ds-tut-progress-fill');
        const badgeEl = document.getElementById('ds-tut-badge');
        const statusEl = document.getElementById('ds-tut-status');
        const demoItem = document.getElementById('ds-tut-demo-item');
        if (fillEl) fillEl.style.width = progressPercent + '%';
        if (badgeEl) badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        if (statusEl) statusEl.textContent = step.text;
        if (demoItem) demoItem.innerHTML = `<span style="animation: animate-fade-in 0.2s ease;">${step.content}</span>`;
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-ds-tut-play');
          const avatarEl = document.getElementById('ds-avatar-wrapper');
          const statusEl = document.getElementById('ds-tut-status');
          const fillEl = document.getElementById('ds-tut-progress-fill');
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

        const avatarWrapper = document.getElementById('ds-avatar-wrapper');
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
      const playBtn = document.getElementById('btn-ds-tut-play');
      playBtn.onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          playBtn.textContent = "▶️ Play";
          clearTrackedTimers();
          clearTimeout(tState.subTimeout);
          Voice.cancel();
          const avatarEl = document.getElementById('ds-avatar-wrapper');
          if (avatarEl) avatarEl.classList.remove('speaking');
        } else {
          tState.isPlaying = true;
          playBtn.textContent = "⏸️ Pause";
          runStep();
        }
      };

      // Bind Restart
      const restartBtn = document.getElementById('btn-ds-tut-restart');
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
      const langBtn = document.getElementById('btn-ds-tut-lang');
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
      const speedSelect = document.getElementById('select-ds-tut-speed');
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
      const progressBar = document.getElementById('ds-tut-progress-bar');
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
     * Generate random digit sequence
     */
    generateSequence(length) {
      const seq = [];
      for (let i = 0; i < length; i++) {
        let digit;
        do {
          digit = Math.floor(Math.random() * 9) + 1; // 1-9
        } while (seq.length > 0 && digit === seq[seq.length - 1]);
        seq.push(digit);
      }
      return seq;
    },

    /**
     * Start showing sequence
     */
    startTrial() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      gameState.sequence = this.generateSequence(gameState.currentLength);
      gameState.enteredSequence = [];
      gameState.inputActive = false;
      gameState.recognitionActive = false;
      
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      // Render layout with added Voice controls
      const activeScreen = document.getElementById('game-active-screen');
      activeScreen.innerHTML = `
        <div class="digitspan-arena">
          <!-- Daily Challenge Banner -->
          <div style="background: linear-gradient(135deg, rgba(14,165,233,0.12), rgba(16,185,129,0.12)); border: 1px solid var(--primary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 8px;">
            <span>📅</span>
            <span>${isHindi ? getTodayDigitTheme().hi : getTodayDigitTheme().en} · ${isHindi ? 'दैनिक स्तर ' + gameState.currentLength : 'Daily Level ' + gameState.currentLength}</span>
          </div>

          <div class="hanoi-stats-bar" style="max-width: 500px; margin-bottom:1rem;">
            <span>${isHindi ? 'दौर' : 'Block'}: ${isHindi ? (gameState.direction === 'Forward' ? 'सीधा क्रम' : 'उल्टा क्रम') : gameState.direction}</span>
            <span>${isHindi ? 'लंबाई' : 'Length'}: ${gameState.currentLength}</span>
            <span>${isHindi ? 'प्रयास' : 'Trial'}: ${gameState.trialInLength} ${isHindi ? '2 में से' : 'of 2'}</span>
          </div>

          <div class="digitspan-feedback-text" id="ds-feedback">${isHindi ? 'तैयार हो जाइए...' : 'Get ready...'}</div>

          <div class="digitspan-display-panel" id="ds-display">-</div>

          <!-- Language Selector -->
          <div style="margin-bottom: 1.5rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">
            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
            <button id="btn-ds-toggle-lang" class="btn btn-outline btn-sm" style="min-height:32px; padding: 0.2rem 0.6rem;">
              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}
            </button>
          </div>

          <!-- Voice Mic section -->
          <div class="mr-voice-section card" style="width: 100%; max-width: 320px; padding: 1rem; text-align: center; margin-bottom: 1.5rem; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 10px;">
            <button id="btn-ds-mic" class="mic-pulse-btn" style="width: 60px; height: 60px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.8rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.3s ease;">
              🎙️
            </button>
            <div id="ds-speech-status" style="font-size:0.9rem; font-weight: 600; color: var(--text-secondary);">${isHindi ? 'आवाज़ इनपुट तैयार' : 'Voice input ready'}</div>
          </div>

          <!-- Numerical Keypad (Alternative Touch input) -->
          <div class="digitspan-keypad">
            <button class="keypad-btn" data-val="1">1</button>
            <button class="keypad-btn" data-val="2">2</button>
            <button class="keypad-btn" data-val="3">3</button>
            <button class="keypad-btn" data-val="4">4</button>
            <button class="keypad-btn" data-val="5">5</button>
            <button class="keypad-btn" data-val="6">6</button>
            <button class="keypad-btn" data-val="7">7</button>
            <button class="keypad-btn" data-val="8">8</button>
            <button class="keypad-btn" data-val="9">9</button>
          </div>

          <div class="keypad-action-row" style="margin-top:1rem; width:100%; max-width:320px;">
            <button class="keypad-btn action-btn btn-outline" id="btn-ds-clear" style="flex:1;">${isHindi ? 'साफ करें' : 'Clear'}</button>
            <button class="keypad-btn action-btn btn-primary" id="btn-ds-submit" style="flex:1;">${isHindi ? 'जमा करें ➔' : 'Submit ➔'}</button>
          </div>

          <div class="digitspan-span-counter" style="margin-top:1.5rem;">
            ${isHindi 
              ? `अधिकतम ${gameState.direction === 'Forward' ? 'सीधा क्रम' : 'उल्टा क्रम'} क्षमता: ${gameState.direction === 'Forward' ? gameState.maxForward : gameState.maxBackward}`
              : `Max ${gameState.direction} Span: ${gameState.direction === 'Forward' ? gameState.maxForward : gameState.maxBackward}`}
          </div>
        </div>
      `;

      // Disable keypad UI interactions before showing sequence
      this.toggleKeypadState(false);
      
      // Temporarily disable voice mic during display
      const micBtn = document.getElementById('btn-ds-mic');
      if (micBtn) micBtn.disabled = true;

      this.playSequence(0);
    },

    toggleKeypadState(enable) {
      document.querySelectorAll('.keypad-btn').forEach(btn => {
        btn.disabled = !enable;
        if (!enable) {
          btn.style.opacity = '0.5';
          btn.style.cursor = 'default';
        } else {
          btn.style.opacity = '1';
          btn.style.cursor = 'pointer';
        }
      });
    },

    /**
     * Recursively flash numbers on screen (1000ms show, 300ms hide)
     */
    playSequence(index) {
      const displayEl = document.getElementById('ds-display');
      const feedbackEl = document.getElementById('ds-feedback');
      if (!isSessionActive || !displayEl || !feedbackEl) return;
      
      if (index >= gameState.sequence.length) {
        // Flash done, activate input
        displayEl.textContent = "?";
        displayEl.style.color = "var(--secondary)";
        
        let guideSpeech = "";
        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
        if (gameState.direction === 'Forward') {
          feedbackEl.textContent = isHindi ? "नंबरों को उसी (सीधे) क्रम में दर्ज करें:" : "Enter numbers in the SAME order:";
          guideSpeech = voiceLangToggle.startsWith('hi') 
            ? "कृपया नंबर उसी क्रम में बोलें या टाइप करें।" 
            : "Please speak or type the numbers in the same order.";
        } else {
          feedbackEl.textContent = isHindi ? "नंबरों को उल्टे (विपरीत) क्रम में दर्ज करें:" : "Enter numbers in REVERSE order:";
          guideSpeech = voiceLangToggle.startsWith('hi') 
            ? "कृपया नंबरों को उल्टे क्रम में बोलें या टाइप करें।" 
            : "Please speak or type the numbers in reverse order.";
        }
        feedbackEl.style.color = "var(--text-secondary)";
        
        gameState.inputActive = true;
        this.toggleKeypadState(true);
        
        // Enable Voice Microphone
        const micBtn = document.getElementById('btn-ds-mic');
        if (micBtn) micBtn.disabled = false;
 
        this.bindKeypadEvents();
        gameState.startTime = new Date();
 
        // Speak guidance audio
        Voice.speak(guideSpeech, voiceLangToggle);
        return;
      }
 
      // Show digit
      const isHindiText = localStorage.getItem('mindspring-lang') === 'hi-IN';
      feedbackEl.textContent = isHindiText ? "इस क्रम को याद रखें..." : "Remember this sequence...";
      displayEl.textContent = gameState.sequence[index];
      displayEl.style.color = "var(--text-primary)";
      
      gameState.displayTimeout = scheduleTimeout(() => {
        // Blank interval
        const dispNow = document.getElementById('ds-display');
        if (dispNow) dispNow.textContent = "";
        
        gameState.displayTimeout = scheduleTimeout(() => {
          this.playSequence(index + 1);
        }, 300);
      }, 1000);
    },

    bindKeypadEvents() {
      const displayEl = document.getElementById('ds-display');
      
      document.querySelectorAll('.digitspan-keypad .keypad-btn').forEach(btn => {
        btn.onclick = () => {
          if (!gameState.inputActive) return;
          const val = parseInt(btn.getAttribute('data-val'), 10);
          gameState.enteredSequence.push(val);
          displayEl.textContent = gameState.enteredSequence.join(' ');
        };
      });

      document.getElementById('btn-ds-clear').onclick = () => {
        if (!gameState.inputActive) return;
        gameState.enteredSequence = [];
        displayEl.textContent = "_";
      };

      document.getElementById('btn-ds-submit').onclick = () => {
        if (!gameState.inputActive) return;
        Voice.stopListening();
        this.evaluateResponse();
      };

      // Voice Activation triggers
      const micBtn = document.getElementById('btn-ds-mic');
      const micStatus = document.getElementById('ds-speech-status');
      
      const langBtn = document.getElementById('btn-ds-toggle-lang');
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
              this.parseSpeechDigits(result);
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
     * Map vocals transcripts to parsed integers
     */
    parseSpeechDigits(transcript) {
      const displayEl = document.getElementById('ds-display');
      const micStatus = document.getElementById('ds-speech-status');
      
      const cleaned = transcript.toLowerCase().replace(/[,.-]/g, ' ');
      const words = cleaned.split(/\s+/);
      const tempDigits = [];

      words.forEach(word => {
        // Match word mapping
        if (DIGIT_WORDS_MAP[word] !== undefined) {
          tempDigits.push(DIGIT_WORDS_MAP[word]);
        } else {
          // Fallback check: look for isolated digits in strings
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
        gameState.enteredSequence = [...gameState.enteredSequence, ...tempDigits];
        displayEl.textContent = gameState.enteredSequence.join(' ');
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `सुनाई दिया: ${tempDigits.join(' ')}` : `Heard: ${tempDigits.join(' ')}`;
        micStatus.style.color = 'var(--accent-green)';
      } else {
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `सुनाई दिया: "${transcript}" (कोई नंबर नहीं मिला)` : `Heard: "${transcript}" (No numbers found)`;
        micStatus.style.color = 'var(--accent-orange)';
      }
    },

    evaluateResponse() {
      if (!isSessionActive) return;
      gameState.inputActive = false;
      this.toggleKeypadState(false);
      
      const duration = new Date() - gameState.startTime;
      let expectedSequence = [...gameState.sequence];
      
      if (gameState.direction === 'Backward') {
        expectedSequence.reverse();
      }

      // Check match
      const correct = (gameState.enteredSequence.length === expectedSequence.length) &&
                      gameState.enteredSequence.every((val, i) => val === expectedSequence[i]);

      // Save trial log
      const trialLog = {
        level: gameState.currentLength,
        direction: gameState.direction,
        length: gameState.currentLength,
        sequence: [...gameState.sequence],
        entered: [...gameState.enteredSequence],
        correct: correct,
        duration: duration
      };
      gameState.trials.push(trialLog);

      const feedbackEl = document.getElementById('ds-feedback');
      const displayEl = document.getElementById('ds-display');

      let responseText = "";

      if (correct) {
        if (feedbackEl) {
          feedbackEl.textContent = "Correct! Well done.";
          feedbackEl.style.color = "var(--accent-green)";
        }
        if (displayEl) displayEl.style.color = "var(--accent-green)";
        
        responseText = voiceLangToggle.startsWith('hi') ? "बिल्कुल सही! बहुत बढ़िया।" : "Correct! Well done.";

        // Track record
        if (gameState.direction === 'Forward') {
          gameState.maxForward = Math.max(gameState.maxForward, gameState.currentLength);
        } else {
          gameState.maxBackward = Math.max(gameState.maxBackward, gameState.currentLength);
        }

        // Auto-save digit span progress immediately
        if (onSessionCompleteCallback) {
          onSessionCompleteCallback(gameState.trials, {
            digitSpanMaxForward: gameState.maxForward,
            digitSpanMaxBackward: gameState.maxBackward
          });
        }

        // Adaptive step up: success resets trialInLength and increases length up to max level 7
        if (gameState.currentLength < 7) {
          gameState.currentLength++;
          gameState.trialInLength = 1;
          Voice.speak(responseText, voiceLangToggle);
          scheduleTimeout(() => this.startTrial(), 1500);
        } else {
          // Reached Max Level 7! Finish session
          const maxLevelMsg = voiceLangToggle.startsWith('hi')
            ? "बधाई हो! आपने अधिकतम स्तर सात पार कर लिया है।"
            : "Congratulations! You have completed the maximum level seven.";
          if (feedbackEl) feedbackEl.textContent = maxLevelMsg;
          Voice.speak(maxLevelMsg, voiceLangToggle);
          scheduleTimeout(() => this.finishSession(), 2500);
        }

      } else {
        if (feedbackEl) {
          feedbackEl.textContent = "Incorrect sequence.";
          feedbackEl.style.color = "var(--accent-red)";
        }
        if (displayEl) displayEl.style.color = "var(--accent-red)";
        
        responseText = voiceLangToggle.startsWith('hi') ? "गलत जवाब।" : "Incorrect response.";

        if (gameState.trialInLength === 1) {
          // If first trial failure, give 2nd trial at the same length
          gameState.trialInLength = 2;
          if (feedbackEl) feedbackEl.textContent += " Try another one of the same length.";
          
          responseText += voiceLangToggle.startsWith('hi') 
            ? " कृपया इसी लंबाई का एक और प्रयास करें।" 
            : " Try another sequence of the same length.";
          
          Voice.speak(responseText, voiceLangToggle);
          scheduleTimeout(() => this.startTrial(), 2000);
        } else {
          // Clinical endpoint: 2 consecutive trial failures at same length
          if (feedbackEl) feedbackEl.textContent += ` Block ended at length ${gameState.currentLength}.`;
          
          responseText += voiceLangToggle.startsWith('hi') 
            ? ` ब्लॉक समाप्त हुआ।` 
            : ` Task sequence finished.`;
          
          Voice.speak(responseText, voiceLangToggle);

          scheduleTimeout(() => {
            if (gameState.direction === 'Forward') {
              // Transition to Backward Block
              this.promptTransitionToBackward();
            } else {
              // Finish the task
              this.finishSession();
            }
          }, 2000);
        }
      }
    },

    promptTransitionToBackward() {
      if (!isSessionActive) return;
      gameState.direction = 'Backward';
      gameState.currentLength = 3;
      gameState.trialInLength = 1;

      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      activeScreen.innerHTML = `
        <div class="game-sub-screen">
          <div class="results-celebration">🔄</div>
          <h2>${isHindi ? 'सीधा क्रम ब्लॉक समाप्त!' : 'Forward Block Done!'}</h2>
          <p style="font-size: 1.2rem; margin: 1rem 0 2rem 0; max-width: 600px;">
            ${isHindi 
              ? 'अगला <strong>उल्टा क्रम ब्लॉक (Backward Block)</strong> है। इस ब्लॉक के लिए, आपको दिखाई देने वाले नंबरों को <strong>उल्टे क्रम (REVERSE order)</strong> में दर्ज करना होगा।<br><br>उदाहरण: यदि <strong>4 - 7 - 2</strong> दिखाया जाए, तो आपको <strong>2 - 7 - 4</strong> दर्ज करना चाहिए।'
              : 'Next is the <strong>Backward Block</strong>. For this block, you must enter the numbers in the <strong>REVERSE order</strong> of how they are shown.<br><br>Example: If shown <strong>4 - 7 - 2</strong>, you should enter <strong>2 - 7 - 4</strong>.'}
          </p>
          <button id="btn-ds-start-backward" class="btn btn-primary btn-lg">${isHindi ? 'उल्टा क्रम ब्लॉक शुरू करें ➔' : 'Start Backward Block ➔'}</button>
        </div>
      `;

      const promptSpeech = voiceLangToggle.startsWith('hi')
        ? "फॉरवर्ड ब्लॉक समाप्त हुआ। अब बैकवर्ड ब्लॉक शुरू होगा। इसमें आपको उल्टे क्रम में नंबर बताने होंगे। जैसे चार, सात, दो के लिए दो, सात, चार कहें।"
        : "Forward block complete. Next is the backward block, where you must enter digits in reverse order.";

      Voice.speak(promptSpeech, voiceLangToggle);

      document.getElementById('btn-ds-start-backward').onclick = () => {
        this.startTrial();
      };
    },

    finishSession() {
      this.cleanup();
      const summary = {
        digitSpanMaxForward: gameState.maxForward,
        digitSpanMaxBackward: gameState.maxBackward
      };

      document.getElementById('game-active-screen').classList.add('hidden');
      const resultsScreen = document.getElementById('game-results-screen');
      resultsScreen.classList.remove('hidden');

      const statsContainer = document.getElementById('results-stats-container');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      statsContainer.innerHTML = `
        <div class="result-metric">
          <div class="metric-val">${gameState.maxForward}</div>
          <div class="metric-lbl">${isHindi ? 'अधिकतम सीधा क्रम क्षमता' : 'Max Forward Span'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.maxBackward}</div>
          <div class="metric-lbl">${isHindi ? 'अधिकतम उल्टा क्रम क्षमता' : 'Max Backward Span'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.length}</div>
          <div class="metric-lbl">${isHindi ? 'कुल प्रयास' : 'Total Trials Played'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    exitAndSave() {
      this.cleanup();
      const summary = {
        digitSpanMaxForward: gameState.maxForward || 0,
        digitSpanMaxBackward: gameState.maxBackward || 0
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
  window.MindSpring.DigitSpan = DigitSpan;

})(window);
