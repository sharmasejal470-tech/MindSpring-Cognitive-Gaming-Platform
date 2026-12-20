/**
 * MindSpring Cognitive Platform - Memory Recall Task Engine (memoryrecall.js)
 * Displays a set of high-familiarity items, hides them, and prompts the patient to recall them
 * via Voice (Speech-to-Text) or manual touchscreen grid selection.
 */

(function (window) {
  'use strict';

  // Import Voice utility
  const Voice = window.MindSpring.Voice;

  // 7 Daily Themed Item Banks (Distinct sets of familiar items everyday)
  const DAILY_ITEM_BANKS = [
    // 0: Sunday - Family, Worship & Celebrations
    {
      titleEn: 'Sunday Celebration & Home',
      titleHi: 'रविवार उत्सव और परिवार',
      items: [
        { id: 'diya', en: 'Diya', hi: 'दीया', emoji: '🪔', englishMatch: ['diya', 'deepak'], hindiMatch: ['दीया', 'दीपक'] },
        { id: 'flower', en: 'Flower', hi: 'फूल', emoji: '🌸', englishMatch: ['flower', 'flowers', 'phool'], hindiMatch: ['फूल', 'पुष्प'] },
        { id: 'ladoo', en: 'Ladoo', hi: 'लड्डू', emoji: '🌕', englishMatch: ['ladoo', 'laddu'], hindiMatch: ['लड्डू', 'लडडू'] },
        { id: 'book', en: 'Book', hi: 'किताब', emoji: '📖', englishMatch: ['book', 'kitab', 'pustak'], hindiMatch: ['किताब', 'पुस्तक'] },
        { id: 'bell', en: 'Temple Bell', hi: 'घंटी', emoji: '🔔', englishMatch: ['bell', 'ghanti'], hindiMatch: ['घंटी', 'घण्टी'] },
        { id: 'sweet', en: 'Sweets', hi: 'मिठाई', emoji: '🍬', englishMatch: ['sweet', 'sweets', 'mithai'], hindiMatch: ['मिठाई'] },
        { id: 'candle', en: 'Candle', hi: 'मोमबत्ती', emoji: '🕯️', englishMatch: ['candle', 'mombatti'], hindiMatch: ['मोमबत्ती'] },
        { id: 'gift', en: 'Gift', hi: 'उपहार', emoji: '🎁', englishMatch: ['gift', 'uphaar'], hindiMatch: ['उपहार', 'तोहफा'] }
      ]
    },
    // 1: Monday - Morning Routine & Kitchen
    {
      titleEn: 'Monday Kitchen & Morning',
      titleHi: 'सोमवार रसोई और दिनचर्या',
      items: [
        { id: 'cup', en: 'Tea Cup', hi: 'कप', emoji: '☕', englishMatch: ['cup', 'tea', 'chai'], hindiMatch: ['कप', 'चाय'] },
        { id: 'spoon', en: 'Spoon', hi: 'चम्मच', emoji: '🥄', englishMatch: ['spoon', 'chammach'], hindiMatch: ['चम्मच'] },
        { id: 'plate', en: 'Plate', hi: 'थाली', emoji: '🍽️', englishMatch: ['plate', 'thali'], hindiMatch: ['थाली', 'प्लेट'] },
        { id: 'milk', en: 'Milk', hi: 'दूध', emoji: '🥛', englishMatch: ['milk', 'doodh'], hindiMatch: ['दूध'] },
        { id: 'bread', en: 'Roti / Bread', hi: 'रोटी', emoji: '🍞', englishMatch: ['bread', 'roti'], hindiMatch: ['रोटी', 'ब्रेड'] },
        { id: 'clock', en: 'Clock', hi: 'घड़ी', emoji: '⏰', englishMatch: ['clock', 'watch', 'ghadi'], hindiMatch: ['घड़ी'] },
        { id: 'key', en: 'Key', hi: 'चाबी', emoji: '🔑', englishMatch: ['key', 'chabi'], hindiMatch: ['चाबी'] },
        { id: 'apple', en: 'Apple', hi: 'सेब', emoji: '🍎', englishMatch: ['apple', 'seb'], hindiMatch: ['सेब'] }
      ]
    },
    // 2: Tuesday - Home & Comfort Living
    {
      titleEn: 'Tuesday Home & Living',
      titleHi: 'मंगलवार घर और आंगन',
      items: [
        { id: 'chair', en: 'Chair', hi: 'कुर्सी', emoji: '🪑', englishMatch: ['chair', 'kursi'], hindiMatch: ['कुर्सी'] },
        { id: 'bed', en: 'Bed', hi: 'बिस्तर', emoji: '🛏️', englishMatch: ['bed', 'bistar'], hindiMatch: ['बिस्तर', 'खाट'] },
        { id: 'house', en: 'House', hi: 'घर', emoji: '🏠', englishMatch: ['house', 'ghar', 'makan'], hindiMatch: ['घर', 'मकान'] },
        { id: 'lamp', en: 'Lamp', hi: 'दीपक', emoji: '💡', englishMatch: ['lamp', 'bulb', 'light'], hindiMatch: ['दीपक', 'बत्ती'] },
        { id: 'door', en: 'Door', hi: 'दरवाजा', emoji: '🚪', englishMatch: ['door', 'darwaza'], hindiMatch: ['दरवाजा', 'कपाट'] },
        { id: 'umbrella', en: 'Umbrella', hi: 'छाता', emoji: '☂️', englishMatch: ['umbrella', 'chata'], hindiMatch: ['छाता'] },
        { id: 'shoe', en: 'Shoe', hi: 'जूता', emoji: '👞', englishMatch: ['shoe', 'juta', 'joota'], hindiMatch: ['जूता'] },
        { id: 'lock', en: 'Lock', hi: 'ताला', emoji: '🔒', englishMatch: ['lock', 'tala'], hindiMatch: ['ताला'] }
      ]
    },
    // 3: Wednesday - Nature & Garden Blooms
    {
      titleEn: 'Wednesday Nature & Garden',
      titleHi: 'बुधवार प्रकृति और बगीचा',
      items: [
        { id: 'rose', en: 'Rose', hi: 'गुलाब', emoji: '🌹', englishMatch: ['rose', 'gulab'], hindiMatch: ['गुलाब'] },
        { id: 'tree', en: 'Tree', hi: 'पेड़', emoji: '🌳', englishMatch: ['tree', 'ped', 'vriksh'], hindiMatch: ['पेड़', 'वृक्ष'] },
        { id: 'sun', en: 'Sun', hi: 'सूरज', emoji: '☀️', englishMatch: ['sun', 'suraj', 'surya'], hindiMatch: ['सूरज', 'सूर्य'] },
        { id: 'bird', en: 'Bird', hi: 'चिड़िया', emoji: '🐦', englishMatch: ['bird', 'chidiya'], hindiMatch: ['चिड़िया', 'पक्षी'] },
        { id: 'butterfly', en: 'Butterfly', hi: 'तितली', emoji: '🦋', englishMatch: ['butterfly', 'titli'], hindiMatch: ['तितली'] },
        { id: 'mango', en: 'Mango', hi: 'आम', emoji: '🥭', englishMatch: ['mango', 'aam'], hindiMatch: ['आम'] },
        { id: 'leaf', en: 'Green Leaf', hi: 'पत्ता', emoji: '🍃', englishMatch: ['leaf', 'patta'], hindiMatch: ['पत्ता', 'पत्ती'] },
        { id: 'cloud', en: 'Rain Cloud', hi: 'बादल', emoji: '☁️', englishMatch: ['cloud', 'rain', 'badal'], hindiMatch: ['बादल', 'मेघ'] }
      ]
    },
    // 4: Thursday - Friendly Animals
    {
      titleEn: 'Thursday Animal Friends',
      titleHi: 'गुरुवार पशु-पक्षी मित्र',
      items: [
        { id: 'cow', en: 'Cow', hi: 'गाय', emoji: '🐄', englishMatch: ['cow', 'gai', 'gaay'], hindiMatch: ['गाय', 'गौ'] },
        { id: 'dog', en: 'Dog', hi: 'कुत्ता', emoji: '🐕', englishMatch: ['dog', 'kutta'], hindiMatch: ['कुत्ता'] },
        { id: 'cat', en: 'Cat', hi: 'बिल्ली', emoji: '🐈', englishMatch: ['cat', 'billi'], hindiMatch: ['बिल्ली'] },
        { id: 'peacock', en: 'Peacock', hi: 'मोर', emoji: '🦚', englishMatch: ['peacock', 'mor'], hindiMatch: ['मोर', 'मयूर'] },
        { id: 'elephant', en: 'Elephant', hi: 'हाथी', emoji: '🐘', englishMatch: ['elephant', 'hathi'], hindiMatch: ['हाथी', 'गज'] },
        { id: 'horse', en: 'Horse', hi: 'घोड़ा', emoji: '🐎', englishMatch: ['horse', 'ghoda'], hindiMatch: ['घोड़ा'] },
        { id: 'parrot', en: 'Parrot', hi: 'तोता', emoji: '🦜', englishMatch: ['parrot', 'tota'], hindiMatch: ['तोता'] },
        { id: 'fish', en: 'Fish', hi: 'मछली', emoji: '🐟', englishMatch: ['fish', 'machli'], hindiMatch: ['मछली'] }
      ]
    },
    // 5: Friday - Attire & Personal Belongings
    {
      titleEn: 'Friday Attire & Care',
      titleHi: 'शुक्रवार वस्त्र और शृंगार',
      items: [
        { id: 'shirt', en: 'Shirt', hi: 'कमीज़', emoji: '👔', englishMatch: ['shirt', 'kamiz'], hindiMatch: ['कमीज़', 'कमीज'] },
        { id: 'kurta', en: 'Kurta', hi: 'कुर्ता', emoji: '🧥', englishMatch: ['kurta'], hindiMatch: ['कुर्ता'] },
        { id: 'saree', en: 'Saree', hi: 'साड़ी', emoji: '🥻', englishMatch: ['saree', 'sari'], hindiMatch: ['साड़ी'] },
        { id: 'shoes', en: 'Shoes', hi: 'जूते', emoji: '👞', englishMatch: ['shoes', 'jute'], hindiMatch: ['जूते', 'जूता'] },
        { id: 'cap', en: 'Cap', hi: 'टोपी', emoji: '🧢', englishMatch: ['cap', 'topi'], hindiMatch: ['टोपी'] },
        { id: 'watch', en: 'Watch', hi: 'घड़ी', emoji: '⌚', englishMatch: ['watch', 'ghadi'], hindiMatch: ['घड़ी'] },
        { id: 'glasses', en: 'Spectacles', hi: 'चश्मा', emoji: '👓', englishMatch: ['glasses', 'chashma'], hindiMatch: ['चश्मा'] },
        { id: 'ring', en: 'Ring', hi: 'अंगूठी', emoji: '💍', englishMatch: ['ring', 'anguthi'], hindiMatch: ['अंगूठी'] }
      ]
    },
    // 6: Saturday - Travel & Village Outdoors
    {
      titleEn: 'Saturday Travel & Village',
      titleHi: 'शनिवार यात्रा और गांव',
      items: [
        { id: 'car', en: 'Car', hi: 'गाड़ी', emoji: '🚗', englishMatch: ['car', 'gadi'], hindiMatch: ['गाड़ी', 'कार'] },
        { id: 'bus', en: 'Bus', hi: 'बस', emoji: '🚌', englishMatch: ['bus'], hindiMatch: ['बस'] },
        { id: 'train', en: 'Train', hi: 'ट्रेन', emoji: '🚂', englishMatch: ['train', 'rail'], hindiMatch: ['ट्रेन', 'रेल'] },
        { id: 'bicycle', en: 'Bicycle', hi: 'साइकिल', emoji: '🚲', englishMatch: ['bicycle', 'cycle'], hindiMatch: ['साइकिल'] },
        { id: 'temple', en: 'Temple', hi: 'मंदिर', emoji: '🛕', englishMatch: ['temple', 'mandir'], hindiMatch: ['मंदिर'] },
        { id: 'bag', en: 'Travel Bag', hi: 'थैला', emoji: '🎒', englishMatch: ['bag', 'thela'], hindiMatch: ['थैला', 'बैग'] },
        { id: 'coin', en: 'Coin', hi: 'सिक्का', emoji: '🪙', englishMatch: ['coin', 'sikka'], hindiMatch: ['सिक्का'] },
        { id: 'road', en: 'Road', hi: 'सड़क', emoji: '🛣️', englishMatch: ['road', 'sadak'], hindiMatch: ['सड़क'] }
      ]
    }
  ];

  function getTodayMemoryBank() {
    const D = window.MindSpring.Daily;
    const base = DAILY_ITEM_BANKS[D.index(DAILY_ITEM_BANKS.length, 'mem-bank')];
    const pool = D.uniqueBy(DAILY_ITEM_BANKS.flatMap(b => b.items), it => it.id);
    return { ...base, titleEn: D.noDay(base.titleEn), titleHi: D.noDay(base.titleHi), items: D.pick(pool, base.items.length, 'mem-items') };
  }

  function getAllMemoryItems() {
    const list = [];
    DAILY_ITEM_BANKS.forEach(b => {
      b.items.forEach(it => {
        if (!list.some(existing => existing.id === it.id)) list.push(it);
      });
    });
    return list;
  }


  let gameState = {
    currentLength: 3,      // Starts with 3 items to remember
    trialInLength: 1,      // 1 or 2 trials per difficulty level
    targets: [],           // Target objects to remember
    distractors: [],       // Extra objects shown in touch fallback selection grid
    enteredSpeechItems: [], // Recognized spoken items
    trials: [],            // Logged trials in this session
    maxLevel: 0,           // Max items recalled successfully
    startTime: null,
    showingItems: false,
    inputMode: null,       // 'voice' or 'touch'
    recognitionActive: false,
    tutorialPlaying: false,
    tutorialTimeout: null,
    speechLang: 'hi-IN'    // Default language for voice recognition (since project is based in Bilaspur)
  };

  let onSessionCompleteCallback = null;
  let voiceLangToggle = 'hi-IN'; // State tracker for speech buttons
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

  const MemoryRecall = {
    /**
     * Set up instructions and tutorial buttons
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;
      
      gameState.trials = [];
      gameState.currentLength = 3;
      gameState.trialInLength = 1;
      gameState.maxLevel = 0;
      gameState.showingItems = false;
      gameState.recognitionActive = false;
      gameState.enteredSpeechItems = [];
      gameState.tutorialPlaying = false;
      gameState.tutorialTimeout = null;
      
      // Select appropriate speech language based on previous user interaction or default to Hindi
      voiceLangToggle = 'hi-IN';
      gameState.speechLang = voiceLangToggle;

      // Render Instructions & Visual Tutorial Box
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');
      
      instrTitle.textContent = "Memory Recall (याद रखने का खेल)";
      instrIcon.textContent = "🧠";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Remember the objects shown on screen, then recall them.</p>
          <ul>
            <li>We will show you 3 to 6 common objects (e.g. Apple, Car). Remember them!</li>
            <li>Once they disappear, tap the <strong>Speak (माइक)</strong> button and speak the items you remember.</li>
            <li>Alternatively, you can select the correct items by tapping them on the grid.</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश:</strong>
          <p><strong>लक्ष्य:</strong> स्क्रीन पर दिखाई देने वाली चीज़ों को याद रखें, फिर उन्हें दोहराएं।</p>
          <ul>
            <li>हम आपको 3 से 6 आम चीज़ें (जैसे सेब, गाड़ी) दिखाएंगे। उन्हें याद रखें!</li>
            <li>चीज़ें गायब होने के बाद, <strong>Speak (बोलें)</strong> बटन दबाएं और याद की हुई चीज़ों के नाम बोलें।</li>
            <li>या फिर आप स्क्रीन पर सही चीज़ों को हाथ से छूकर भी चुन सकते हैं।</li>
          </ul>
        </div>

        <!-- Interactive Tutorial Container -->
        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
              <button id="btn-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>
              <button id="btn-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>
            </div>
          </div>
        </div>
      `;

      // Set up tutorial trigger
      document.getElementById('btn-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('hi-IN'); };
      document.getElementById('btn-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playInteractiveTutorial('en-US'); };

      // Set up start button trigger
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
     * Simulate an interactive game workflow visually for training (Caregiver Explainer Video Player)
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
            <span class="tutorial-badge" id="mr-tut-badge">Step 1/4</span>
          </div>
          <div class="tutorial-main-area">
            <!-- Left Side: Assistant Caregiver -->
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="mr-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍⚕️</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="mr-tut-status">
                  Loading explainer...
                </div>
              </div>
            </div>
            <!-- Right Side: Simulated Game Screen -->
            <div class="demo-screen-column">
              <div id="mr-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction:column; align-items: center; justify-content: center; font-size: 2.2rem; width:100%; max-width:280px; border: 2px solid var(--border-color); position: relative; overflow: hidden; box-shadow: var(--shadow-sm);">
                <div id="mr-tut-demo-item">🍎 🔑 🚗</div>
              </div>
            </div>
          </div>
          <!-- Player Controls -->
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="mr-tut-progress-bar" title="Click timeline to seek step">
              <div class="player-progress-fill" id="mr-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-mr-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-mr-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button id="btn-mr-tut-lang" class="btn btn-outline btn-sm" style="min-height:38px; font-weight:600;">🌐 हिंदी</button>
                <select id="select-mr-tut-speed" class="player-dropdown-select">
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
          { text: "नमस्ते! चलिए अपनी याददाश्त का परीक्षण करते हैं। मैं आपको कुछ चीज़ें दिखाऊँगी। इन्हें ध्यान से देखें और याद रखें: सेब, चाबी, गाड़ी।", content: "🍎 🔑 🚗", speak: "नमस्ते! चलिए अपनी याददाश्त का परीक्षण करते हैं। मैं आपको कुछ चीज़ें दिखाऊँगी। इन्हें ध्यान से देखें और याद रखें: सेब, चाबी, गाड़ी।" },
          { text: "अब ये चीज़ें गायब होकर सवालिया निशान के पीछे छिप गई हैं।", content: "❔ ❔ ❔", speak: "अब ये चीज़ें गायब होकर सवालिया निशान के पीछे छिप गई हैं।" },
          { text: "अब माइक बटन दबाइए और मुझे उन चीज़ों के नाम बताइए, जैसे: 'सेब, चाबी, गाड़ी'।", content: "🎙️ 'सेब, चाबी, गाड़ी'", speak: "अब माइक बटन दबाइए और मुझे उन चीज़ों के नाम बताइए, जैसे: सेब, चाबी, गाड़ी।" },
          { text: "बहुत शानदार! आपने बिल्कुल सही याद रखा। अब खेलने के लिए तैयार हो जाइए।", content: "🎉 Correct / सही!", speak: "बहुत शानदार! आपने बिल्कुल सही याद रखा। अब खेलने के लिए तैयार हो जाइए।" }
        ],
        'en-US': [
          { text: "Hello! Let's test your memory. I will show you some items. Look at them carefully and try to remember them: Apple, Key, and Car.", content: "🍎 🔑 🚗", speak: "Hello! Let's test your memory. I will show you some items. Look at them carefully and try to remember them: Apple, Key, and Car." },
          { text: "Now the items are hidden under question marks.", content: "❔ ❔ ❔", speak: "Now the items are hidden under question marks." },
          { text: "Tap the microphone and speak the items you saw: 'Apple, Key, Car'.", content: "🎙️ 'Apple, Key, Car'", speak: "Tap the microphone and speak the items you saw: Apple, Key, Car." },
          { text: "Perfect! You remembered them all. Now let's start the actual game!", content: "🎉 Correct!", speak: "Perfect! You remembered them all. Now let's start the actual game!" }
        ]
      };

      const updateUI = () => {
        const activeSteps = steps[tState.lang];
        const step = activeSteps[tState.currentStep];

        // Progress bar
        const progressPercent = (tState.currentStep / activeSteps.length) * 100;
        const fillEl = document.getElementById('mr-tut-progress-fill');
        const badgeEl = document.getElementById('mr-tut-badge');
        const statusEl = document.getElementById('mr-tut-status');
        const demoItem = document.getElementById('mr-tut-demo-item');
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
          const playBtnEl = document.getElementById('btn-mr-tut-play');
          const avatarEl = document.getElementById('mr-avatar-wrapper');
          const statusEl = document.getElementById('mr-tut-status');
          const fillEl = document.getElementById('mr-tut-progress-fill');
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

        const avatarWrapper = document.getElementById('mr-avatar-wrapper');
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
      const playBtn = document.getElementById('btn-mr-tut-play');
      playBtn.onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          playBtn.textContent = "▶️ Play";
          clearTrackedTimers();
          clearTimeout(tState.subTimeout);
          Voice.cancel();
          const avatarEl = document.getElementById('mr-avatar-wrapper');
          if (avatarEl) avatarEl.classList.remove('speaking');
        } else {
          tState.isPlaying = true;
          playBtn.textContent = "⏸️ Pause";
          runStep();
        }
      };

      // Bind Restart
      const restartBtn = document.getElementById('btn-mr-tut-restart');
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
      const langBtn = document.getElementById('btn-mr-tut-lang');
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
      const speedSelect = document.getElementById('select-mr-tut-speed');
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
      const progressBar = document.getElementById('mr-tut-progress-bar');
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
     * Start a trial round
     */
    startTrial() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      // Pick items from today's daily themed bank
      const todayBank = getTodayMemoryBank();
      const dailyItems = todayBank.items;
      const shuffled = [...dailyItems].sort(() => 0.5 - Math.random());
      gameState.targets = shuffled.slice(0, gameState.currentLength);
      
      // Get distractors from remaining items in today's bank (or full pool fallback)
      const remainingToday = dailyItems.filter(item => !gameState.targets.some(t => t.id === item.id));
      const allOther = getAllMemoryItems().filter(item => !gameState.targets.some(t => t.id === item.id));
      const pool = remainingToday.length >= (8 - gameState.currentLength) ? remainingToday : allOther;
      const chosenDistractors = pool.sort(() => 0.5 - Math.random()).slice(0, 8 - gameState.currentLength);
      gameState.distractors = [...gameState.targets, ...chosenDistractors].sort(() => 0.5 - Math.random());

      gameState.enteredSpeechItems = [];
      gameState.showingItems = true;
      gameState.inputMode = null;
      gameState.recognitionActive = false;

      // Render Display Screen
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      activeScreen.innerHTML = `
        <div class="memoryrecall-arena">
          <!-- Daily Theme Banner -->
          <div style="background: linear-gradient(135deg, rgba(14,165,233,0.12), rgba(16,185,129,0.12)); border: 1px solid var(--primary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 8px;">
            <span>📅</span>
            <span>${isHindi ? getTodayMemoryBank().titleHi : getTodayMemoryBank().titleEn} · ${isHindi ? 'दैनिक स्तर ' + gameState.currentLength : 'Daily Level ' + gameState.currentLength}</span>
          </div>

          <div class="hanoi-stats-bar" style="max-width: 600px; margin-bottom: 1.5rem;">
            <span>${isHindi ? 'याद रखने योग्य चीज़ें' : 'Items to Remember'}: ${gameState.currentLength}</span>
            <span>${isHindi ? 'प्रयास' : 'Trial'}: ${gameState.trialInLength} ${isHindi ? '2 में से' : 'of 2'}</span>
          </div>

          <div class="digitspan-feedback-text" id="mr-feedback">${isHindi ? 'इन चीज़ों को याद रखें!' : 'Remember these items!'}</div>
          
          <div class="mr-display-grid" id="mr-items-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 1.5rem; max-width: 600px; width:100%; margin: 2rem 0; justify-content: center;">
            <!-- Generated dynamically -->
          </div>
          
          <div id="mr-timer-bar-container" style="width: 100%; max-width: 500px; background: #e2e8f0; height: 10px; border-radius: 5px; overflow: hidden; margin-top: 1rem;">
            <div id="mr-timer-bar" style="width: 100%; height: 100%; background: var(--secondary); transition: width 5s linear;"></div>
          </div>
        </div>
      `;

      const gridEl = document.getElementById('mr-items-grid');
      gameState.targets.forEach(item => {
        const itemCard = document.createElement('div');
        itemCard.className = 'card mr-card animate-fade-in';
        itemCard.style.cssText = 'display:flex; flex-direction:column; align-items:center; padding: 1.5rem; border: 2px solid var(--primary-light); background:#fcfdfe;';
        itemCard.innerHTML = `
          <div style="font-size: 3.5rem; margin-bottom: 0.5rem;">${item.emoji}</div>
          <div style="font-weight: 700; color: var(--primary); font-size: 1.25rem;">${item.en}</div>
          <div style="font-weight: 600; color: var(--text-secondary); font-size: 1.15rem; margin-top:0.2rem;">${item.hi}</div>
        `;
        gridEl.appendChild(itemCard);
      });

      // Read items using TTS for audio guidance
      const itemsListText = gameState.targets.map(item => voiceLangToggle.startsWith('hi') ? item.hi : item.en).join(', ');
      const introPrompt = voiceLangToggle.startsWith('hi') 
        ? `कृपया इन चीज़ों को याद रखें: ${itemsListText}` 
        : `Please remember these items: ${itemsListText}`;

      Voice.speak(introPrompt, voiceLangToggle);

      // Countdown to hide items (exposure: 2 seconds per item, minimum 6 seconds)
      const exposureTime = Math.max(6000, gameState.currentLength * 2000);
      
      const timerBar = document.getElementById('mr-timer-bar');
      if (timerBar) {
        timerBar.style.transition = `width ${exposureTime}ms linear`;
      }
      scheduleTimeout(() => {
        const tb = document.getElementById('mr-timer-bar');
        if (tb) tb.style.width = '0%';
      }, 50);

      scheduleTimeout(() => {
        if (gameState.showingItems) {
          this.transitionToRecall();
        }
      }, exposureTime);
    },

    /**
     * Hide items and activate recall options
     */
    transitionToRecall() {
      if (!isSessionActive) return;
      gameState.showingItems = false;
      gameState.startTime = new Date();

      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      activeScreen.innerHTML = `
        <div class="memoryrecall-arena">
          <div class="hanoi-stats-bar" style="max-width: 600px; margin-bottom: 1rem;">
            <span>${isHindi ? 'स्मरण चरण (Recall Phase)' : 'Recall Phase'}</span>
            <span>${isHindi ? 'याद करने वाली चीज़ें' : 'Items to recall'}: ${gameState.currentLength}</span>
          </div>

          <div class="digitspan-feedback-text" id="mr-recall-feedback" style="color: var(--secondary); font-weight:700;">
            ${isHindi ? 'आप कितनी चीज़ों के नाम बता सकते हैं?' : 'How many can you recall?'}
          </div>

          <!-- Language Selector -->
          <div style="margin-bottom: 1.5rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">
            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
            <button id="btn-toggle-lang" class="btn btn-outline btn-sm" style="min-height:32px; padding: 0.2rem 0.6rem;">
              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}
            </button>
          </div>

          <!-- Primary Voice Section -->
          <div class="mr-voice-section card" style="width: 100%; max-width: 500px; padding: 1.5rem; text-align: center; margin-bottom: 1.5rem; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 15px;">
            <h4 style="color: var(--primary);">${isHindi ? '🗣️ आवाज़ सहायक मोड' : '🗣️ Voice Assistant Mode'}</h4>
            <p style="font-size: 0.95rem; color: var(--text-muted);">${isHindi ? 'माइक पर क्लिक करें, एक-एक करके चीज़ों के नाम बोलें, फिर बंद करने के लिए दोबारा क्लिक करें।' : 'Click the mic, speak the item names one by one, then click Stop.'}</p>
            
            <!-- Mic Pulsing Button -->
            <button id="btn-mr-mic" class="mic-pulse-btn" style="width: 80px; height: 80px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 2.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-md); transition: all 0.3s ease;">
              🎙️
            </button>
            <div id="mr-speech-status" style="font-weight: 600; min-height: 25px; color: var(--text-secondary);">${isHindi ? 'सुनने के लिए तैयार' : 'Ready to listen'}</div>
            
            <div style="width: 100%; border-top: 1px solid var(--border-color); padding-top: 10px;">
              <span style="font-size:0.9rem; color:var(--text-muted);">${isHindi ? 'बोले गए शब्द:' : 'Spoken words:'}</span>
              <div id="mr-spoken-tags" style="display:flex; flex-wrap:wrap; gap: 8px; justify-content:center; margin-top: 8px; min-height: 35px;">
                <span style="color:var(--text-muted); font-style:italic; font-size:0.9rem;">${isHindi ? 'अभी कोई नहीं' : 'None yet'}</span>
              </div>
            </div>
          </div>

          <div style="font-weight:600; color: var(--text-muted); margin: 0.5rem 0 1rem 0;">- ${isHindi ? 'या नीचे ग्रिड में से चुनें' : 'OR select from the grid below'} -</div>

          <!-- Secondary Grid Section -->
          <div class="mr-grid-section card" style="width:100%; max-width: 600px; padding: 1.5rem; border: 1px solid var(--border-color); background: #fafbfc;">
            <h4 style="margin-bottom: 1rem; color: var(--primary); text-align:center;">${isHindi ? 'टच मोड चयन (Touch Selection)' : 'Touch Mode Selection'}</h4>
            <div id="mr-touch-selector-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; justify-content: center;">
              <!-- Populated by all items -->
            </div>
          </div>

          <div class="results-actions" style="margin-top: 2rem; width: 100%; max-width: 500px; display:flex; gap:1.5rem;">
            <button id="btn-mr-reset" class="btn btn-outline" style="flex:1;">${isHindi ? 'जवाब साफ़ करें' : 'Clear Responses'}</button>
            <button id="btn-mr-submit" class="btn btn-primary" style="flex:1;">${isHindi ? 'जमा करें ➔' : 'Submit Recall ➔'}</button>
          </div>
        </div>
      `;

      // Read recall prompt using TTS
      const speakPrompt = voiceLangToggle.startsWith('hi') 
        ? "माइक बटन दबाएं और याद की हुई चीज़ों के नाम बताएं।" 
        : "Tap the microphone and tell me what you saw.";
      Voice.speak(speakPrompt, voiceLangToggle);

      // Render Touch distractor grid
      const touchGrid = document.getElementById('mr-touch-selector-grid');
      gameState.distractors.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'btn btn-outline';
        btn.style.cssText = 'flex-direction: column; height: 90px; padding: 0.5rem 0.25rem; font-size: 1rem; border-radius: var(--border-radius-sm); border: 2px solid var(--border-color); width:100%;';
        btn.innerHTML = `
          <span style="font-size: 1.8rem; display:block;">${item.emoji}</span>
          <span style="font-weight:700; font-size:0.85rem; display:block; text-overflow:ellipsis; overflow:hidden;">${isHindi ? item.hi : item.en}</span>
        `;
        btn.onclick = () => {
          gameState.inputMode = 'touch';
          btn.classList.toggle('active-nav');
          if (btn.classList.contains('active-nav')) {
            btn.style.borderColor = 'var(--secondary)';
            this.addRecallWord(item.id);
          } else {
            btn.style.borderColor = 'var(--border-color)';
            this.removeRecallWord(item.id);
          }
        };
        touchGrid.appendChild(btn);
      });

      // Bind Voice buttons
      const micBtn = document.getElementById('btn-mr-mic');
      const micStatus = document.getElementById('mr-speech-status');
      
      const langBtn = document.getElementById('btn-toggle-lang');
      langBtn.onclick = () => {
        voiceLangToggle = voiceLangToggle === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English';
        gameState.speechLang = voiceLangToggle;
        Voice.stopListening();
        micBtn.style.background = 'var(--secondary)';
        micBtn.classList.remove('mic-listening-pulse');
        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
        micStatus.textContent = isHindi ? 'भाषा बदली गई। तैयार।' : 'Language changed. Ready.';
        micStatus.style.color = 'var(--text-secondary)';
      };

      micBtn.onclick = () => {
        if (gameState.recognitionActive) {
          // Stop listening
          Voice.stopListening();
          gameState.recognitionActive = false;
          micBtn.style.background = 'var(--secondary)';
          micBtn.classList.remove('mic-listening-pulse');
        } else {
          // Start listening
          gameState.inputMode = 'voice';
          gameState.recognitionActive = true;
          micBtn.style.background = 'var(--accent-red)';
          micBtn.classList.add('mic-listening-pulse');

          Voice.listen(gameState.speechLang, 
            (result) => {
              // On speech result
              this.parseSpeechInput(result);
            },
            (state, statusMsg) => {
              // On speech state update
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

      // Bind actions
      document.getElementById('btn-mr-reset').onclick = () => {
        gameState.enteredSpeechItems = [];
        this.renderSpokenTags();
        document.querySelectorAll('#mr-touch-selector-grid .btn').forEach(b => {
          b.classList.remove('active-nav');
          b.style.borderColor = 'var(--border-color)';
        });
      };

      document.getElementById('btn-mr-submit').onclick = () => {
        Voice.stopListening();
        this.evaluateRecall();
      };
    },

    /**
     * Add a recalled word key to user submission
     */
    addRecallWord(itemId) {
      if (!gameState.enteredSpeechItems.includes(itemId)) {
        gameState.enteredSpeechItems.push(itemId);
        this.renderSpokenTags();
      }
    },

    /**
     * Remove a word key from user submission
     */
    removeRecallWord(itemId) {
      gameState.enteredSpeechItems = gameState.enteredSpeechItems.filter(id => id !== itemId);
      this.renderSpokenTags();
    },

    /**
     * Matches vocalized transcripts against the target item matching arrays
     */
    parseSpeechInput(transcript) {
      const phrase = transcript.toLowerCase();
      
      // Look for any item match
      let matchFound = false;
      getAllMemoryItems().forEach(item => {
        const matches = [...item.englishMatch, ...item.hindiMatch];
        const isMatched = matches.some(matchWord => phrase.includes(matchWord.toLowerCase()));
        
        if (isMatched) {
          this.addRecallWord(item.id);
          matchFound = true;

          // If touch buttons are visual, toggle active tag
          document.querySelectorAll('#mr-touch-selector-grid .btn').forEach(btn => {
            const btnHtml = btn.innerHTML.toLowerCase();
            if (btnHtml.includes(item.en.toLowerCase()) || btnHtml.includes(item.hi.toLowerCase())) {
              btn.classList.add('active-nav');
              btn.style.borderColor = 'var(--secondary)';
            }
          });
        }
      });

      const micStatus = document.getElementById('mr-speech-status');
      if (matchFound) {
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `मैच मिला! बोलिए...` : `Matched! Continue speaking...`;
        micStatus.style.color = 'var(--accent-green)';
      } else {
        micStatus.textContent = voiceLangToggle === 'hi-IN' ? `सुनाई दिया: "${transcript}" (पुष्टि नहीं हुई)` : `Heard: "${transcript}" (No match)`;
        micStatus.style.color = 'var(--accent-orange)';
      }
    },

    /**
     * Visual tag drawing for recalled lists
     */
    renderSpokenTags() {
      const tagsContainer = document.getElementById('mr-spoken-tags');
      if (!tagsContainer) return;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      if (gameState.enteredSpeechItems.length === 0) {
        tagsContainer.innerHTML = `<span style="color:var(--text-muted); font-style:italic; font-size:0.9rem;">${isHindi ? 'अभी कोई नहीं' : 'None yet'}</span>`;
        return;
      }

      tagsContainer.innerHTML = '';
      gameState.enteredSpeechItems.forEach(itemId => {
        const matchedObj = getAllMemoryItems().find(item => item.id === itemId);
        if (matchedObj) {
          const tag = document.createElement('span');
          tag.className = 'badge badge-blue animate-fade-in';
          tag.style.cssText = 'padding:0.4rem 0.8rem; display:flex; align-items:center; gap:4px; font-size: 0.95rem; border-radius:15px; font-weight:600;';
          tag.innerHTML = `${matchedObj.emoji} ${matchedObj.hi} / ${matchedObj.en} <span style="cursor:pointer; font-weight:bold; margin-left:4px; opacity:0.75;">×</span>`;
          tag.querySelector('span').onclick = (e) => {
            e.stopPropagation();
            this.removeRecallWord(itemId);
            // Toggle touchscreen buttons
            document.querySelectorAll('#mr-touch-selector-grid .btn').forEach(btn => {
              const btnHtml = btn.innerHTML.toLowerCase();
              if (btnHtml.includes(matchedObj.en.toLowerCase())) {
                btn.classList.remove('active-nav');
                btn.style.borderColor = 'var(--border-color)';
              }
            });
          };
          tagsContainer.appendChild(tag);
        }
      });
    },

    /**
     * Compute session score, adapt difficulty, and trigger next screen
     */
    evaluateRecall() {
      if (!isSessionActive) return;
      const duration = new Date() - gameState.startTime;

      // Count matches
      const matchedTargets = gameState.targets.filter(target => gameState.enteredSpeechItems.includes(target.id));
      const score = matchedTargets.length;
      
      // We pass the trial if the patient recalls at least 2/3 of the targets correctly
      const passRatio = gameState.currentLength >= 5 ? 0.6 : 0.66; // 2 out of 3, 3 out of 4, 3 out of 5, 4 out of 6
      const correctRatio = score / gameState.currentLength;
      const correct = correctRatio >= passRatio;

      const allItemsList = getAllMemoryItems();
      const trialLog = {
        level: gameState.currentLength,
        length: gameState.currentLength,
        sequence: gameState.targets.map(t => t.en), // targets list
        entered: gameState.enteredSpeechItems.map(id => (allItemsList.find(c => c.id === id) || {}).en || id), // entered list
        correct: correct,
        duration: duration,
        score: score
      };

      gameState.trials.push(trialLog);

      if (correct) {
        gameState.maxLevel = Math.max(gameState.maxLevel, gameState.currentLength);
      }

      // Auto-save recall progress immediately
      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, { memoryRecallMax: gameState.maxLevel });
      }

      // Adaptive update
      let promptTitle = "";
      let promptBody = "";

      if (correct) {
        promptTitle = voiceLangToggle === 'hi-IN' ? "बहुत बढ़िया!" : "Great Memory!";
        promptBody = voiceLangToggle === 'hi-IN' 
          ? `आपने ${gameState.currentLength} में से ${score} सही चीज़ें याद रखीं।`
          : `You successfully recalled ${score} out of ${gameState.currentLength} items.`;
        
        if (gameState.currentLength < 6) {
          gameState.currentLength++;
          gameState.trialInLength = 1;
          promptBody += voiceLangToggle === 'hi-IN'
            ? ` अगले राउंड में ${gameState.currentLength} चीज़ें होंगी।`
            : ` Let's make it a bit harder with ${gameState.currentLength} items next.`;
        } else {
          promptBody += voiceLangToggle === 'hi-IN'
            ? ` बधाई हो! आपने सबसे उच्चतम स्तर छह सफलतापूर्वक पार कर लिया है।`
            : ` Congratulations! You have completed the maximum level six successfully.`;
          
          Voice.speak(promptBody, voiceLangToggle);
          scheduleTimeout(() => this.finishSession(), 3000);
          return;
        }
      } else {
        promptTitle = voiceLangToggle === 'hi-IN' ? "कोई बात नहीं" : "Task Completed";
        promptBody = voiceLangToggle === 'hi-IN'
          ? `आपने ${gameState.currentLength} में से ${score} चीज़ें बताईं।`
          : `You recalled ${score} out of ${gameState.currentLength} items.`;

        if (gameState.trialInLength === 1) {
          gameState.trialInLength = 2;
          promptBody += voiceLangToggle === 'hi-IN'
            ? ` चलिए इसी स्तर का एक और प्रयास करते हैं।`
            : ` Let's try another one at the same difficulty level.`;
        } else {
          // Double failure: terminate game
          promptBody += voiceLangToggle === 'hi-IN'
            ? ` गेम समाप्त। आपका उच्चतम स्तर (Max Level): ${gameState.maxLevel}`
            : ` Game finished. Maximum span achieved: ${gameState.maxLevel}`;
          
          scheduleTimeout(() => this.finishSession(), 2500);
          return;
        }
      }

      // Draw middle screen
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      activeScreen.innerHTML = `
        <div class="game-sub-screen">
          <div class="results-celebration">${correct ? '🏆' : '⏰'}</div>
          <h2>${promptTitle}</h2>
          <p style="font-size: 1.25rem; margin: 1rem 0 2rem 0; max-width: 600px;">${promptBody}</p>
          
          <div class="results-actions">
            <button id="btn-mr-finish-session" class="btn btn-outline">${isHindi ? 'गतिविधि समाप्त करें और सहेजें' : 'Finish Activity &amp; Save'}</button>
            <button id="btn-mr-next-round" class="btn btn-primary">${isHindi ? 'अगला राउंड खेलें ➔' : 'Play Next Round ➔'}</button>
          </div>
        </div>
      `;

      // Read audio feedback via TTS
      Voice.speak(promptBody, voiceLangToggle);

      document.getElementById('btn-mr-next-round').onclick = () => {
        this.startTrial();
      };

      document.getElementById('btn-mr-finish-session').onclick = () => {
        this.finishSession();
      };
    },

    /**
     * Terminate game session and export summaries to coordinator
     */
    finishSession() {
      this.cleanup();
      // Find maximum level completed
      const summary = {
        memoryRecallMax: gameState.maxLevel
      };

      document.getElementById('game-active-screen').classList.add('hidden');
      const resultsScreen = document.getElementById('game-results-screen');
      resultsScreen.classList.remove('hidden');

      const statsContainer = document.getElementById('results-stats-container');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      statsContainer.innerHTML = `
        <div class="result-metric">
          <div class="metric-val">${gameState.maxLevel}</div>
          <div class="metric-lbl">${isHindi ? 'अधिकतम स्तर पार किया' : 'Max Level Cleared'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.length}</div>
          <div class="metric-lbl">${isHindi ? 'कुल प्रयास' : 'Total Trials Played'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.trials.filter(t => t.correct).length}</div>
          <div class="metric-lbl">${isHindi ? 'सफल प्रयास' : 'Successful Trials'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    exitAndSave() {
      this.cleanup();
      const summary = {
        memoryRecallMax: gameState.maxLevel || 0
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
      gameState.showingItems = false;
      gameState.recognitionActive = false;
    }
  };

  // Bind to namespace
  window.MindSpring = window.MindSpring || {};
  window.MindSpring.MemoryRecall = MemoryRecall;

})(window);
