/**

 * MindSpring Cognitive Platform - Virtual Supermarket Engine (shoppingtask.js)

 * Shopping Task game designed for elderly dementia memory assistance,

 * item quantity recall, budget calculation, planning, and executive function.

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



  // 7 Daily Themed Supermarkets (Unique market and items everyday)

  const DAILY_MARKETS = [

    // 0: Sunday - Home & Hygiene Market

    {

      nameEn: 'Sunday Home & Hygiene Store',

      nameHi: 'रविवार गृहस्थी और स्वच्छता बाज़ार',

      items: [

        { id: 'soap', nameEn: 'Bath Soap', nameHi: 'साबुन', icon: '🧼', price: 30 },

        { id: 'detergent', nameEn: 'Washing Powder', nameHi: 'डिटर्जेंट', icon: '🧺', price: 65 },

        { id: 'toothpaste', nameEn: 'Toothpaste', nameHi: 'टूथपेस्ट', icon: '🪥', price: 45 },

        { id: 'hairoil', nameEn: 'Coconut Hair Oil', nameHi: 'नारियल तेल', icon: '🧴', price: 55 },

        { id: 'towel', nameEn: 'Soft Towel', nameHi: 'तौलिया', icon: '🧖', price: 90 },

        { id: 'dhoop', nameEn: 'Incense (Agarbatti)', nameHi: 'अगरबत्ती', icon: '🪔', price: 25 },

        { id: 'handwash', nameEn: 'Liquid Handwash', nameHi: 'हैंडवॉश', icon: '🧴', price: 40 },

        { id: 'floorcleaner', nameEn: 'Floor Cleaner', nameHi: 'फिनाइल', icon: '🧽', price: 50 }

      ]

    },

    // 1: Monday - Fresh Sabzi Mandi

    {

      nameEn: 'Monday Fresh Sabzi Mandi',

      nameHi: 'सोमवार ताज़ी सब्ज़ी मंडी',

      items: [

        { id: 'tomato', nameEn: 'Fresh Tomatoes', nameHi: 'टमाटर', icon: '🍅', price: 35 },

        { id: 'peas', nameEn: 'Green Peas', nameHi: 'मटर', icon: '🫛', price: 40 },

        { id: 'potato', nameEn: 'Potatoes', nameHi: 'आलू', icon: '🥔', price: 25 },

        { id: 'spinach', nameEn: 'Fresh Spinach', nameHi: 'पालक', icon: '🥬', price: 20 },

        { id: 'cauliflower', nameEn: 'Cauliflower', nameHi: 'फूलगोभी', icon: '🥦', price: 30 },

        { id: 'carrot', nameEn: 'Red Carrots', nameHi: 'गाजर', icon: '🥕', price: 30 },

        { id: 'ginger', nameEn: 'Ginger', nameHi: 'अदरक', icon: '🫚', price: 15 },

        { id: 'coriander', nameEn: 'Green Coriander', nameHi: 'धनिया', icon: '🌿', price: 10 }

      ]

    },

    // 2: Tuesday - Fresh Fruit Orchard

    {

      nameEn: 'Tuesday Fruit Orchard Market',

      nameHi: 'मंगलवार ताज़े फलों का बाज़ार',

      items: [

        { id: 'apple', nameEn: 'Red Apples', nameHi: 'सेब', icon: '🍎', price: 40 },

        { id: 'banana', nameEn: 'Ripe Bananas', nameHi: 'केले', icon: '🍌', price: 20 },

        { id: 'orange', nameEn: 'Juicy Oranges', nameHi: 'संतरा', icon: '🍊', price: 30 },

        { id: 'mango', nameEn: 'Sweet Mangoes', nameHi: 'आम', icon: '🥭', price: 50 },

        { id: 'papaya', nameEn: 'Papaya', nameHi: 'पपीता', icon: '🍈', price: 35 },

        { id: 'pomegranate', nameEn: 'Pomegranate', nameHi: 'अनार', icon: '🍇', price: 60 },

        { id: 'grapes', nameEn: 'Fresh Grapes', nameHi: 'अंगूर', icon: '🍇', price: 45 },

        { id: 'guava', nameEn: 'Green Guava', nameHi: 'अमरूद', icon: '🍐', price: 25 }

      ]

    },

    // 3: Wednesday - Kirana & Pantry Market

    {

      nameEn: 'Wednesday Kirana & Grains Store',

      nameHi: 'बुधवार किराना और राशन भंडार',

      items: [

        { id: 'rice', nameEn: 'Basmati Rice', nameHi: 'चावल', icon: '🍚', price: 80 },

        { id: 'flour', nameEn: 'Wheat Flour', nameHi: 'आटा', icon: '🌾', price: 50 },

        { id: 'toordal', nameEn: 'Toor Dal', nameHi: 'अरहर दाल', icon: '🥣', price: 75 },

        { id: 'oil', nameEn: 'Mustard Oil', nameHi: 'सरसों तेल', icon: '🛢️', price: 90 },

        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬', price: 40 },

        { id: 'jaggery', nameEn: 'Organic Gur (Jaggery)', nameHi: 'गुड़', icon: '🍯', price: 45 },

        { id: 'tea', nameEn: 'Tea Leaves', nameHi: 'चाय', icon: '☕', price: 60 },

        { id: 'salt', nameEn: 'Rock Salt', nameHi: 'नमक', icon: '🧂', price: 20 }

      ]

    },

    // 4: Thursday - Dairy & Breakfast Stall

    {

      nameEn: 'Thursday Dairy & Breakfast Corner',

      nameHi: 'गुरुवार दूध और नाश्ता भंडार',

      items: [

        { id: 'milk', nameEn: 'Fresh Milk', nameHi: 'दूध', icon: '🥛', price: 50 },

        { id: 'paneer', nameEn: 'Fresh Paneer', nameHi: 'पनीर', icon: '🧀', price: 80 },

        { id: 'curd', nameEn: 'Thick Curd', nameHi: 'दही', icon: '🥣', price: 35 },

        { id: 'butter', nameEn: 'Creamy Butter', nameHi: 'मक्खन', icon: '🧈', price: 55 },

        { id: 'bread', nameEn: 'Bread Slices', nameHi: 'ब्रेड', icon: '🍞', price: 40 },

        { id: 'rusk', nameEn: 'Sweet Rusks', nameHi: 'टोस्ट', icon: '🥖', price: 30 },

        { id: 'eggs', nameEn: 'Farm Eggs', nameHi: 'अंडे', icon: '🥚', price: 60 },

        { id: 'honey', nameEn: 'Pure Honey', nameHi: 'शहद', icon: '🍯', price: 70 }

      ]

    },

    // 5: Friday - Traditional Spice Bazaar

    {

      nameEn: 'Friday Spice Bazaar',

      nameHi: 'शुक्रवार सुगंधित मसाला बाज़ार',

      items: [

        { id: 'turmeric', nameEn: 'Turmeric Powder', nameHi: 'हल्दी', icon: '🫚', price: 30 },

        { id: 'chilli', nameEn: 'Red Chilli', nameHi: 'लाल मिर्च', icon: '🌶️', price: 35 },

        { id: 'cumin', nameEn: 'Jeera Seeds', nameHi: 'जीरा', icon: '🧂', price: 40 },

        { id: 'garam_masala', nameEn: 'Garam Masala', nameHi: 'गरम मसाला', icon: '🍲', price: 50 },

        { id: 'cardamom', nameEn: 'Green Cardamom', nameHi: 'इलायची', icon: '🍃', price: 60 },

        { id: 'cloves', nameEn: 'Cloves', nameHi: 'लौंग', icon: '🍂', price: 45 },

        { id: 'black_pepper', nameEn: 'Black Pepper', nameHi: 'काली मिर्च', icon: '🫚', price: 50 },

        { id: 'cinnamon', nameEn: 'Cinnamon', nameHi: 'दालचीनी', icon: '🪵', price: 40 }

      ]

    },

    // 6: Saturday - Sweets & Savouries

    {

      nameEn: 'Saturday Sweets & Snacks Corner',

      nameHi: 'शनिवार मिष्ठान व नमकीन बाज़ार',

      items: [

        { id: 'gulab_jamun', nameEn: 'Gulab Jamun', nameHi: 'गुलाब जामुन', icon: '🧆', price: 70 },

        { id: 'ladoo', nameEn: 'Besan Ladoo', nameHi: 'बेसन लड्डू', icon: '🌕', price: 60 },

        { id: 'mixture', nameEn: 'Namkeen Mixture', nameHi: 'नमकीन', icon: '🍿', price: 45 },

        { id: 'kaju_katli', nameEn: 'Kaju Katli', nameHi: 'काजू कतली', icon: '💎', price: 90 },

        { id: 'cookies', nameEn: 'Sweet Cookies', nameHi: 'बिस्कुट', icon: '🍪', price: 35 },

        { id: 'peanuts', nameEn: 'Roasted Peanuts', nameHi: 'मूंगफली', icon: '🥜', price: 30 },

        { id: 'samosa', nameEn: 'Hot Samosa', nameHi: 'समोसा', icon: '🥟', price: 20 },

        { id: 'jalebi', nameEn: 'Crisp Jalebi', nameHi: 'जलेबी', icon: '🥨', price: 50 }

      ]

    }

  ];



  function getTodayMarket() {

    const D = window.MindSpring.Daily;

    const base = DAILY_MARKETS[D.index(DAILY_MARKETS.length, 'shop-market')];

    const pool = D.uniqueBy(DAILY_MARKETS.flatMap(m => m.items), it => it.id);

    return { ...base, nameEn: D.noDay(base.nameEn), nameHi: D.noDay(base.nameHi), items: D.pick(pool, base.items.length, 'shop-items') };

  }



  function getTodayShoppingItems() {

    return getTodayMarket().items;

  }



  function findItemAnywhere(itemId) {

    for (const m of DAILY_MARKETS) {

      const it = m.items.find(i => i.id === itemId);

      if (it) return it;

    }

    return null;

  }





  const LEVEL_CONFIGS = [

    { level: 1, targetCount: 2, maxQty: 2, budget: 160, distractorsCount: 2, descEn: 'Simple Grocery List (2 Items)', descHi: 'साधारण खरीदारी सूची (2 वस्तुएं)' },

    { level: 2, targetCount: 3, maxQty: 2, budget: 260, distractorsCount: 3, descEn: 'Grocery List & Budget Math (3 Items)', descHi: 'खरीदारी सूची और बजट गणना (3 वस्तुएं)' },

    { level: 3, targetCount: 4, maxQty: 3, budget: 380, distractorsCount: 4, descEn: 'Supermarket Challenge (4 Items)', descHi: 'सुपरमार्केट चुनौती (4 वस्तुएं)' },

    { level: 4, targetCount: 5, maxQty: 3, budget: 520, distractorsCount: 5, descEn: 'Master Shopping & Budget Plan (5 Items)', descHi: 'मास्टर खरीदारी और बजट योजना (5 वस्तुएं)' }

  ];



  let gameState = {

    level: 1,

    currentConfig: null,

    targetList: [], // items with required qty e.g. [{ item, qtyRequired }]

    cart: {}, // { itemId: quantityInCart }

    budget: 0,

    expectedTotal: 0,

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



  const ShoppingTask = {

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



      // Render Instructions Screen

      const instrTitle = document.getElementById('instr-title');

      const instrIcon = document.getElementById('instr-icon');

      const instrDesc = document.getElementById('instr-description');



      instrTitle.textContent = "Shopping Task (वर्चुअल शॉपिंग टास्क)";

      instrIcon.textContent = "🛒";

      instrDesc.innerHTML = `

        <div class="instr-lang-section">

          <strong>🇬🇧 English Instructions:</strong>

          <p><strong>Goal:</strong> Memorize the grocery list, items, quantities, and keep total cost within the given budget!</p>

          <ul>

            <li>First, study your shopping list (items, required quantities, and prices).</li>

            <li>Note your <strong>Total Budget</strong> limit!</li>

            <li>In the store, pick the correct items in exact quantities using the <strong>+ / -</strong> buttons.</li>

            <li>Make sure your total cart value stays under your allocated budget!</li>

            <li>Tap <strong>"Checkout & Pay"</strong> to complete your purchase.</li>

          </ul>

        </div>

        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">

        <div class="instr-lang-section">

          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>

          <p><strong>लक्ष्य:</strong> किराने की सूची, वस्तुओं की मात्रा याद रखें और कुल लागत को बजट के भीतर रखें!</p>

          <ul>

            <li>सबसे पहले, अपनी खरीदारी सूची (सामग्री, मात्रा और मूल्य) का अध्ययन करें।</li>

            <li>अपने <strong>कुल बजट (Budget)</strong> की सीमा नोट करें!</li>

            <li>दुकान में <strong>+ / -</strong> बटन दबाकर सही वस्तुएं और सही मात्रा चुनें।</li>

            <li>सुनिश्चित करें कि आपका कुल बिल आपके बजट से अधिक न हो!</li>

            <li>खरीदारी पूरी करने के लिए <strong>"चेकआउट और भुगतान"</strong> दबाएं।</li>

          </ul>

        </div>



        <div class="tutorial-player-container" style="margin-top: 1.5rem;">

          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">

            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>

            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">

              <button id="btn-st-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>

              <button id="btn-st-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>

            </div>

          </div>

        </div>

      `;



      document.getElementById('btn-st-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playTutorial('hi-IN'); };

      document.getElementById('btn-st-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playTutorial('en-US'); };



      const startBtn = document.getElementById('btn-start-playing');

      startBtn.disabled = false; // Enabled by default unless active video playing

      startBtn.onclick = () => {

        Voice.stopListening();

        Voice.cancel();

        clearTimeout(gameState.tutorialTimeout);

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

      clearTimeout(gameState.tutorialTimeout);

      Voice.cancel();



      let tState = {

        lang: lang,

        isPlaying: true,

        currentStep: 0,

        speed: 0.9

      };
      const stepRunToken = sessionToken;



      const startBtn = document.getElementById('btn-start-playing');

      startBtn.disabled = false; // Always enabled to allow starting activity anytime in between



      const container = document.querySelector('.tutorial-player-container');

      if (!container) return;



      container.innerHTML = `

        <div class="tutorial-video-player">

          <div class="tutorial-player-header">

            <h4>🛒 Virtual Shopping Guide (शॉपिंग गाइड)</h4>

            <span class="tutorial-badge" id="st-tut-badge">Step 1/4</span>

          </div>

          <div class="tutorial-main-area">

            <div class="assistant-column">

              <div class="assistant-avatar-wrapper" id="st-avatar-wrapper">

                <div class="speaking-pulse-ring"></div>

                <div class="assistant-avatar-circle">🛍️</div>

              </div>

              <div class="assistant-speech-bubble">

                <div class="assistant-speech-text" id="st-tut-status">Loading guide...</div>

              </div>

            </div>

            <div class="demo-screen-column">

              <div id="st-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; width: 100%; max-width: 280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm);">

                <div style="font-size: 2rem;" id="st-tut-icon">🥛 🍞</div>

                <div style="font-weight: bold; margin-top: 5px; color: var(--primary);" id="st-tut-title">Budget: ₹200</div>

                <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 5px;">Milk (₹50) x 2 + Bread (₹40) x 1</div>

              </div>

            </div>

          </div>

          <div class="tutorial-player-controls">

            <div class="player-progress-bar" id="st-tut-progress-bar">

              <div class="player-progress-fill" id="st-tut-progress-fill"></div>

            </div>

            <div class="player-controls-row">

              <div class="player-action-buttons">

                <button id="btn-st-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>

                <button id="btn-st-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>

              </div>

              <button id="btn-st-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>

            </div>

          </div>

        </div>

      `;



      const steps = {

        'hi-IN': [

          { text: "नमस्ते! इस गेम में आपको एक किराना सूची (Grocery List) और बजट मिलेगा। सामग्री का नाम और मात्रा याद रखें!", speak: "नमस्ते! इस गेम में आपको एक किराना सूची और बजट मिलेगा। सामग्री का नाम और मात्रा याद रखें!" },

          { text: "उदाहरण: 2 दूध (Milk) और 1 ब्रेड (Bread)। आपका कुल बजट ₹200 है।", speak: "उदाहरण: दो दूध और एक ब्रेड। आपका कुल बजट 200 रुपये है।" },

          { text: "दुकान में सही वस्तुओं के सामने + बटन दबाकर उन्हें अपने कार्ट (Cart) में जोड़ें और चेकआउट करें!", speak: "दुकान में सही वस्तुओं के सामने प्लस बटन दबाकर उन्हें अपने कार्ट में जोड़ें और चेकआउट करें!" },

          { text: "बहुत बढ़िया! यदि आप चाहें तो नीचे 'Start Activity' बटन दबाकर अभी गेम शुरू कर सकते हैं।", speak: "बहुत बढ़िया! यदि आप चाहें तो नीचे स्टार्ट बटन दबाकर अभी गेम शुरू कर सकते हैं।" }

        ],

        'en-US': [

          { text: "Hello! In this task you get a shopping list, item quantities, and a budget limit.", speak: "Hello! In this task you get a shopping list, item quantities, and a budget limit." },

          { text: "Example: 2 Milk and 1 Bread. Total allocated budget is ₹200.", speak: "Example: 2 Milk and 1 Bread. Total allocated budget is 200 rupees." },

          { text: "In the store, use the + / - buttons to add correct quantities to your cart, then Checkout!", speak: "In the store, use the plus minus buttons to add correct quantities to your cart, then Checkout!" },

          { text: "Great! You can tap 'Start Activity' below whenever you are ready.", speak: "Great! You can tap Start Activity below whenever you are ready." }

        ]

      };



      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;

        const activeSteps = steps[tState.lang];

        if (tState.currentStep >= activeSteps.length) {

          tState.isPlaying = false;

          const playBtnEl = document.getElementById('btn-st-tut-play');
          const avatarEl = document.getElementById('st-avatar-wrapper');
          const statusEl = document.getElementById('st-tut-status');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) {
            statusEl.textContent = tState.lang === 'hi-IN'
              ? "गाइड समाप्त! ऊपर या नीचे दिए बटन से खेल शुरू करें।"
              : "Guide finished! Tap Start Activity below to begin.";
          }

          startBtn.disabled = false; // Enable when finished

          return;

        }



        const step = activeSteps[tState.currentStep];

        const badgeEl = document.getElementById('st-tut-badge');
        const fillEl = document.getElementById('st-tut-progress-fill');
        const statusEl = document.getElementById('st-tut-status');
        if (!badgeEl || !fillEl || !statusEl) return;

        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;

        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';

        statusEl.textContent = step.text;



        const avatar = document.getElementById('st-avatar-wrapper');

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

      document.getElementById('btn-st-tut-play').onclick = (e) => {

        e.stopPropagation();

        if (tState.isPlaying) {

          tState.isPlaying = false;

          document.getElementById('btn-st-tut-play').textContent = "▶️ Play";

          clearTimeout(gameState.tutorialTimeout);

          Voice.cancel();

          // KEY REQUIREMENT: ENABLE START ACTIVITY ON PAUSE!

          startBtn.disabled = false;

        } else {

          tState.isPlaying = true;

          document.getElementById('btn-st-tut-play').textContent = "⏸️ Pause";

          runStep();

        }

      };



      document.getElementById('btn-st-tut-restart').onclick = (e) => {

        e.stopPropagation();

        clearTimeout(gameState.tutorialTimeout);

        Voice.cancel();

        tState.currentStep = 0;

        tState.isPlaying = true;

        document.getElementById('btn-st-tut-play').textContent = "⏸️ Pause";

        runStep();

      };



      const langBtn = document.getElementById('btn-st-tut-lang');

      langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";

      langBtn.onclick = (e) => {

        e.stopPropagation();

        clearTimeout(gameState.tutorialTimeout);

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

      gameState.cart = {};



      const config = LEVEL_CONFIGS.find(c => c.level === gameState.level) || LEVEL_CONFIGS[0];

      gameState.currentConfig = config;



      // Select random target items from database

      const todayItems = getTodayShoppingItems();

      const shuffledItems = [...todayItems].sort(() => 0.5 - Math.random());

      const selectedTargets = shuffledItems.slice(0, config.targetCount);



      gameState.targetList = selectedTargets.map(item => ({

        item: item,

        qtyRequired: Math.floor(Math.random() * config.maxQty) + 1

      }));



      // Calculate expected total cost

      gameState.expectedTotal = gameState.targetList.reduce((sum, entry) => {

        return sum + (entry.item.price * entry.qtyRequired);

      }, 0);



      // Set budget comfortably above expected total (or exactly at budget cap)

      gameState.budget = Math.max(config.budget, gameState.expectedTotal + 20);



      // Phase 1: Study Shopping List & Budget

      this.renderStudyScreen();

    },



    /**

     * Phase 1: Study Grocery List Screen

     */

    renderStudyScreen() {

      const activeScreen = document.getElementById('game-active-screen');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      const config = gameState.currentConfig;

      const todayMarket = getTodayMarket();

      const marketName = isHindi ? todayMarket.nameHi : todayMarket.nameEn;



      activeScreen.innerHTML = `

        <div class="shopping-arena-3d" style="max-width: 700px; margin: 0 auto; text-align: center;">

          <!-- Daily Market Banner -->

          <div style="background: linear-gradient(135deg, rgba(16,185,129,0.14), rgba(14,165,233,0.14)); border: 1px solid var(--primary); border-radius: 12px; padding: 6px 16px; margin-bottom: 1rem; font-weight: 700; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 8px;">

            <span>🏪</span>

            <span>${marketName} · ${isHindi ? 'दैनिक स्तर ' + gameState.level : 'Daily Level ' + gameState.level}</span>

          </div>



          <div class="hanoi-stats-bar" style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center;">

            <button id="btn-st-leave-study" class="btn-game-exit-top">

              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>

            </button>

            <div style="display: flex; gap: 12px; font-weight: bold;">

              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>

              <span>💰 ${isHindi ? 'बजट सीमा' : 'Max Budget'}: <strong>₹${gameState.budget}</strong></span>

            </div>

          </div>



          <div style="background: linear-gradient(135deg, rgba(45, 106, 79, 0.08), rgba(26, 117, 159, 0.08)); border: 2px solid var(--primary-light); border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--shadow-md);">

            <div style="font-size: 3.5rem; margin-bottom: 0.3rem;">📋</div>

            <h2 style="color: var(--primary); margin-bottom: 0.5rem; font-size: 2rem;">${isHindi ? 'आपकी खरीदारी सूची (Shopping List)' : 'Your Grocery Shopping List'}</h2>

            <p style="font-weight: 600; color: var(--text-secondary); margin-bottom: 1.2rem;">

              🧠 ${isHindi ? 'सामग्री, मात्रा (Quantity) और बजट ध्यान से याद रखें:' : 'Memorize items, required quantities, and budget limit:'}

            </p>



            <!-- Target Items Display Grid -->

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 1.5rem;">

              ${gameState.targetList.map((entry) => `

                <div class="st-shelf-card-3d">

                  <div style="font-size: 2.4rem;">${entry.item.icon}</div>

                  <div style="font-weight: 700; font-size: 1.05rem; color: var(--text-primary); margin-top: 4px;">${isHindi ? entry.item.nameHi : entry.item.nameEn}</div>

                  <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding-top: 6px; border-top: 1px dashed var(--border-color);">

                    <span style="background: var(--primary); color: white; padding: 2px 8px; border-radius: 12px; font-weight: bold; font-size: 0.85rem;">Qty: ${entry.qtyRequired}</span>

                    <span style="font-weight: 700; color: var(--secondary);">₹${entry.item.price} / item</span>

                  </div>

                </div>

              `).join('')}

            </div>



            <div style="background: var(--bg-card); padding: 12px 20px; border-radius: 8px; border: 1px solid var(--border-color); display: inline-flex; align-items: center; gap: 15px; margin-bottom: 1.5rem;">

              <span>💵 ${isHindi ? 'अपेक्षित लागत' : 'Est. Total'}: <strong>₹${gameState.expectedTotal}</strong></span>

              <span style="color: var(--text-muted);">|</span>

              <span style="color: var(--accent-green); font-weight: bold;">💰 ${isHindi ? 'कुल बजट' : 'Total Budget'}: ₹${gameState.budget}</span>

            </div>



            <br>

            <button id="btn-st-start-shopping" class="btn btn-primary btn-lg" style="font-size: 1.2rem; padding: 0.8rem 2rem;">

              🛒 ${isHindi ? 'याद रख लिया! दुकान में जाएं' : 'I Memorized It! Go to Store'} ➔

            </button>

          </div>

        </div>

      `;



      const spokenPrompt = isHindi 

        ? `खरीदारी सूची देखें। आपको ${gameState.targetList.length} वस्तुएं कुल ₹${gameState.budget} के बजट में खरीदनी हैं। याद होने पर बटन दबाएं।` 

        : `Memorize your shopping list of ${gameState.targetList.length} items within ₹${gameState.budget} budget. Tap to start shopping.`;

      Voice.speak(spokenPrompt, isHindi ? 'hi-IN' : 'en-US');



      document.getElementById('btn-st-leave-study').onclick = () => {

        if (window.MindSpring && window.MindSpring.navigateToView) {

          window.MindSpring.navigateToView('view-home');

        } else {

          this.exitAndSave();

        }

      };



      document.getElementById('btn-st-start-shopping').onclick = () => {

        Voice.cancel();

        this.renderSupermarketScreen();

      };

    },



    /**

     * Phase 2: Supermarket Shelf & Live Cart Execution Screen

     */

    renderSupermarketScreen() {

      const activeScreen = document.getElementById('game-active-screen');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      const config = gameState.currentConfig;



      // Pool of items on supermarket shelf: Target items + Distractors shuffled

      const targetItemIds = gameState.targetList.map(t => t.item.id);

      const remainingItems = getTodayShoppingItems().filter(i => !targetItemIds.includes(i.id));

      const distractors = remainingItems.sort(() => 0.5 - Math.random()).slice(0, config.distractorsCount);



      const shelfItems = [...gameState.targetList.map(t => t.item), ...distractors]

        .sort(() => 0.5 - Math.random());



      activeScreen.innerHTML = `

        <div class="shopping-arena-3d" style="max-width: 780px; margin: 0 auto;">

          <div class="hanoi-stats-bar" style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">

            <button id="btn-st-leave-active" class="btn-game-exit-top">

              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>

            </button>

            <div style="display: flex; gap: 14px; font-weight: bold; font-size: 0.95rem;">

              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>

              <span>💰 ${isHindi ? 'बजट' : 'Budget'}: ₹${gameState.budget}</span>

              <span>🛒 ${isHindi ? 'कार्ट में वस्तुएं' : 'Cart Items'}: <strong id="st-cart-count">0</strong></span>

            </div>

          </div>



          <!-- Siren Banner Alert -->

          <div id="st-siren-banner" class="sart-siren-banner hidden"></div>



          <!-- Voice Assistant Mode Box -->

          <div class="card" style="margin-bottom: 1.2rem; padding: 0.85rem 1.2rem; text-align: center; border: 2px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--bg-card);">

            <div style="text-align: left;">

              <h4 style="margin: 0; color: var(--primary); display: flex; align-items: center; gap: 6px; font-size: 1.05rem;">

                <span>🎙️</span> <span>${isHindi ? 'आवाज़ सहायक (Speak Items & Qty):' : 'Voice Input (Speak Items & Qty):'}</span>

              </h4>

              <div id="st-mic-status" style="font-weight: 600; font-size: 0.85rem; margin-top: 3px; color: var(--text-secondary);">

                ${isHindi ? 'माइक दबाएं और सामान का नाम बोलें (उदा: "2 दूध" या "चेकआउट")' : 'Tap mic and speak items (e.g., "2 milk" or "checkout")'}

              </div>

            </div>



            <button id="btn-st-mic" class="mic-pulse-btn" style="width: 54px; height: 54px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); flex-shrink: 0;">

              🎙️

            </button>

          </div>



          <!-- Live Shopping Cart Status & Budget Meter (3D Bar) -->

          <div class="st-cart-bar-3d">

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap;">

              <h4 style="margin: 0; color: var(--primary); display: flex; align-items: center; gap: 6px;">

                <span>🛒</span> <span>${isHindi ? 'आपकी शॉपिंग बास्केट (Shopping Cart):' : 'Your Shopping Basket:'}</span>

              </h4>

              <div style="font-weight: 700; font-size: 1.1rem;" id="st-cost-display">

                Total: <span style="color: var(--primary);" id="st-current-total">₹0</span> / ₹${gameState.budget}

              </div>

            </div>



            <!-- Budget Progress Bar -->

            <div style="background: #e0e0e0; height: 12px; border-radius: 6px; overflow: hidden; margin-bottom: 8px;">

              <div id="st-budget-bar-fill" style="width: 0%; height: 100%; background: var(--accent-green); transition: all 0.3s ease;"></div>

            </div>



            <div id="st-cart-summary-chips" style="display: flex; flex-wrap: wrap; gap: 8px; min-height: 32px; align-items: center;">

              <span style="font-size: 0.85rem; color: var(--text-muted);">${isHindi ? 'अभी कार्ट खाली है। नीचे अलमारी से सामान जोड़ें।' : 'Cart is empty. Add items from the supermarket shelves below.'}</span>

            </div>

          </div>



          <!-- Supermarket Shelf Items Grid (3D Pedestals) -->

          <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 14px; padding: 1.2rem; margin-bottom: 1.5rem;">

            <h4 style="margin: 0 0 1rem 0; color: var(--text-secondary); text-align: center; font-size: 1.1rem;">

              🏪 ${isHindi ? 'दुकान की अलमारी (सही सामग्री और मात्रा चुनें):' : 'Supermarket Shelves (Select items & correct quantities):'}

            </h4>



            <div id="st-shelves-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px;">

              ${shelfItems.map(item => `

                <div class="st-shelf-card-3d ${(gameState.cart[item.id] || 0) > 0 ? 'st-card-selected' : ''}" id="st-card-${item.id}">

                  <div style="font-size: 2.4rem;">${item.icon}</div>

                  <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary); margin: 4px 0 2px 0;">${isHindi ? item.nameHi : item.nameEn}</div>

                  <div style="font-size: 0.85rem; color: var(--secondary); font-weight: bold; margin-bottom: 8px;">₹${item.price}</div>

                  

                  <!-- Quantity Increment/Decrement Buttons -->

                  <div style="display: flex; align-items: center; justify-content: center; gap: 8px; background: rgba(0,0,0,0.05); padding: 6px; border-radius: 8px;">

                    <button type="button" class="btn btn-outline btn-sm st-qty-btn st-qty-btn-minus" data-action="minus" data-id="${item.id}" aria-label="Decrease quantity" style="opacity: ${(gameState.cart[item.id] || 0) > 0 ? '1' : '0.45'};">-</button>

                    <span id="st-qty-val-${item.id}" style="font-weight: 700; font-size: 1.15rem; min-width: 24px; text-align: center;">${gameState.cart[item.id] || 0}</span>

                    <button type="button" class="btn btn-primary btn-sm st-qty-btn st-qty-btn-plus" data-action="plus" data-id="${item.id}" aria-label="Increase quantity">+</button>

                  </div>

                </div>

              `).join('')}

            </div>

          </div>



          <!-- Checkout & Memory Assistance Actions -->

          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 1rem;">

            <button id="btn-st-peek-list" class="btn btn-outline btn-lg" style="font-size: 1.05rem; padding: 0.85rem 1.5rem; display: inline-flex; align-items: center; gap: 6px;">

              📋 <span>${isHindi ? 'सूची दोबारा देखें (Peek List)' : 'Peek Shopping List'}</span>

            </button>

            <button id="btn-st-checkout" class="btn btn-primary btn-lg" style="font-size: 1.05rem; padding: 0.85rem 2rem; display: inline-flex; align-items: center; gap: 6px;">

              💳 <span>${isHindi ? 'चेकआउट और भुगतान (Checkout)' : 'Checkout & Pay Cart'}</span> <span>➔</span>

            </button>

          </div>

        </div>

      `;



      // Bind Exit Game Button

      document.getElementById('btn-st-leave-active').onclick = () => {

        if (window.MindSpring && window.MindSpring.navigateToView) {

          window.MindSpring.navigateToView('view-home');

        } else {

          this.exitAndSave();

        }

      };



      // Bind Peek List button

      const peekBtn = document.getElementById('btn-st-peek-list');

      if (peekBtn) {

        peekBtn.onclick = () => {

          this.showAssistanceDialog('peek');
        };



      }



      // Bind quantity buttons

      const grid = document.getElementById('st-shelves-grid');
      const handleQtyAction = (targetBtn, evt) => {
        if (evt) { evt.preventDefault(); evt.stopPropagation(); }
        const action = targetBtn.getAttribute('data-action');
        const itemId = targetBtn.getAttribute('data-id');
        if (itemId && action) { this.updateCartQuantity(itemId, action); }
      };
      if (grid) {
        grid.onclick = (e) => {
          const btn = e.target.closest('.st-qty-btn');
          if (btn) handleQtyAction(btn, e);
        };

      }
      document.querySelectorAll('.st-qty-btn').forEach(btn => {

        btn.onclick = (e) => handleQtyAction(btn, e);









      });
      this.refreshCartDisplay();


      // Bind Checkout button

      document.getElementById('btn-st-checkout').onclick = () => {

        this.verifyCheckoutCart();

      };



      // Bind Mic Button

      const micBtn = document.getElementById('btn-st-mic');

      const micStatus = document.getElementById('st-mic-status');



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

                this.parseSpeechShoppingItem(result);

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



      const promptMsg = isHindi ? `सामान चुनें और मात्रा बढ़ाएं।` : `Pick required items and increase quantities.`;

      Voice.speak(promptMsg, isHindi ? 'hi-IN' : 'en-US');

    },



    /**

     * Update cart quantity for an item

     */

    updateCartQuantity(itemId, action) {

      const currentQty = gameState.cart[itemId] || 0;

      let newQty = currentQty;



      if (action === 'plus') {

        newQty++;

      } else if (action === 'minus') {

        newQty = Math.max(0, currentQty - 1);

      }



      if (newQty === 0) {

        delete gameState.cart[itemId];

      } else {

        gameState.cart[itemId] = newQty;

      }



      // Update UI Qty Counter

      const qtySpan = document.getElementById(`st-qty-val-${itemId}`);

      if (qtySpan) qtySpan.textContent = newQty;

      const minusBtn = document.querySelector(`.st-qty-btn-minus[data-id="${itemId}"]`);
      if (minusBtn) {
        minusBtn.style.opacity = newQty > 0 ? '1' : '0.45';
      }



      // Update Card Styling

      const card = document.getElementById(`st-card-${itemId}`);

      if (card) {

        if (newQty > 0) {

          card.style.borderColor = 'var(--primary)';

          card.classList.toggle('st-card-selected', newQty > 0); card.style.borderColor = ''; card.style.background = '';

        } else {

          card.style.borderColor = 'var(--border-color)';

          card.classList.toggle('st-card-selected', newQty > 0); card.style.borderColor = ''; card.style.background = '';

        }

      }



      // Update Cart Bar and Cost

      this.refreshCartDisplay();

    },



    /**

     * Refresh live cart summary display & budget bar

     */

    refreshCartDisplay() {

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      let totalCost = 0;

      let totalItemCount = 0;

      const chipsContainer = document.getElementById('st-cart-summary-chips');



      const chipElements = [];



      Object.entries(gameState.cart).forEach(([itemId, qty]) => {

        const itemObj = findItemAnywhere(itemId);

        if (itemObj) {

          const itemCost = itemObj.price * qty;

          totalCost += itemCost;

          totalItemCount += qty;



          chipElements.push(`

            <span style="background: var(--primary-light); color: var(--primary); padding: 4px 10px; border-radius: 16px; font-size: 0.85rem; font-weight: bold; display: inline-flex; align-items: center; gap: 4px;">

              <span>${itemObj.icon}</span> ${isHindi ? itemObj.nameHi : itemObj.nameEn} x${qty} (₹${itemCost})

            </span>

          `);

        }

      });



      if (chipElements.length === 0) {

        chipsContainer.innerHTML = `<span style="font-size: 0.85rem; color: var(--text-muted);">${isHindi ? 'अभी कार्ट खाली है।' : 'Cart is empty.'}</span>`;

      } else {

        chipsContainer.innerHTML = chipElements.join('');

      }



      document.getElementById('st-cart-count').textContent = totalItemCount;

      document.getElementById('st-current-total').textContent = `₹${totalCost}`;



      // Update budget progress bar

      const percent = Math.min(100, Math.round((totalCost / gameState.budget) * 100));

      const barFill = document.getElementById('st-budget-bar-fill');

      if (barFill) {

        barFill.style.width = `${percent}%`;

        if (totalCost > gameState.budget) {

          barFill.style.background = 'var(--accent-red)';

          document.getElementById('st-current-total').style.color = 'var(--accent-red)';

        } else {

          barFill.style.background = 'var(--accent-green)';

          document.getElementById('st-current-total').style.color = 'var(--primary)';

        }

      }

    },



    /**

     * Verify checkout cart accuracy

     */

    verifyCheckoutCart() {

      if (gameState.isProcessing) return;



      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      const sirenBanner = document.getElementById('st-siren-banner');



      // Calculate total cart cost

      let totalCost = 0;

      Object.entries(gameState.cart).forEach(([itemId, qty]) => {

        const itemObj = findItemAnywhere(itemId);

        if (itemObj) totalCost += itemObj.price * qty;

      });



      // 1. Check budget limit
      if (totalCost > gameState.budget) {
        gameState.errorsInRound++;
        playSynthAudio('galat');
        sirenBanner.className = 'sart-siren-banner galat-jawabs-banner siren-pulse';

        sirenBanner.innerHTML = `

          <span style="font-size: 1.5rem;">🚨</span>

          <span>${isHindi ? 'बजट से अधिक! (Budget Exceeded!)' : 'BUDGET EXCEEDED!'} - ${isHindi ? `आपका बिल ₹${totalCost} है जो बजट ₹${gameState.budget} से अधिक है!` : `Total ₹${totalCost} exceeds ₹${gameState.budget} budget!`}</span>

        `;

        sirenBanner.classList.remove('hidden');

        Voice.speak(isHindi ? `बजट से अधिक! बिल कम करें।` : `Budget exceeded! Remove some items.`, isHindi ? 'hi-IN' : 'en-US');

        scheduleTimeout(() => sirenBanner.classList.add('hidden'), 2000);

        return;

      }



      // 2. Check item list and quantities accuracy

      let isCorrect = true;

      let missingOrWrongReason = '';



      gameState.targetList.forEach(target => {

        const cartQty = gameState.cart[target.item.id] || 0;

        if (cartQty !== target.qtyRequired) {

          isCorrect = false;

          missingOrWrongReason = isHindi 

            ? `${target.item.nameHi} की मात्रा सही नहीं है (चाहिए: ${target.qtyRequired})` 

            : `Quantity for ${target.item.nameEn} is incorrect (required: ${target.qtyRequired})`;

        }

      });



      // Check if user added extra distractor items

      const targetItemIds = gameState.targetList.map(t => t.item.id);

      Object.keys(gameState.cart).forEach(cartItemId => {

        if (!targetItemIds.includes(cartItemId)) {

          isCorrect = false;

          const extraObj = findItemAnywhere(cartItemId);

          missingOrWrongReason = isHindi 

            ? `${extraObj ? extraObj.nameHi : 'अतिरिक्त सामान'} सूची में नहीं था!` 

            : `${extraObj ? extraObj.nameEn : 'Extra item'} was not on your list!`;

        }

      });



      if (isCorrect) {

        // SAHI JAWAB!

        gameState.isProcessing = true;

        playSynthAudio('sahi');



        sirenBanner.className = 'sart-siren-banner sahi-jawabs-banner';

        sirenBanner.innerHTML = `

          <span style="font-size: 1.5rem;">✅</span>

          <span>${isHindi ? 'सही जवाब! (Sahi Jawab!)' : 'CORRECT PURCHASES!'} - ${isHindi ? 'सभी वस्तुएं और बजट बिल बिल्कुल सही हैं!' : 'All items and total bill match your budget!'}</span>

        `;

        sirenBanner.classList.remove('hidden');



        gameState.maxLevel = Math.max(gameState.maxLevel, gameState.level);

        const duration = new Date() - gameState.levelStartTime;

        const totalItems = gameState.targetList ? gameState.targetList.length : 3;

        const errs = gameState.errorsInRound || 0;

        // A passed checkout is a correct attempt; earlier wrong attempts are recorded as their own trials

        const accuracyPct = Math.max(10, Math.min(100, Math.round(((totalItems - errs) / totalItems) * 100)));

        gameState.trials.push({
          level: gameState.level,
          targetCount: totalItems,
          expectedCost: gameState.expectedTotal,
          actualCost: totalCost,
          budget: gameState.budget,
          errors: errs,
          accuracyPct: accuracyPct,
          correct: (errs === 0),
          duration: duration
        });

        // Auto-save level progress immediately so exiting midway preserves completed levels
        if (onSessionCompleteCallback) {
          onSessionCompleteCallback(gameState.trials, { shoppingTaskMax: gameState.maxLevel });
        }

        Voice.speak(isHindi ? `शाबाश! सही जवाब, चेकआउट सफल हुआ!` : `Great job! Perfect shopping and budget match!`, isHindi ? 'hi-IN' : 'en-US');

        scheduleTimeout(() => {
          sirenBanner.classList.add('hidden');
          this.handleLevelCompleted();
        }, 1500);

      } else {
        // GALAT JAWAB!
        gameState.errorsInRound++;
        playSynthAudio('galat');



        sirenBanner.className = 'sart-siren-banner galat-jawabs-banner siren-pulse';

        sirenBanner.innerHTML = `

          <span style="font-size: 1.5rem;">🚨</span>

          <span>${isHindi ? 'गलत जवाब! (Galat Jawab!)' : 'WRONG SELECTION!'} - ${missingOrWrongReason}</span>

        `;

        sirenBanner.classList.remove('hidden');



        Voice.speak(isHindi ? `गलत जवाब! सूची फिर से याद करें।` : `Wrong selection! Check your shopping list.`, isHindi ? 'hi-IN' : 'en-US');

        scheduleTimeout(() => {

          sirenBanner.classList.add('hidden');

          if (gameState.errorsInRound >= 2) {

            this.showAssistanceDialog(missingOrWrongReason);

          }

        }, 1800);

      }

    },



    /**

     * Show Assistance Dialog when patient forgets items or encounters multiple errors

     */

    showAssistanceDialog(reason = 'peek') {

      const activeScreen = document.getElementById('game-active-screen');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



      let dialogTitle = isHindi ? 'खरीदारी सूची स्मरण सहायता 📋' : 'Shopping List Memory Assistance 📋';

      let dialogSub = isHindi 

        ? 'कोई बात नहीं! आप सामग्री, मात्रा और अपना कुल बजट यहाँ दोबारा देख सकते हैं:' 

        : 'Here is your shopping list again (items, quantities, and budget cap):';



      if (reason !== 'peek') {

        dialogTitle = isHindi ? 'मदद चाहिए? (Memory Hint & Options) 💡' : 'Need Help? (Memory Hint & Options) 💡';

        dialogSub = isHindi 

          ? `गलत जवाब: ${reason}। क्या आप सूची दोबारा देखना चाहते हैं या अगले स्तर पर जाना चाहते हैं?` 

          : `Notice: ${reason}. Would you like to view the shopping list again or move to the next level?`;

      }



      activeScreen.innerHTML = `

        <div class="shopping-assistance-arena" style="max-width: 680px; margin: 0 auto; text-align: center;">

          <div style="background: var(--bg-card); border: 2px solid var(--primary); border-radius: 14px; padding: 1.5rem; box-shadow: var(--shadow-md);">

            <div style="font-size: 3rem; margin-bottom: 0.3rem;">🧠</div>

            <h2 style="color: var(--primary); margin-bottom: 0.4rem;">${dialogTitle}</h2>

            <p style="color: var(--text-secondary); font-weight: 500; margin-bottom: 1.2rem; font-size: 1.05rem;">

              ${dialogSub}

            </p>



            <!-- Target Items Display Grid -->

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 1.5rem;">

              ${gameState.targetList.map((entry) => `

                <div style="background: #f7faf8; border: 2px solid var(--primary-light); border-radius: 10px; padding: 12px; text-align: center;">

                  <div style="font-size: 2.2rem;">${entry.item.icon}</div>

                  <div style="font-weight: 700; font-size: 1.05rem; color: var(--text-primary); margin-top: 4px;">${isHindi ? entry.item.nameHi : entry.item.nameEn}</div>

                  <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding-top: 6px; border-top: 1px dashed var(--border-color);">

                    <span style="background: var(--primary); color: white; padding: 2px 8px; border-radius: 12px; font-weight: bold; font-size: 0.85rem;">Qty: ${entry.qtyRequired}</span>

                    <span style="font-weight: 700; color: var(--secondary);">₹${entry.item.price} / item</span>

                  </div>

                </div>

              `).join('')}

            </div>



            <div style="background: var(--bg-card); padding: 10px 18px; border-radius: 8px; border: 1px solid var(--border-color); display: inline-flex; align-items: center; gap: 15px; margin-bottom: 1.5rem;">

              <span>💵 ${isHindi ? 'अपेक्षित कुल' : 'Est. Total'}: <strong>₹${gameState.expectedTotal}</strong></span>

              <span style="color: var(--text-muted);">|</span>

              <span style="color: var(--accent-green); font-weight: bold;">💰 ${isHindi ? 'कुल बजट' : 'Total Budget'}: ₹${gameState.budget}</span>

            </div>



            <div style="display: flex; flex-direction: column; gap: 10px; max-width: 480px; margin: 0 auto;">

              <button id="btn-st-resume-shop" class="btn btn-primary btn-lg" style="justify-content: center; font-size: 1.1rem;">

                🛒 ${isHindi ? 'खरीदारी जारी रखें (सामान कार्ट में रहेगा)' : 'Resume Shopping (Keep Cart Items)'}

              </button>

              

              <button id="btn-st-skip-level" class="btn btn-secondary btn-lg" style="justify-content: center; font-size: 1.05rem;">

                ⏭️ ${isHindi ? 'अगले स्तर पर जाएं (Skip to Next Level)' : 'Skip to Next Level'} ➔

              </button>

              

              <button id="btn-st-exit-results" class="btn btn-outline" style="justify-content: center;">

                🏁 ${isHindi ? 'परिणाम देखें और समाप्त करें' : 'View Results & Finish Task'}

              </button>

            </div>

          </div>

        </div>

      `;



      const audioPrompt = isHindi 

        ? `खरीदारी की सूची यहाँ है। आप खरीदारी जारी रख सकते हैं या अगले स्तर पर जा सकते हैं।` 

        : `Here is your shopping list. You can resume shopping or move to the next level.`;

      Voice.speak(audioPrompt, isHindi ? 'hi-IN' : 'en-US');



      document.getElementById('btn-st-resume-shop').onclick = () => {

        Voice.cancel();

        this.renderSupermarketScreen();

      };



      document.getElementById('btn-st-skip-level').onclick = () => {

        Voice.cancel();

        this.handleLevelCompleted();

      };



      document.getElementById('btn-st-exit-results').onclick = () => {

        Voice.cancel();

        this.finishSession();

      };

    },



    /**

     * Level finished handler

     */

    handleLevelCompleted() {

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



      let promptTitle = isHindi ? "खरीदारी सफलतापूर्वक संपन्न हुई! 🛍️" : "Shopping Completed! 🛍️";

      let promptBody = isHindi 

        ? `आपने स्तर ${gameState.level} की खरीदारी और बजट गणना पूरी कर ली!`

        : `You completed Level ${gameState.level} shopping within budget!`;



      if (gameState.level < 4) {

        gameState.level++;

        promptBody += isHindi 

          ? ` चलिए अगले स्तर ${gameState.level} की खरीदारी चुनौती पर चलते हैं।`

          : ` Moving on to level ${gameState.level} shopping challenge!`;



        const activeScreen = document.getElementById('game-active-screen');

        activeScreen.innerHTML = `

          <div class="game-sub-screen">

            <div class="results-celebration">🛒</div>

            <h2>${promptTitle}</h2>

            <p style="font-size: 1.25rem; margin: 1rem 0 2rem 0; max-width: 600px;">${promptBody}</p>

            <div class="results-actions">

              <button id="btn-st-finish" class="btn btn-outline">${isHindi ? 'सहेजें और बाहर निकलें' : 'Save & Exit'}</button>

              <button id="btn-st-next" class="btn btn-primary">${isHindi ? 'अगला स्तर ➔' : 'Next Level ➔'}</button>

            </div>

          </div>

        `;



        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');



        document.getElementById('btn-st-next').onclick = () => {

          this.startLevel();
        };



        document.getElementById('btn-st-finish').onclick = () => {

          this.finishSession();
        };



      } else {

        promptBody += isHindi 

          ? ` बधाई हो! आप शॉपिंग और बजट मास्टर बन गए हैं!`

          : ` Congratulations! You mastered all the shopping levels!`;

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

        shoppingTaskMax: gameState.maxLevel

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

          <div class="metric-lbl">${isHindi ? 'खरीदारी दौर पूर्ण' : 'Shopping Tasks Cleared'}</div>

        </div>

      `;



      if (onSessionCompleteCallback) {

        onSessionCompleteCallback(gameState.trials, summary);

      }

    },



    /**

     * Parse vocalized speech to update cart items or checkout

     */

    parseSpeechShoppingItem(transcript) {

      const phrase = transcript.toLowerCase().trim();

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



      // Check for Checkout command

      const checkoutSynonyms = ['checkout', 'check out', 'pay', 'bill', 'bhugtan', 'भुगतान', 'बिल', 'चेकआउट', 'done', 'finish'];

      if (checkoutSynonyms.some(w => phrase.includes(w))) {

        this.verifyCheckoutCart();

        return;

      }



      // Synonyms for shopping items

      const ITEM_MAP = {

        milk: ['milk', 'doodh', 'dudh', 'दूध'],

        bread: ['bread', 'bared', 'roti', 'ब्रेड'],

        apple: ['apple', 'apples', 'seb', 'सेब'],

        banana: ['banana', 'bananas', 'kela', 'kele', 'केले', 'केला'],

        eggs: ['egg', 'eggs', 'anda', 'ande', 'अंडे', 'अंडा'],

        rice: ['rice', 'chawal', 'चावल'],

        butter: ['butter', 'makhan', 'makkhan', 'मक्खन'],

        juice: ['juice', 'jus', 'जूस'],

        cheese: ['cheese', 'chiz', 'चीज'],

        cookies: ['cookie', 'cookies', 'biscuit', 'biscut', 'बिस्कुट'],

        orange: ['orange', 'oranges', 'santra', 'santre', 'संतरे', 'संतरा'],

        tea: ['tea', 'chai', 'chaye', 'चाय'],

        water: ['water', 'pani', 'paani', 'पानी'],

        soap: ['soap', 'sabun', 'साबुन'],

        towel: ['towel', 'tauliya', 'taulya', 'तौलिया']

      };



      // Detect numbers in speech

      let targetQty = 1;

      if (phrase.includes('1') || phrase.includes('one') || phrase.includes('एक')) targetQty = 1;

      else if (phrase.includes('2') || phrase.includes('two') || phrase.includes('दो')) targetQty = 2;

      else if (phrase.includes('3') || phrase.includes('three') || phrase.includes('तीन')) targetQty = 3;

      else if (phrase.includes('4') || phrase.includes('four') || phrase.includes('चार')) targetQty = 4;

      else if (phrase.includes('5') || phrase.includes('five') || phrase.includes('पांच')) targetQty = 5;



      let matchFound = false;



      Object.entries(ITEM_MAP).forEach(([itemId, synonyms]) => {

        if (synonyms.some(s => phrase.includes(s))) {

          matchFound = true;

          const itemObj = findItemAnywhere(itemId);



          if (phrase.includes('remove') || phrase.includes('hatao') || phrase.includes('कम') || phrase.includes('घटाओ')) {

            // Decrement or remove item

            const currentQty = gameState.cart[itemId] || 0;

            const newQty = Math.max(0, currentQty - targetQty);

            if (newQty === 0) delete gameState.cart[itemId];

            else gameState.cart[itemId] = newQty;

          } else {

            // Add or set item quantity

            const currentQty = gameState.cart[itemId] || 0;

            gameState.cart[itemId] = currentQty + targetQty;

          }



          // Update UI DOM

          const qtySpan = document.getElementById(`st-qty-val-${itemId}`);

          if (qtySpan) qtySpan.textContent = gameState.cart[itemId] || 0;
          const minusBtn = document.querySelector(`.st-qty-btn-minus[data-id="${itemId}"]`);
          if (minusBtn) { minusBtn.style.opacity = (gameState.cart[itemId] || 0) > 0 ? '1' : '0.45'; }



          const card = document.getElementById(`st-card-${itemId}`);

          if (card) {

            const hasQty = (gameState.cart[itemId] || 0) > 0;

            card.style.borderColor = hasQty ? 'var(--primary)' : 'var(--border-color)';

            card.classList.toggle('st-card-selected', hasQty); card.style.borderColor = ''; card.style.background = '';

          }



          this.refreshCartDisplay();



          const itemName = isHindi ? itemObj.nameHi : itemObj.nameEn;

          const msg = isHindi 

            ? `${itemName} ${gameState.cart[itemId]} कार्ट में!` 

            : `${itemName} quantity set to ${gameState.cart[itemId]} in cart!`;

          Voice.speak(msg, isHindi ? 'hi-IN' : 'en-US');

        }

      });



      if (!matchFound) {

        const notFoundMsg = isHindi ? "सामान का नाम समझ नहीं आया। फिर से बोलें।" : "Could not identify item. Please try again.";

        Voice.speak(notFoundMsg, isHindi ? 'hi-IN' : 'en-US');

      }

    },



    exitAndSave() {

      this.cleanup();

      const maxLvl = gameState.maxLevel || (gameState.trials.length > 0 ? Math.max(...gameState.trials.map(t => t.level)) : 0);

      const summary = {

        shoppingTaskMax: maxLvl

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

      gameState.isProcessing = false;

      gameState.recognitionActive = false;

    }

  };



  window.MindSpring = window.MindSpring || {};

  window.MindSpring.ShoppingTask = ShoppingTask;



})(window);

