/**
 * MindSpring Cognitive Platform - Card Matching Engine (cardmatch.js)
 * Visual pair-matching game with adaptive grid difficulty (2x2 to 4x4)
 * and voice guidance for elderly patients.
 */

(function (window) {
  'use strict';

  const Voice = window.MindSpring.Voice;

  // 7 Distinct Daily Themed Card Decks (changes dynamically every day)
  const DAILY_DECKS = [
    // 0: Sunday - Flora & Garden Blooms (सुंदर फूल और बगीचा)
    {
      titleEn: 'Sunday Garden Blooms',
      titleHi: 'रविवार उपवन और फूल',
      emojis: ['🌹', '🌻', '🌺', '🌷', '🌼', '🌿', '🌴', '🍀', '🍁', '🌸']
    },
    // 1: Monday - Fresh Fruits & Orchard (ताजे फल और बाग)
    {
      titleEn: 'Monday Fresh Fruits',
      titleHi: 'सोमवार ताजे फल',
      emojis: ['🍎', '🍌', '🍇', '🥭', '🍓', '🍉', '🍍', '🍒', '🍊', '🥝']
    },
    // 2: Tuesday - Animals & Wildlife (पशु-पक्षी और वन्यजीव)
    {
      titleEn: 'Tuesday Wildlife & Birds',
      titleHi: 'मंगलवार पशु-पक्षी',
      emojis: ['🦁', '🐘', '🐱', '🐶', '🦚', '🐬', '🦜', '🦋', '🐎', '🐼']
    },
    // 3: Wednesday - Indian Culture & Music (भारतीय संगीत व संस्कृति)
    {
      titleEn: 'Wednesday Culture & Music',
      titleHi: 'बुधवार संगीत व संस्कृति',
      emojis: ['🪔', '🪁', '🥁', '🪕', '🎨', '🌸', '👑', '📿', '🪘', '🎆']
    },
    // 4: Thursday - Household & Comfort (घर-गृहस्थी की वस्तुएं)
    {
      titleEn: 'Thursday Home & Living',
      titleHi: 'गुरुवार गृहस्थी वस्तुएं',
      emojis: ['☕', '🔑', '⏰', '🪑', '📚', '☂️', '🥄', '💡', '📱', '🧺']
    },
    // 5: Friday - Sweets & Delicious Kitchen (मिठाइयां और स्वादिष्ट भोजन)
    {
      titleEn: 'Friday Sweets & Cuisine',
      titleHi: 'शुक्रवार मिठाई और पकवान',
      emojis: ['🍨', '🍯', '🫓', '🍲', '🍬', '🍪', '🧃', '🥛', '🧁', '🥥']
    },
    // 6: Saturday - Travel & Exploration (यात्रा और वाहन)
    {
      titleEn: 'Saturday Travel & Rides',
      titleHi: 'शनिवार यात्रा और वाहन',
      emojis: ['🚗', '🚂', '✈️', '🚲', '⛵', '🚌', '🚁', '🛵', '🛳️', '🚀']
    }
  ];

  let gameState = {
    level: 1,             // 1: 2x2 (2 pairs), 2: 3x2 (3 pairs), 3: 4x3 (6 pairs), 4: 4x4 (8 pairs)
    attempts: 0,
    matches: 0,
    cards: [],            // list of cards { id, emoji, flipped, matched }
    selectedIndices: [],  // indices of currently flipped cards in active pair
    trials: [],           // trial records logged for this session
    maxLevel: 1,
    currentDeck: null,    // Daily deck active today
    startTime: null,
    levelStartTime: null,
    isProcessing: false,
    tutorialPlaying: false,
    tutorialTimeout: null,
    recognitionActive: false
  };

  let onSessionCompleteCallback = null;
  let voiceLangToggle = 'hi-IN';
  let isVideoPlaying = false;
  let videoAnimFrame = null;
  let sessionToken = 0;
  let isSessionActive = false;
  const activeTimers = new Set();
  const activeIntervals = new Set();

  function clearTrackedTimers() {
    activeTimers.forEach(id => clearTimeout(id));
    activeTimers.clear();
    activeIntervals.forEach(id => clearInterval(id));
    activeIntervals.clear();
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

  function scheduleInterval(fn, delay) {
    const token = sessionToken;
    const id = setInterval(() => {
      if (!isSessionActive || token !== sessionToken) {
        clearInterval(id);
        activeIntervals.delete(id);
        return;
      }
      fn(id);
    }, delay);
    activeIntervals.add(id);
    return id;
  }

  const CardMatch = {
    /**
     * Initialize Card Match game with instructions and hooks
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      this.stopVideoTutorial();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;

      gameState.level = 1;
      gameState.attempts = 0;
      gameState.matches = 0;
      gameState.cards = [];
      gameState.selectedIndices = [];
      gameState.trials = [];
      gameState.maxLevel = 1;
      gameState.isProcessing = false;
      gameState.recognitionActive = false;
      gameState.tutorialPlaying = false;

      voiceLangToggle = 'hi-IN';

      // Render Instructions
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');

      instrTitle.textContent = "Card Match (जोड़ी मिलाओ)";
      instrIcon.textContent = "🃏";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Find and match all pairs of cards.</p>
          <ul>
            <li>Tap a card to flip it over and reveal its symbol.</li>
            <li>Tap a second card to see if it matches the first card.</li>
            <li>If they match, they stay open. If not, they turn back over.</li>
            <li>Match all cards in the grid as quickly as you can!</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> ताश के पत्तों की सभी जोड़ियों का मिलान करें।</p>
          <ul>
            <li>किसी कार्ड को छूकर पलटें और उसके अंदर का चित्र देखें।</li>
            <li>फिर दूसरे कार्ड को छूकर देखें कि वह पहले वाले से मिलता है या नहीं।</li>
            <li>यदि दोनों मिल जाते हैं, तो वे खुले रहेंगे। नहीं तो, वे वापस पलट जाएंगे।</li>
            <li>जितनी जल्दी हो सके ग्रिड के सभी कार्डों का मिलान करें!</li>
          </ul>
        </div>

        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 6px;">
              <span>🎥 Video Gameplay Tutorial &amp; Interactive Demonstration</span>
            </h4>
            <div class="video-demo-screen" style="position: relative; width: 100%; max-width: 520px; height: 240px; margin: 0 auto; background: #0f172a; border-radius: 10px; overflow: hidden; border: 3px solid var(--border-color); display: flex; flex-direction: column; align-items: center; justify-content: center;">
              <canvas id="cm-video-canvas" width="520" height="240" style="width: 100%; height: 100%; object-fit: contain;"></canvas>
              <div id="cm-video-overlay" style="position: absolute; bottom: 10px; background: rgba(0,0,0,0.75); color: #fff; padding: 4px 14px; border-radius: 20px; font-size: 0.88rem; font-weight: 600;">
                Click Play Video Demo below to watch step-by-step Card Match gameplay!
              </div>
            </div>

            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
              <button id="btn-cm-play-video" class="btn btn-primary" type="button">▶️ Play Video Tutorial (वीडियो देखें)</button>
              <button id="btn-cm-stop-video" class="btn btn-outline" type="button">⏹️ Pause Video</button>
            </div>
          </div>
        </div>
      `;

      const btnPlayVideo = document.getElementById('btn-cm-play-video');
      const btnStopVideo = document.getElementById('btn-cm-stop-video');
      if (btnPlayVideo) btnPlayVideo.onclick = (e) => { e.stopPropagation(); this.startVideoTutorial(); };
      if (btnStopVideo) btnStopVideo.onclick = (e) => { e.stopPropagation(); this.stopVideoTutorial(); };

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.onclick = () => {
        Voice.stopListening();
        Voice.cancel();
        this.stopVideoTutorial();
        clearTrackedTimers();
        document.getElementById('game-instructions-screen').classList.add('hidden');
        document.getElementById('game-active-screen').classList.remove('hidden');
        gameState.startTime = new Date();
        this.startLevel();
      };
    },

    /**
     * Animated step-by-step video demo for Card Match
     */
    startVideoTutorial() {
      const canvas = document.getElementById('cm-video-canvas');
      const overlay = document.getElementById('cm-video-overlay');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const isHi = (localStorage.getItem('mindspring-lang') || 'hi-IN') === 'hi-IN';
      isVideoPlaying = true;
      let frame = 0;
      Voice.cancel();
      Voice.speak(
        isHi
          ? 'दो उल्टे कार्ड चुनें और समान जोड़ी का मिलान करें। सही जोड़ी खुलकर हरी हो जाएगी।'
          : 'Tap two face-down cards to flip them and find matching pairs.',
        isHi ? 'hi-IN' : 'en-US'
      );

      const loop = () => {
        if (!isVideoPlaying || !isSessionActive) return;
        frame++;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 520, 240);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isHi ? '🃏 कार्ड मिलान — समान जोड़ियाँ ढूंढें' : '🃏 Card Match — Find Matching Pairs', 260, 24);

        const cyc = frame % 280;
        const cardW = 78, cardH = 78, gap = 18;
        const startX = 260 - cardW - gap / 2, startY = 44;
        const symbols = ['🍎', '🌸', '🌸', '🍎'];

        for (let i = 0; i < 4; i++) {
          const r = Math.floor(i / 2), c = i % 2;
          const x = startX + c * (cardW + gap);
          const y = startY + r * (cardH + gap);
          const flip1 = cyc >= 40 && i === 0;
          const flip2 = cyc >= 110 && i === 3;
          const matched = cyc >= 180 && (i === 0 || i === 3);

          ctx.fillStyle = matched ? '#065f46' : ((flip1 || flip2) ? '#ffffff' : '#0284c7');
          ctx.fillRect(x, y, cardW, cardH);
          ctx.strokeStyle = matched ? '#10b981' : ((flip1 || flip2) ? '#fef08a' : '#38bdf8');
          ctx.lineWidth = (flip1 || flip2 || matched) ? 3 : 2;
          ctx.strokeRect(x, y, cardW, cardH);

          ctx.fillStyle = (flip1 || flip2) ? '#0f172a' : '#ffffff';
          ctx.font = (flip1 || flip2) ? '32px sans-serif' : 'bold 22px sans-serif';
          ctx.fillText((flip1 || flip2) ? symbols[i] : String(i + 1), x + cardW / 2, y + cardH / 2 + 10);
        }

        if (overlay) {
          if (cyc < 40) overlay.textContent = isHi ? '1. उल्टे कार्ड देखें' : '1. Memorize card positions';
          else if (cyc < 110) overlay.textContent = isHi ? '2. पहला कार्ड पलटें (🍎)' : '2. Flip first card (🍎)';
          else if (cyc < 180) overlay.textContent = isHi ? '3. दूसरा कार्ड पलटें (🍎)' : '3. Flip second card (🍎)';
          else overlay.textContent = isHi ? '4. शानदार! जोड़ी मिल गई!' : '4. Matched! Pair stays open.';
        }

        videoAnimFrame = requestAnimationFrame(loop);
      };
      if (videoAnimFrame) cancelAnimationFrame(videoAnimFrame);
      loop();
    },

    stopVideoTutorial() {
      isVideoPlaying = false;
      if (videoAnimFrame) {
        cancelAnimationFrame(videoAnimFrame);
        videoAnimFrame = null;
      }
    },

    /**
     * Simulated explanatory tutorial
     */
    playTutorial(lang) {
      clearTrackedTimers();
      Voice.cancel();

      let tState = {
        lang: lang,
        isPlaying: true,
        currentStep: 0,
        speed: 0.85
      };
      const stepRunToken = sessionToken;

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.disabled = false;

      const container = document.querySelector('.tutorial-player-container');
      if (!container) return;

      container.innerHTML = `
        <div class="tutorial-video-player">
          <div class="tutorial-player-header">
            <h4>🎥 Interactive Visual Guide (कार्ड मिलान)</h4>
            <span class="tutorial-badge" id="cm-tut-badge">Step 1/4</span>
          </div>
          <div class="tutorial-main-area">
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="cm-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍⚕️</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="cm-tut-status">Loading tutorial...</div>
              </div>
            </div>
            <div class="demo-screen-column">
              <div id="cm-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; padding: 10px; width: 100%; max-width: 280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm); justify-items: center; align-items: center;">
                <div class="cm-tut-card" id="c-tut-1" style="width: 50px; height: 50px; background: var(--primary-light); border-radius: 4px; display:flex; align-items:center; justify-content:center; font-size:1.5rem; font-weight:bold; color:white;">?</div>
                <div class="cm-tut-card" id="c-tut-2" style="width: 50px; height: 50px; background: var(--primary-light); border-radius: 4px; display:flex; align-items:center; justify-content:center; font-size:1.5rem; font-weight:bold; color:white;">?</div>
              </div>
            </div>
          </div>
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="cm-tut-progress-bar">
              <div class="player-progress-fill" id="cm-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-cm-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-cm-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <button id="btn-cm-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>
            </div>
          </div>
        </div>
      `;

      const steps = {
        'hi-IN': [
          { text: "नमस्ते! चलिए कार्ड मिलाने का खेल सीखते हैं। स्क्रीन पर कुछ उल्टे कार्ड दिखेंगे।", act: () => {}, speak: "नमस्ते! चलिए कार्ड मिलाने का खेल सीखते हैं। स्क्रीन पर कुछ उल्टे कार्ड दिखेंगे।" },
          { text: "पहले कार्ड को पलटने पर सेब दिखा। याद रखें कि सेब यहाँ है।", act: () => { document.getElementById('c-tut-1').textContent = '🍎'; document.getElementById('c-tut-1').style.background = 'var(--secondary)'; }, speak: "पहले कार्ड को पलटने पर सेब दिखा। याद रखें कि सेब यहाँ है।" },
          { text: "अब दूसरा कार्ड पलटते हैं... अरे वाह! यह भी सेब है।", act: () => { document.getElementById('c-tut-2').textContent = '🍎'; document.getElementById('c-tut-2').style.background = 'var(--secondary)'; }, speak: "अब दूसरा कार्ड पलटते हैं। अरे वाह! यह भी सेब है।" },
          { text: "दोनों का मिलान हो गया! अब वे खुले ही रहेंगे। आपका खेल शुरू करने के लिए तैयार है।", act: () => {}, speak: "दोनों का मिलान हो गया! अब वे खुले ही रहेंगे। आपका खेल शुरू करने के लिए तैयार है।" }
        ],
        'en-US': [
          { text: "Hello! Let's practice card matching. You will see face-down cards on the grid.", act: () => {}, speak: "Hello! Let's practice card matching. You will see face-down cards on the grid." },
          { text: "We flip the first card and reveal an Apple. Keep this in mind!", act: () => { document.getElementById('c-tut-1').textContent = '🍎'; document.getElementById('c-tut-1').style.background = 'var(--secondary)'; }, speak: "We flip the first card and reveal an Apple. Keep this in mind!" },
          { text: "Now we flip the second card... Excellent! It is also an Apple.", act: () => { document.getElementById('c-tut-2').textContent = '🍎'; document.getElementById('c-tut-2').style.background = 'var(--secondary)'; }, speak: "Now we flip the second card. Excellent! It is also an Apple." },
          { text: "A match is found! The cards will stay open. Now get ready to start!", act: () => {}, speak: "A match is found! The cards will stay open. Now get ready to start!" }
        ]
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-cm-tut-play');
          const avatarEl = document.getElementById('cm-avatar-wrapper');
          const statusEl = document.getElementById('cm-tut-status');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) statusEl.textContent = tState.lang === 'hi-IN' 
            ? "गाइड समाप्त! ऊपर दिए बटन से खेल शुरू करें।" 
            : "Guide finished! Tap Start Activity above to begin.";
          if (startBtn) startBtn.disabled = false;
          return;
        }

        const step = activeSteps[tState.currentStep];
        const badgeEl = document.getElementById('cm-tut-badge');
        const fillEl = document.getElementById('cm-tut-progress-fill');
        const statusEl = document.getElementById('cm-tut-status');
        if (!badgeEl || !fillEl || !statusEl) return;
        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';
        statusEl.textContent = step.text;
        step.act();

        const avatar = document.getElementById('cm-avatar-wrapper');
        if (avatar) avatar.classList.add('speaking');

        const curTok = sessionToken;
        Voice.speak(step.speak, tState.lang, () => {
          if (avatar) avatar.classList.remove('speaking');
          if (tState.isPlaying && isSessionActive && curTok === sessionToken) {
            gameState.tutorialTimeout = scheduleTimeout(() => {
              tState.currentStep++;
              runStep();
            }, 2800);
          }
        }, tState.speed);
      };

      document.getElementById('btn-cm-tut-play').onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          document.getElementById('btn-cm-tut-play').textContent = "▶️ Play";
          clearTrackedTimers();
          Voice.cancel();
        } else {
          tState.isPlaying = true;
          document.getElementById('btn-cm-tut-play').textContent = "⏸️ Pause";
          runStep();
        }
      };

      document.getElementById('btn-cm-tut-restart').onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        document.getElementById('c-tut-1').textContent = '?';
        document.getElementById('c-tut-1').style.background = 'var(--primary-light)';
        document.getElementById('c-tut-2').textContent = '?';
        document.getElementById('c-tut-2').style.background = 'var(--primary-light)';
        tState.currentStep = 0;
        tState.isPlaying = true;
        document.getElementById('btn-cm-tut-play').textContent = "⏸️ Pause";
        runStep();
      };

      const langBtn = document.getElementById('btn-cm-tut-lang');
      langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
      langBtn.onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        tState.lang = tState.lang === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
        document.getElementById('c-tut-1').textContent = '?';
        document.getElementById('c-tut-1').style.background = 'var(--primary-light)';
        document.getElementById('c-tut-2').textContent = '?';
        document.getElementById('c-tut-2').style.background = 'var(--primary-light)';
        tState.currentStep = 0;
        tState.isPlaying = true;
        runStep();
      };

      runStep();
    },

    /**
     * Start active game level with Daily Themed Decks
     */
    startLevel() {
      if (!isSessionActive) return;
      clearTrackedTimers();

      gameState.levelStartTime = new Date();
      gameState.attempts = 0;
      gameState.matches = 0;
      gameState.selectedIndices = [];
      gameState.isProcessing = false;

      // Determine pairs count based on level
      let numPairs = 2; // default level 1 (2x2 grid)
      let gridCols = 2;

      if (gameState.level === 2) {
        numPairs = 3;  // 3x2 grid
        gridCols = 3;
      } else if (gameState.level === 3) {
        numPairs = 6;  // 4x3 grid
        gridCols = 4;
      } else if (gameState.level === 4) {
        numPairs = 8;  // 4x4 grid
        gridCols = 4;
      }

      // Pick today's unique daily deck based on day of week
      const D = window.MindSpring.Daily;
      const baseDeck = DAILY_DECKS[D.index(DAILY_DECKS.length, 'card-deck')];
      const allEmojis = D.uniqueBy(DAILY_DECKS.flatMap(d => d.emojis), e => e);
      gameState.currentDeck = { ...baseDeck, titleEn: D.noDay(baseDeck.titleEn), titleHi: D.noDay(baseDeck.titleHi), emojis: D.pick(allEmojis, baseDeck.emojis.length, 'card-emojis') };

      // Shuffle today's emoji set so rounds stay fresh
      const shuffledDeck = [...gameState.currentDeck.emojis].sort(() => 0.5 - Math.random());
      const selectedEmojis = shuffledDeck.slice(0, numPairs);
      const emojiPool = [...selectedEmojis, ...selectedEmojis];

      // Shuffle card positions
      gameState.cards = emojiPool
        .sort(() => 0.5 - Math.random())
        .map((emoji, index) => ({
          id: index,
          emoji: emoji,
          flipped: false,
          matched: false
        }));

      this.renderLevelScreen(gridCols);
    },

    /**
     * Renders gameplay screen interface with initial face-up preview study phase
     */
    renderLevelScreen(gridCols) {
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const deckTitle = gameState.currentDeck ? (isHindi ? gameState.currentDeck.titleHi : gameState.currentDeck.titleEn) : '';
      
      // Start in processing mode so patient cannot click during preview
      gameState.isProcessing = true;
      let previewSeconds = 4;

      activeScreen.innerHTML = `
        <div class="cardmatch-arena">
          <!-- Daily Theme Banner -->
          <div style="background: linear-gradient(135deg, rgba(14,165,233,0.12), rgba(16,185,129,0.12)); border: 1px solid var(--primary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 8px;">
            <span>📅</span>
            <span>${deckTitle ? deckTitle + ' · ' : ''}${isHindi ? 'दैनिक स्तर ' + gameState.level : 'Daily Level ' + gameState.level}</span>
          </div>

          <div class="hanoi-stats-bar" style="max-width: 600px; margin-bottom: 1.5rem;">
            <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>
            <span>${isHindi ? 'प्रयास' : 'Turns'}: <strong id="cm-turns-lbl">0</strong></span>
            <span>${isHindi ? 'जोड़ियां मिलीं' : 'Matches'}: <strong id="cm-matches-lbl">0 / ${gameState.cards.length / 2}</strong></span>
          </div>

          <div class="digitspan-feedback-text" id="cm-feedback" style="color: var(--accent-orange); font-weight:700; background: rgba(255, 152, 0, 0.1); padding: 8px 16px; border-radius: 8px; border: 1px solid var(--accent-orange);">
            👀 ${isHindi ? 'कार्डों की स्थिति याद रखें! समय:' : 'Memorize card locations! Time:'} <span id="cm-preview-timer">${previewSeconds}s</span>
          </div>

          <!-- Voice Assistant Section -->
          <div style="margin-bottom: 1rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">
            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
            <button id="btn-cm-toggle-lang" class="btn btn-outline btn-sm" style="min-height:32px; padding: 0.2rem 0.6rem;">
              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}
            </button>
          </div>

          <div class="mr-voice-section card" style="width: 100%; max-width: 340px; padding: 0.8rem; text-align: center; margin: 0 auto 1.2rem auto; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 8px;">
            <button id="btn-cm-mic" class="mic-pulse-btn" style="width: 54px; height: 54px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.6rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.3s ease;">
              🎙️
            </button>
            <div id="cm-speech-status" style="font-size:0.85rem; font-weight: 600; color: var(--text-secondary);">${isHindi ? 'आवाज़ से कार्ड का नाम बोलें' : 'Speak card name or number'}</div>
          </div>

          <!-- Cards Grid -->
          <div id="cm-grid-container" style="display: grid; grid-template-columns: repeat(${gridCols}, 1fr); gap: 15px; margin: 1.5rem auto; width:100%; max-width: ${gridCols === 2 ? '260px' : gridCols === 3 ? '380px' : '480px'}; padding: 10px;">
            <!-- Programmatically added card elements -->
          </div>
        </div>
      `;

      const gridContainer = document.getElementById('cm-grid-container');
      gameState.cards.forEach((card, index) => {
        const cardBox = document.createElement('div');
        cardBox.className = 'cm-card-outer';
        // Start cards face UP (rotateY(180deg)) for initial preview phase!
        cardBox.innerHTML = `
          <div class="cm-card-inner" id="cm-card-inner-${index}" style="transform: rotateY(180deg); cursor: pointer; border-radius: 8px; box-shadow: var(--shadow-sm); border: 2px solid var(--secondary); width: 100%; height: ${gridCols === 2 ? '100px' : '90px'}; position: relative; transform-style: preserve-3d; transition: transform 0.4s ease;">
            <!-- Card Front face -->
            <div class="cm-card-front" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; background: var(--bg-card); display: flex; align-items: center; justify-content: center; font-size: 2.8rem; transform: rotateY(180deg); border-radius: 6px;">
              ${card.emoji}
            </div>
            <!-- Card Back face -->
            <div class="cm-card-back" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; background: linear-gradient(135deg, var(--primary-light), var(--primary)); display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: bold; color: #fff; border-radius: 6px;">
              ${index + 1}
            </div>
          </div>
        `;

        cardBox.querySelector('.cm-card-inner').onclick = () => {
          this.handleCardClick(index);
        };
        gridContainer.appendChild(cardBox);
      });

      // Bind Voice Mic controls
      this.bindVoiceEvents();

      // Spoken prompt for preview phase
      const speechPrompt = isHindi 
        ? `स्तर ${gameState.level}। ध्यान से कार्डों को देखें और याद रखें!` 
        : `Level ${gameState.level}. Look at the cards carefully before they flip!`;
      Voice.speak(speechPrompt, isHindi ? 'hi-IN' : 'en-US');

      // Preview Countdown Timer Interval
      let previewInterval = null;
      previewInterval = scheduleInterval(() => {
        previewSeconds--;
        const timerEl = document.getElementById('cm-preview-timer');
        if (timerEl) timerEl.textContent = `${previewSeconds}s`;

        if (previewSeconds <= 0) {
          clearInterval(previewInterval);
          activeIntervals.delete(previewInterval);
          // Flip all cards face down
          gameState.cards.forEach((_, idx) => {
            const innerEl = document.getElementById(`cm-card-inner-${idx}`);
            if (innerEl) {
              innerEl.style.transform = 'rotateY(0deg)';
              innerEl.style.borderColor = 'var(--border-color)';
            }
          });

          // Enable gameplay interaction
          gameState.isProcessing = false;
          const feedbackEl = document.getElementById('cm-feedback');
          if (feedbackEl) {
            feedbackEl.textContent = isHindi ? '🃏 अब समान जोड़ियाँ ढूंढें! बोलें या छुएं।' : '🃏 Now find all matching pairs! Speak or tap.';
            feedbackEl.style.color = 'var(--secondary)';
            feedbackEl.style.background = 'transparent';
            feedbackEl.style.border = 'none';
          }
        }
      }, 1000);
    },

    bindVoiceEvents() {
      const micBtn = document.getElementById('btn-cm-mic');
      const micStatus = document.getElementById('cm-speech-status');
      const langBtn = document.getElementById('btn-cm-toggle-lang');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      if (langBtn) {
        langBtn.onclick = () => {
          voiceLangToggle = voiceLangToggle === 'hi-IN' ? 'en-US' : 'hi-IN';
          langBtn.textContent = voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English';
          Voice.stopListening();
          if (micBtn) micBtn.style.background = 'var(--secondary)';
          if (micStatus) micStatus.textContent = isHindi ? 'आवाज़ इनपुट तैयार' : 'Voice input ready';
        };
      }

      if (micBtn) {
        micBtn.onclick = () => {
          if (gameState.recognitionActive) {
            Voice.stopListening();
            gameState.recognitionActive = false;
            micBtn.style.background = 'var(--secondary)';
            micBtn.classList.remove('mic-listening-pulse');
            if (micStatus) micStatus.textContent = isHindi ? 'माइक बंद' : 'Mic stopped';
          } else {
            gameState.recognitionActive = true;
            micBtn.style.background = 'var(--accent-red)';
            micBtn.classList.add('mic-listening-pulse');

            Voice.listen(voiceLangToggle,
              (result) => {
                this.parseSpeechCard(result);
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
    },

    parseSpeechCard(transcript) {
      const phrase = transcript.toLowerCase();
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const micStatus = document.getElementById('cm-speech-status');

      const CARD_MATCH_MAP = {
        '🍎': ['apple', 'apples', 'seb', 'seeb', 'सेब'],
        '🔑': ['key', 'keys', 'chabi', 'chaabi', 'चाबी'],
        '🏠': ['house', 'home', 'ghar', 'makan', 'घर'],
        '🚗': ['car', 'cars', 'gadi', 'gaadi', 'गाड़ी', 'कार'],
        '🌸': ['flower', 'flowers', 'phool', 'fool', 'फूल'],
        '🐄': ['cow', 'cows', 'gai', 'gaay', 'गाय'],
        '🥭': ['mango', 'mangoes', 'aam', 'आम'],
        '🐈': ['cat', 'cats', 'billi', 'बिल्ली']
      };

      // Match spoken card emoji or card number (1-8)
      let targetIndex = -1;

      // Check card position numbers 1..8
      for (let i = 1; i <= gameState.cards.length; i++) {
        if (phrase.includes(String(i))) {
          targetIndex = i - 1;
          break;
        }
      }

      // If not number, check card emoji names
      if (targetIndex === -1) {
        gameState.cards.forEach((card, idx) => {
          if (!card.flipped && !card.matched) {
            const synonyms = CARD_MATCH_MAP[card.emoji] || [];
            if (synonyms.some(w => phrase.includes(w.toLowerCase()))) {
              targetIndex = idx;
            }
          }
        });
      }

      if (targetIndex !== -1 && !gameState.cards[targetIndex].flipped && !gameState.cards[targetIndex].matched) {
        if (micStatus) micStatus.textContent = isHindi ? `कार्ड #${targetIndex + 1} पलटा!` : `Flipped Card #${targetIndex + 1}!`;
        this.handleCardClick(targetIndex);
      } else {
        if (micStatus) micStatus.textContent = isHindi ? `सुनाई दिया: "${transcript}"` : `Heard: "${transcript}"`;
      }
    },

    /**
     * Logic when a card is selected
     */
    handleCardClick(index) {
      if (!isSessionActive || gameState.isProcessing) return;

      const card = gameState.cards[index];
      if (!card || card.flipped || card.matched) return;

      // Flip card
      card.flipped = true;
      gameState.selectedIndices.push(index);
      
      const innerEl = document.getElementById(`cm-card-inner-${index}`);
      if (innerEl) {
        innerEl.style.transform = 'rotateY(180deg)';
        innerEl.style.borderColor = 'var(--secondary)';
      }

      if (gameState.selectedIndices.length === 2) {
        gameState.attempts++;
        const turnsLbl = document.getElementById('cm-turns-lbl');
        if (turnsLbl) turnsLbl.textContent = gameState.attempts;
        this.evaluateMatch();
      }
    },

    /**
     * Evaluate matching pair status
     */
    evaluateMatch() {
      if (!isSessionActive) return;
      gameState.isProcessing = true;
      const [idx1, idx2] = gameState.selectedIndices;
      const card1 = gameState.cards[idx1];
      const card2 = gameState.cards[idx2];

      const feedbackEl = document.getElementById('cm-feedback');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      if (card1.emoji === card2.emoji) {
        // MATCH FOUND
        card1.matched = true;
        card2.matched = true;
        gameState.matches++;
        gameState.selectedIndices = [];
        gameState.isProcessing = false;

        const matchesLbl = document.getElementById('cm-matches-lbl');
        if (matchesLbl) matchesLbl.textContent = `${gameState.matches} / ${gameState.cards.length / 2}`;
        
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "वाह! जोड़ी मिल गई।" : "Success! Correct match.";
          feedbackEl.style.color = "var(--accent-green)";
        }

        // Style matching elements
        const matchEl1 = document.getElementById(`cm-card-inner-${idx1}`);
        const matchEl2 = document.getElementById(`cm-card-inner-${idx2}`);
        if (matchEl1) matchEl1.style.borderColor = 'var(--accent-green)';
        if (matchEl2) matchEl2.style.borderColor = 'var(--accent-green)';

        // Sound alert
        Voice.speak(isHindi ? "जोड़ी मिल गई।" : "Matched!", isHindi ? 'hi-IN' : 'en-US');

        // Check level completion
        if (gameState.matches === gameState.cards.length / 2) {
          gameState.maxLevel = Math.max(gameState.maxLevel, gameState.level);
          const duration = new Date() - gameState.levelStartTime;

          // Save trial data for this level
          gameState.trials.push({
            level: gameState.level,
            gridSize: `${gameState.cards.length / 2} pairs`,
            flips: gameState.attempts * 2,
            accuracyPct: Math.max(0, Math.round(((gameState.cards.length / 2) / Math.max(gameState.attempts, 1)) * 100)),
            correct: true,
            duration: duration
          });

          // Auto-save level progress immediately so exiting midway preserves completed levels
          if (onSessionCompleteCallback) {
            onSessionCompleteCallback(gameState.trials, { cardMatchMax: gameState.maxLevel });
          }

          scheduleTimeout(() => {
            this.handleLevelCompleted();
          }, 1000);
        }
      } else {
        // MISMATCH
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "ओह! अलग कार्ड हैं।" : "No match, try again.";
          feedbackEl.style.color = "var(--accent-red)";
        }

        const mismatchEl1 = document.getElementById(`cm-card-inner-${idx1}`);
        const mismatchEl2 = document.getElementById(`cm-card-inner-${idx2}`);
        if (mismatchEl1) mismatchEl1.style.borderColor = 'var(--accent-red)';
        if (mismatchEl2) mismatchEl2.style.borderColor = 'var(--accent-red)';

        scheduleTimeout(() => {
          // Flip cards back face down
          card1.flipped = false;
          card2.flipped = false;
          
          const el1 = document.getElementById(`cm-card-inner-${idx1}`);
          const el2 = document.getElementById(`cm-card-inner-${idx2}`);
          
          if (el1) {
            el1.style.transform = 'rotateY(0deg)';
            el1.style.borderColor = 'var(--border-color)';
          }
          if (el2) {
            el2.style.transform = 'rotateY(0deg)';
            el2.style.borderColor = 'var(--border-color)';
          }

          const fbNow = document.getElementById('cm-feedback');
          if (fbNow) {
            fbNow.textContent = isHindi ? "जोड़ियाँ ढूंढे!" : "Find the matching pairs!";
            fbNow.style.color = "var(--secondary)";
          }
          
          gameState.selectedIndices = [];
          gameState.isProcessing = false;
        }, 1000);
      }
    },

    /**
     * Level finished triggers
     */
    handleLevelCompleted() {
      if (!isSessionActive) return;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      
      let promptTitle = isHindi ? "शानदार प्रदर्शन!" : "Level Cleared!";
      let promptBody = isHindi 
        ? `आपने ${gameState.attempts} प्रयासों में सभी जोड़ियाँ ढूंढ लीं।`
        : `Completed in ${gameState.attempts} turns!`;

      if (gameState.level < 4) {
        gameState.level++;
        promptBody += isHindi 
          ? ` चलिए अगले स्तर ${gameState.level} पर चलते हैं।`
          : ` Moving on to level ${gameState.level}!`;

        // Render milestone interstitial screen
        const activeScreen = document.getElementById('game-active-screen');
        if (!activeScreen) return;
        activeScreen.innerHTML = `
          <div class="game-sub-screen">
            <div class="results-celebration">🎉</div>
            <h2>${promptTitle}</h2>
            <p style="font-size: 1.25rem; margin: 1rem 0 2rem 0; max-width: 600px;">${promptBody}</p>
            <div class="results-actions">
              <button id="btn-cm-finish" class="btn btn-outline">${isHindi ? 'सहेजें और बाहर निकलें' : 'Save & Exit'}</button>
              <button id="btn-cm-next" class="btn btn-primary">${isHindi ? 'अगला स्तर ➔' : 'Next Level ➔'}</button>
            </div>
          </div>
        `;

        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');

        document.getElementById('btn-cm-next').onclick = () => {
          this.startLevel();
        };
        document.getElementById('btn-cm-finish').onclick = () => {
          this.finishSession();
        };
      } else {
        // Reached Level 4 limit
        promptBody += isHindi 
          ? ` बधाई हो! आपने सभी स्तर सफलतापूर्वक पार कर लिए हैं।`
          : ` Congratulations! You completed all the grids.`;
        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');
        scheduleTimeout(() => this.finishSession(), 2000);
      }
    },

    /**
     * Terminate session and save details
     */
    finishSession() {
      this.cleanup();
      const summary = {
        cardMatchMax: gameState.maxLevel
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
          <div class="metric-lbl">${isHindi ? 'कुल राउंड खेले' : 'Total Rounds Solved'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    exitAndSave() {
      this.cleanup();
      const maxLvl = gameState.maxLevel || (gameState.trials.length > 0 ? Math.max(...gameState.trials.map(t => t.level)) : 0);
      const summary = {
        cardMatchMax: maxLvl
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
      this.stopVideoTutorial();
      clearTrackedTimers();
      gameState.isProcessing = false;
      gameState.recognitionActive = false;
    }
  };

  window.MindSpring = window.MindSpring || {};
  window.MindSpring.CardMatch = CardMatch;

})(window);
