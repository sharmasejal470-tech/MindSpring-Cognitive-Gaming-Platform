/**
 * MindSpring Cognitive Platform - Odd One Out Engine (oddoneout.js)
 * Tests semantic association and categorization using 4 choice options.
 * Supports manual touch controls and Voice Assistant speech matching.
 */

(function (window) {
  'use strict';

  const Voice = window.MindSpring.Voice;

  // 35 Daily Questions across 7 Day-of-Week Categories (5 fresh questions per day)
  const DAILY_QUESTIONS = [
    // 0: Sunday - Flora, Birds & Daily Home
    [
      { id: 'sun_1', category: "Fruits vs Furniture", hiCategory: "फल और फर्नीचर", items: [{ id: "mango", en: "Mango", hi: "आम" }, { id: "apple", en: "Apple", hi: "सेब" }, { id: "banana", en: "Banana", hi: "केला" }], odd: { id: "chair", en: "Chair", hi: "कुर्सी", englishMatch: ['chair', 'kursi'], hindiMatch: ['कुर्सी', 'कुरसी'] } },
      { id: 'sun_2', category: "Birds vs Vehicles", hiCategory: "पक्षी और वाहन", items: [{ id: "parrot", en: "Parrot", hi: "तोता" }, { id: "pigeon", en: "Pigeon", hi: "कबूतर" }, { id: "peacock", en: "Peacock", hi: "मोर" }], odd: { id: "bus", en: "Bus", hi: "बस", englishMatch: ['bus', 'gaadi'], hindiMatch: ['बस'] } },
      { id: 'sun_3', category: "Drinks vs Clothing", hiCategory: "पेय पदार्थ और वस्त्र", items: [{ id: "tea", en: "Tea", hi: "चाय" }, { id: "milk", en: "Milk", hi: "दूध" }, { id: "water", en: "Water", hi: "पानी" }], odd: { id: "shirt", en: "Shirt", hi: "कमीज़", englishMatch: ['shirt', 'kamiz'], hindiMatch: ['कमीज़', 'कमीज'] } },
      { id: 'sun_4', category: "Vegetables vs Stationery", hiCategory: "सब्जियां और लेखन", items: [{ id: "potato", en: "Potato", hi: "आलू" }, { id: "tomato", en: "Tomato", hi: "टमाटर" }, { id: "onion", en: "Onion", hi: "प्याज" }], odd: { id: "pencil", en: "Pencil", hi: "पेंसिल", englishMatch: ['pencil', 'pensil'], hindiMatch: ['पेंसिल', 'पेन्सिल'] } },
      { id: 'sun_5', category: "Flowers vs Animals", hiCategory: "फूल और पशु", items: [{ id: "rose", en: "Rose", hi: "गुलाब" }, { id: "marigold", en: "Marigold", hi: "गेंदा" }, { id: "lotus", en: "Lotus", hi: "कमल" }], odd: { id: "dog", en: "Dog", hi: "कुत्ता", englishMatch: ['dog', 'kutta'], hindiMatch: ['कुत्ता', 'कुता'] } }
    ],
    // 1: Monday - Kitchen, Dairy & Domestic Living
    [
      { id: 'mon_1', category: "Utensils vs Animals", hiCategory: "बर्तन और पशु", items: [{ id: "plate", en: "Plate", hi: "थाली" }, { id: "spoon", en: "Spoon", hi: "चम्मच" }, { id: "cup", en: "Cup", hi: "कप" }], odd: { id: "cat", en: "Cat", hi: "बिल्ली", englishMatch: ['cat', 'billi'], hindiMatch: ['बिल्ली'] } },
      { id: 'mon_2', category: "Dairy vs Electronics", hiCategory: "डेयरी और बिजली उपकरण", items: [{ id: "milk", en: "Milk", hi: "दूध" }, { id: "curd", en: "Curd", hi: "दही" }, { id: "butter", en: "Butter", hi: "मक्खन" }], odd: { id: "tv", en: "Television", hi: "टीवी", englishMatch: ['television', 'tv'], hindiMatch: ['टीवी', 'टेलीविजन'] } },
      { id: 'mon_3', category: "Land Animals vs Water Fish", hiCategory: "पालतू पशु और जलजीव", items: [{ id: "cow", en: "Cow", hi: "गाय" }, { id: "goat", en: "Goat", hi: "बकरी" }, { id: "buffalo", en: "Buffalo", hi: "भैंस" }], odd: { id: "fish", en: "Fish", hi: "मछली", englishMatch: ['fish', 'machli'], hindiMatch: ['मछली'] } },
      { id: 'mon_4', category: "Bedding vs Fruits", hiCategory: "बिस्तर और फल", items: [{ id: "pillow", en: "Pillow", hi: "तकिया" }, { id: "blanket", en: "Blanket", hi: "कंबल" }, { id: "mattress", en: "Mattress", hi: "गद्दे" }], odd: { id: "orange", en: "Orange", hi: "संतरा", englishMatch: ['orange', 'santra'], hindiMatch: ['संतरा'] } },
      { id: 'mon_5', category: "Stationery vs Footwear", hiCategory: "स्टेशनरी और जूते", items: [{ id: "pen", en: "Pen", hi: "कलम" }, { id: "notebook", en: "Notebook", hi: "कॉपी" }, { id: "eraser", en: "Eraser", hi: "रबर" }], odd: { id: "shoes", en: "Shoes", hi: "जूते", englishMatch: ['shoes', 'joota'], hindiMatch: ['जूते', 'जूता'] } }
    ],
    // 2: Tuesday - Farm Vegetables & Transport
    [
      { id: 'tue_1', category: "Vegetables vs Tools", hiCategory: "सब्जियां और औजार", items: [{ id: "cauliflower", en: "Cauliflower", hi: "फूलगोभी" }, { id: "spinach", en: "Spinach", hi: "पालक" }, { id: "peas", en: "Peas", hi: "मटर" }], odd: { id: "hammer", en: "Hammer", hi: "हथौड़ा", englishMatch: ['hammer', 'hathora'], hindiMatch: ['हथौड़ा', 'हथौड़ा'] } },
      { id: 'tue_2', category: "Vehicles vs Animals", hiCategory: "सवारी और पशु", items: [{ id: "car", en: "Car", hi: "कार" }, { id: "bicycle", en: "Bicycle", hi: "साइकिल" }, { id: "motorcycle", en: "Motorcycle", hi: "मोटरसाइकिल" }], odd: { id: "horse", en: "Horse", hi: "घोड़ा", englishMatch: ['horse', 'ghoda'], hindiMatch: ['घोड़ा', 'घोडा'] } },
      { id: 'tue_3', category: "Fruits vs Kitchenware", hiCategory: "फल और रसोई के बर्तन", items: [{ id: "papaya", en: "Papaya", hi: "पपीता" }, { id: "guava", en: "Guava", hi: "अमरूद" }, { id: "watermelon", en: "Watermelon", hi: "तरबूज" }], odd: { id: "pan", en: "Frying Pan", hi: "कड़ाही", englishMatch: ['pan', 'kadai'], hindiMatch: ['कड़ाही', 'कढ़ाई'] } },
      { id: 'tue_4', category: "Clothing vs Sweets", hiCategory: "वस्त्र और मिठाई", items: [{ id: "saree", en: "Saree", hi: "साड़ी" }, { id: "kurta", en: "Kurta", hi: "कुर्ता" }, { id: "shawl", en: "Shawl", hi: "शॉल" }], odd: { id: "jalebi", en: "Jalebi", hi: "जलेबी", englishMatch: ['jalebi'], hindiMatch: ['जलेबी'] } },
      { id: 'tue_5', category: "Lighting vs Tableware", hiCategory: "प्रकाश और बर्तन", items: [{ id: "diya", en: "Diya", hi: "दीया" }, { id: "candle", en: "Candle", hi: "मोमबत्ती" }, { id: "lamp", en: "Lamp", hi: "दीपक" }], odd: { id: "glass", en: "Glass", hi: "गिलास", englishMatch: ['glass', 'gilas'], hindiMatch: ['गिलास'] } }
    ],
    // 3: Wednesday - Music, Water & Nature
    [
      { id: 'wed_1', category: "Musical Instruments vs Fruits", hiCategory: "वाद्य यंत्र और फल", items: [{ id: "flute", en: "Flute", hi: "बांसुरी" }, { id: "tabla", en: "Tabla", hi: "तबला" }, { id: "sitar", en: "Sitar", hi: "सितार" }], odd: { id: "apple", en: "Apple", hi: "सेब", englishMatch: ['apple', 'seb'], hindiMatch: ['सेब'] } },
      { id: 'wed_2', category: "Water Vessels vs Birds", hiCategory: "जल वाहन और पक्षी", items: [{ id: "boat", en: "Boat", hi: "नाव" }, { id: "ship", en: "Ship", hi: "जहाज" }, { id: "canoe", en: "Canoe", hi: "डोंगी" }], odd: { id: "sparrow", en: "Sparrow", hi: "गौरैया", englishMatch: ['sparrow', 'chidiya'], hindiMatch: ['गौरैया', 'चिड़िया'] } },
      { id: 'wed_3', category: "Hot Drinks vs Cold Ice", hiCategory: "गर्म पेय और बर्फ", items: [{ id: "tea", en: "Tea", hi: "चाय" }, { id: "coffee", en: "Coffee", hi: "कॉफी" }, { id: "milk", en: "Warm Milk", hi: "गर्म दूध" }], odd: { id: "ice", en: "Ice Cream", hi: "आइसक्रीम", englishMatch: ['ice cream', 'ice'], hindiMatch: ['आइसक्रीम', 'बर्फ'] } },
      { id: 'wed_4', category: "Trees vs Vehicles", hiCategory: "पेड़-पौधे और वाहन", items: [{ id: "neem", en: "Neem Tree", hi: "नीम" }, { id: "banyan", en: "Banyan Tree", hi: "बरगद" }, { id: "mango_tree", en: "Mango Tree", hi: "आम का पेड़" }], odd: { id: "rickshaw", en: "Auto Rickshaw", hi: "ऑटो", englishMatch: ['rickshaw', 'auto'], hindiMatch: ['ऑटो', 'रिक्शा'] } },
      { id: 'wed_5', category: "Bathroom Care vs Grains", hiCategory: "स्नान सामग्री और अनाज", items: [{ id: "soap", en: "Soap", hi: "साबुन" }, { id: "toothbrush", en: "Toothbrush", hi: "ब्रश" }, { id: "towel", en: "Towel", hi: "तौलिया" }], odd: { id: "rice", en: "Rice", hi: "चावल", englishMatch: ['rice', 'chawal'], hindiMatch: ['चावल'] } }
    ],
    // 4: Thursday - Forest Wildlife & Sweets
    [
      { id: 'thu_1', category: "Wild Animals vs Furniture", hiCategory: "वन्यजीव और फर्नीचर", items: [{ id: "lion", en: "Lion", hi: "शेर" }, { id: "tiger", en: "Tiger", hi: "बाघ" }, { id: "deer", en: "Deer", hi: "हिरण" }], odd: { id: "sofa", en: "Sofa", hi: "सोफा", englishMatch: ['sofa'], hindiMatch: ['सोफा'] } },
      { id: 'thu_2', category: "Two Wheelers vs Books", hiCategory: "दोपहिया वाहन और पुस्तकें", items: [{ id: "scooter", en: "Scooter", hi: "स्कूटर" }, { id: "motorcycle", en: "Motorcycle", hi: "बाइक" }, { id: "bicycle", en: "Bicycle", hi: "साइकिल" }], odd: { id: "book", en: "Book", hi: "किताब", englishMatch: ['book', 'kitab'], hindiMatch: ['किताब', 'पुस्तक'] } },
      { id: 'thu_3', category: "Sweets vs Vegetables", hiCategory: "मिठाई और सब्जी", items: [{ id: "ladoo", en: "Ladoo", hi: "लड्डू" }, { id: "gulab_jamun", en: "Gulab Jamun", hi: "गुलाब जामुन" }, { id: "barfi", en: "Barfi", hi: "बर्फी" }], odd: { id: "brinjal", en: "Brinjal", hi: "बैंगन", englishMatch: ['brinjal', 'baigan'], hindiMatch: ['बैंगन', 'भाटा'] } },
      { id: 'thu_4', category: "Footwear vs Birds", hiCategory: "जूते-चप्पल और पक्षी", items: [{ id: "slippers", en: "Slippers", hi: "चप्पल" }, { id: "sandals", en: "Sandals", hi: "सैंडल" }, { id: "boots", en: "Boots", hi: "बूट" }], odd: { id: "crow", en: "Crow", hi: "कौआ", englishMatch: ['crow', 'kauwa'], hindiMatch: ['कौआ', 'कौवा'] } },
      { id: 'thu_5', category: "Headwear vs Tableware", hiCategory: "पगड़ी/टोपी और बर्तन", items: [{ id: "turban", en: "Turban", hi: "पगड़ी" }, { id: "cap", en: "Cap", hi: "टोपी" }, { id: "hat", en: "Hat", hi: "हैट" }], odd: { id: "bowl", en: "Bowl", hi: "कटोरी", englishMatch: ['bowl', 'katori'], hindiMatch: ['कटोरी', 'कटोरा'] } }
    ],
    // 5: Friday - Air Transport, Spices & Health
    [
      { id: 'fri_1', category: "Air Transport vs Kitchenware", hiCategory: "हवाई यात्रा और रसोई", items: [{ id: "airplane", en: "Airplane", hi: "हवाई जहाज" }, { id: "helicopter", en: "Helicopter", hi: "हेलिकॉप्टर" }, { id: "jet", en: "Jet", hi: "विमान" }], odd: { id: "knife", en: "Knife", hi: "चाकू", englishMatch: ['knife', 'chaku'], hindiMatch: ['चाकू'] } },
      { id: 'fri_2', category: "Spices vs Animals", hiCategory: "मसाले और पशु", items: [{ id: "turmeric", en: "Turmeric", hi: "हल्दी" }, { id: "cumin", en: "Cumin", hi: "जीरा" }, { id: "cardamom", en: "Cardamom", hi: "इलायची" }], odd: { id: "elephant", en: "Elephant", hi: "हाथी", englishMatch: ['elephant', 'hathi'], hindiMatch: ['हाथी'] } },
      { id: 'fri_3', category: "Winter Wear vs Fruits", hiCategory: "सर्दियों के कपड़े और फल", items: [{ id: "sweater", en: "Sweater", hi: "स्वेटर" }, { id: "jacket", en: "Jacket", hi: "जैकेट" }, { id: "shawl", en: "Shawl", hi: "शॉल" }], odd: { id: "grapes", en: "Grapes", hi: "अंगूर", englishMatch: ['grapes', 'angoor'], hindiMatch: ['अंगूर'] } },
      { id: 'fri_4', category: "Reading Materials vs Furniture", hiCategory: "पठन सामग्री और फर्नीचर", items: [{ id: "newspaper", en: "Newspaper", hi: "अखबार" }, { id: "magazine", en: "Magazine", hi: "पत्रिका" }, { id: "book", en: "Novel", hi: "किताब" }], odd: { id: "table", en: "Table", hi: "मेज", englishMatch: ['table', 'mej'], hindiMatch: ['मेज', 'टेबल'] } },
      { id: 'fri_5', category: "Garden Flowers vs Hardware", hiCategory: "सुंदर फूल और औजार", items: [{ id: "sunflower", en: "Sunflower", hi: "सूरजमुखी" }, { id: "jasmine", en: "Jasmine", hi: "चमेली" }, { id: "hibiscus", en: "Hibiscus", hi: "गुड़हल" }], odd: { id: "wrench", en: "Wrench", hi: "पाना/रिंच", englishMatch: ['wrench', 'pan'], hindiMatch: ['पाना', 'रिंच'] } }
    ],
    // 6: Saturday - Celebrations & Festive Rides
    [
      { id: 'sat_1', category: "Festive Sweets vs Hardware", hiCategory: "मिठाई और हार्डवेयर", items: [{ id: "rasgulla", en: "Rasgulla", hi: "रसगुल्ला" }, { id: "kaju_katli", en: "Kaju Katli", hi: "काजू कतली" }, { id: "halwa", en: "Halwa", hi: "हलवा" }], odd: { id: "screwdriver", en: "Screwdriver", hi: "पेचकस", englishMatch: ['screwdriver', 'pechkas'], hindiMatch: ['पेचकस'] } },
      { id: 'sat_2', category: "Railway Transport vs Animals", hiCategory: "रेलवे और पशु", items: [{ id: "train", en: "Train", hi: "ट्रेन" }, { id: "engine", en: "Engine", hi: "रेल इंजन" }, { id: "metro", en: "Metro", hi: "मेट्रो" }], odd: { id: "donkey", en: "Donkey", hi: "गधा", englishMatch: ['donkey', 'gadha'], hindiMatch: ['गधा'] } },
      { id: 'sat_3', category: "Jewelry / Accessories vs Cooking", hiCategory: "गहने और रसोई बेलन", items: [{ id: "watch", en: "Wristwatch", hi: "घड़ी" }, { id: "ring", en: "Ring", hi: "अंगूठी" }, { id: "bangles", en: "Bangles", hi: "चूड़ियां" }], odd: { id: "rolling_pin", en: "Rolling Pin", hi: "बेलन", englishMatch: ['rolling pin', 'belan'], hindiMatch: ['बेलन'] } },
      { id: 'sat_4', category: "Weather/Sky vs Gadgets", hiCategory: "मौसम/आकाश और गैजेट", items: [{ id: "rain", en: "Rain", hi: "बारिश" }, { id: "sun", en: "Sun", hi: "सूरज" }, { id: "cloud", en: "Cloud", hi: "बादल" }], odd: { id: "microwave", en: "Microwave", hi: "ओवन", englishMatch: ['microwave', 'oven'], hindiMatch: ['ओवन', 'माइक्रोवेव'] } },
      { id: 'sat_5', category: "Friendly Pets vs Wild Predators", hiCategory: "पालतू जीव और मगरमच्छ", items: [{ id: "dog", en: "Dog", hi: "कुत्ता" }, { id: "cat", en: "Cat", hi: "बिल्ली" }, { id: "rabbit", en: "Rabbit", hi: "खरगोश" }], odd: { id: "crocodile", en: "Crocodile", hi: "मगरमच्छ", englishMatch: ['crocodile', 'magarmach'], hindiMatch: ['मगरमच्छ'] } }
    ]
  ];

  function getTodayQuestions() {
    const D = window.MindSpring.Daily;
    const pool = D.uniqueBy(DAILY_QUESTIONS.flat(), q => q.id);
    return D.pick(pool, DAILY_QUESTIONS[0].length, 'odd-questions');
  }

  let gameState = {
    roundsPlayed: 0,
    maxRounds: 5,
    currentQuestion: null,
    options: [],            // shuffled list of options (3 standard + 1 odd)
    trials: [],             // trial log objects
    correctCount: 0,
    startTime: null,
    speechLang: 'hi-IN',
    recognitionActive: false,
    tutorialPlaying: false,
    tutorialTimeout: null
  };

  let onSessionCompleteCallback = null;
  let voiceLangToggle = 'hi-IN';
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

  const OddOneOut = {
    /**
     * Initialize engine instructions and handlers
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;

      gameState.roundsPlayed = 0;
      gameState.trials = [];
      gameState.correctCount = 0;
      gameState.recognitionActive = false;
      gameState.tutorialPlaying = false;
      gameState.tutorialTimeout = null;

      voiceLangToggle = 'hi-IN';
      gameState.speechLang = voiceLangToggle;

      // Render Instructions
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');

      instrTitle.textContent = "Odd One Out (अलग पहचानें)";
      instrIcon.textContent = "🔍";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Find the word that does NOT belong to the group.</p>
          <ul>
            <li>You will see 4 words on screen (e.g. Apple, Banana, Orange, Hammer).</li>
            <li>Three belong to the same category, and one is different.</li>
            <li>Tap the odd word (Hammer), or click the microphone and speak its name.</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> उस शब्द को पहचानें जो समूह से अलग है।</p>
          <ul>
            <li>आपको स्क्रीन पर 4 शब्द दिखाई देंगे (उदा. सेब, केला, संतरा, हथौड़ा)।</li>
            <li>तीन शब्द एक ही श्रेणी के हैं, और एक बिल्कुल अलग है।</li>
            <li>जो शब्द अलग है (हथौड़ा) उसे छुएं, या माइक दबाकर उसका नाम बोलें।</li>
          </ul>
        </div>
        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
              <button id="btn-ooo-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>
              <button id="btn-ooo-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-ooo-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playTutorial('hi-IN'); };
      document.getElementById('btn-ooo-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playTutorial('en-US'); };

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.onclick = () => {
        Voice.stopListening();
        Voice.cancel();
        clearTrackedTimers();
        document.getElementById('game-instructions-screen').classList.add('hidden');
        document.getElementById('game-active-screen').classList.remove('hidden');
        this.startRound();
      };
    },

    /**
     * Simulated explain tutorial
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
            <h4>🎥 Semantic Association Explainer (अलग ढूंढें)</h4>
            <span class="tutorial-badge" id="ooo-tut-badge">Step 1/3</span>
          </div>
          <div class="tutorial-main-area">
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="ooo-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍⚕️</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="ooo-tut-status">Loading tutorial...</div>
              </div>
            </div>
            <div class="demo-screen-column">
              <div id="ooo-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 10px; width: 100%; max-width: 280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm); justify-items: center; align-items: center;">
                <div class="ooo-tut-card" id="o-tut-1" style="font-size:0.9rem; padding: 5px; border: 1px solid var(--border-color); border-radius:4px; text-align:center; width:100%;">🍎 Apple / सेब</div>
                <div class="ooo-tut-card" id="o-tut-2" style="font-size:0.9rem; padding: 5px; border: 1px solid var(--border-color); border-radius:4px; text-align:center; width:100%;">🍌 Banana / केला</div>
                <div class="ooo-tut-card" id="o-tut-3" style="font-size:0.9rem; padding: 5px; border: 1px solid var(--border-color); border-radius:4px; text-align:center; width:100%;">🍊 Orange / संतरा</div>
                <div class="ooo-tut-card" id="o-tut-4" style="font-size:0.9rem; padding: 5px; border: 1px solid var(--border-color); border-radius:4px; text-align:center; width:100%;">🔨 Hammer / हथौड़ा</div>
              </div>
            </div>
          </div>
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="ooo-tut-progress-bar">
              <div class="player-progress-fill" id="ooo-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-ooo-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-ooo-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <button id="btn-ooo-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>
            </div>
          </div>
        </div>
      `;

      const steps = {
        'hi-IN': [
          { text: "नमस्ते! यहाँ चार शब्द हैं: सेब, केला, संतरा और हथौड़ा।", act: () => {}, speak: "नमस्ते! यहाँ चार शब्द हैं: सेब, केला, संतरा और हथौड़ा।" },
          { text: "सेब, केला और संतरा तो फल हैं। हथौड़ा एक औजार है, इसलिए यह अलग है।", act: () => { const el = document.getElementById('o-tut-4'); if (el) el.style.borderColor = 'var(--accent-orange)'; }, speak: "सेब, केला और संतरा तो फल हैं। हथौड़ा एक औजार है, इसलिए यह अलग है।" },
          { text: "हम हथौड़े पर क्लिक करते हैं या माइक दबाकर बोलते हैं हथौड़ा। बिल्कुल सही! अब खेल शुरू करें।", act: () => { const el = document.getElementById('o-tut-4'); if (el) { el.style.background = 'var(--accent-green)'; el.style.color = 'white'; } }, speak: "हम हथौड़े पर क्लिक करते हैं या माइक दबाकर बोलते हैं हथौड़ा। बिल्कुल सही! अब खेल शुरू करें।" }
        ],
        'en-US': [
          { text: "Hello! Here are four words: Apple, Banana, Orange, and Hammer.", act: () => {}, speak: "Hello! Here are four words: Apple, Banana, Orange, and Hammer." },
          { text: "Apple, Banana, and Orange are fruits. A Hammer is a tool, so it is the odd one.", act: () => { const el = document.getElementById('o-tut-4'); if (el) el.style.borderColor = 'var(--accent-orange)'; }, speak: "Apple, Banana, and Orange are fruits. A Hammer is a tool, so it is the odd one." },
          { text: "We click on Hammer or speak 'Hammer' in the microphone. Correct! Let's start the activity.", act: () => { const el = document.getElementById('o-tut-4'); if (el) { el.style.background = 'var(--accent-green)'; el.style.color = 'white'; } }, speak: "We click on Hammer or speak Hammer in the microphone. Correct! Let's start the activity." }
        ]
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-ooo-tut-play');
          const avatarEl = document.getElementById('ooo-avatar-wrapper');
          const statusEl = document.getElementById('ooo-tut-status');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) statusEl.textContent = tState.lang === 'hi-IN' 
            ? "डेमो समाप्त! ऊपर दिए बटन से खेल शुरू करें।" 
            : "Demo finished! Tap Start Activity above to begin.";
          if (startBtn) startBtn.disabled = false;
          return;
        }

        const step = activeSteps[tState.currentStep];
        const badgeEl = document.getElementById('ooo-tut-badge');
        const fillEl = document.getElementById('ooo-tut-progress-fill');
        const statusEl = document.getElementById('ooo-tut-status');
        if (!badgeEl || !fillEl || !statusEl) return;
        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';
        statusEl.textContent = step.text;
        step.act();

        const avatar = document.getElementById('ooo-avatar-wrapper');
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

      document.getElementById('btn-ooo-tut-play').onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          document.getElementById('btn-ooo-tut-play').textContent = "▶️ Play";
          clearTrackedTimers();
          Voice.cancel();
        } else {
          tState.isPlaying = true;
          document.getElementById('btn-ooo-tut-play').textContent = "⏸️ Pause";
          runStep();
        }
      };

      document.getElementById('btn-ooo-tut-restart').onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        document.getElementById('o-tut-4').style.background = 'white';
        document.getElementById('o-tut-4').style.color = 'var(--text-primary)';
        document.getElementById('o-tut-4').style.borderColor = 'var(--border-color)';
        tState.currentStep = 0;
        tState.isPlaying = true;
        document.getElementById('btn-ooo-tut-play').textContent = "⏸️ Pause";
        runStep();
      };

      const langBtn = document.getElementById('btn-ooo-tut-lang');
      langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
      langBtn.onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        tState.lang = tState.lang === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = tState.lang === 'hi-IN' ? "🌐 English" : "🌐 हिंदी";
        document.getElementById('o-tut-4').style.background = 'white';
        document.getElementById('o-tut-4').style.color = 'var(--text-primary)';
        document.getElementById('o-tut-4').style.borderColor = 'var(--border-color)';
        tState.currentStep = 0;
        tState.isPlaying = true;
        runStep();
      };

      runStep();
    },

    /**
     * Start a gameplay round with Daily Dynamic Questions
     */
    startRound() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      // Pick a random question from today's daily question pool that was not used in trials
      const todayPool = getTodayQuestions();
      const unusedQuestions = todayPool.filter(q => !gameState.trials.some(t => t.questionId === q.id));
      const qPool = unusedQuestions.length > 0 ? unusedQuestions : todayPool;
      const question = qPool[Math.floor(Math.random() * qPool.length)];
      
      gameState.currentQuestion = question;
      gameState.roundsPlayed++;

      // Options assembly: 3 normal + 1 odd
      const items = question.items.map(item => ({ ...item, isOdd: false }));
      const oddItem = { ...question.odd, isOdd: true };
      
      gameState.options = [...items, oddItem].sort(() => 0.5 - Math.random());
      gameState.recognitionActive = false;
      gameState.startTime = new Date();

      this.renderRoundUI();

      // Read question and options via Text-to-Speech
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const promptSpeech = isHindi 
        ? "इनमें से कौन सा अलग है?" 
        : "Which one is different?";
      
      const optionsText = gameState.options.map(o => isHindi ? o.hi : o.en).join(', ');
      
      Voice.speak(`${promptSpeech} ${optionsText}`, isHindi ? 'hi-IN' : 'en-US');
    },

    /**
     * Renders gameplay layout
     */
    renderRoundUI() {
      const activeScreen = document.getElementById('game-active-screen');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const catText = isHindi ? (gameState.currentQuestion.hiCategory || gameState.currentQuestion.category) : gameState.currentQuestion.category;

      activeScreen.innerHTML = `
        <div class="oddoneout-arena">
          <!-- Daily Category Banner -->
          <div style="background: linear-gradient(135deg, rgba(16,185,129,0.12), rgba(14,165,233,0.12)); border: 1px solid var(--secondary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--secondary); display: flex; align-items: center; justify-content: center; gap: 8px;">
            <span>📅</span>
            <span>${catText} · ${isHindi ? 'दैनिक स्तर ' + gameState.roundsPlayed : 'Daily Level ' + gameState.roundsPlayed}</span>
          </div>

          <div class="hanoi-stats-bar" style="max-width: 600px; margin-bottom: 1.5rem;">
            <span>${isHindi ? 'राउंड' : 'Round'}: ${gameState.roundsPlayed} ${isHindi ? '5 में से' : 'of 5'}</span>
            <span>${isHindi ? 'सटीकता' : 'Accuracy'}: ${gameState.roundsPlayed > 1 ? Math.round((gameState.correctCount / (gameState.roundsPlayed - 1)) * 100) : 0}%</span>
          </div>

          <div class="digitspan-feedback-text" id="ooo-feedback" style="color: var(--secondary); font-weight:700;">
            ${isHindi ? 'समूह से अलग विकल्प चुनें:' : 'Select the word that is different:'}
          </div>

          <!-- Options Buttons Grid -->
          <div class="ooo-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 2.5rem auto; width:100%; max-width: 500px; padding: 10px;">
            ${gameState.options.map((option, index) => `
              <button class="btn btn-outline ooo-opt-btn" id="ooo-btn-${index}" style="height: 100px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap: 4px; border-radius: 8px; border: 2px solid var(--border-color); font-size:1.15rem;">
                <strong style="color:var(--primary); font-size:1.25rem;">${option.en}</strong>
                <span style="color:var(--text-secondary); font-size:1.15rem; font-weight:600;">${option.hi}</span>
              </button>
            `).join('')}
          </div>

          <!-- Speech mic control -->
          <div style="margin-bottom: 1.5rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">
            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
            <button id="btn-ooo-toggle-lang" class="btn btn-outline btn-sm" style="min-height:32px; padding: 0.2rem 0.6rem;">
              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}
            </button>
          </div>

          <div class="mr-voice-section card" style="width: 100%; max-width: 320px; padding: 1rem; text-align: center; margin: 0 auto 1.5rem auto; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 10px;">
            <button id="btn-ooo-mic" class="mic-pulse-btn" style="width: 60px; height: 60px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.8rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.3s ease;">
              🎙️
            </button>
            <div id="ooo-speech-status" style="font-size:0.9rem; font-weight: 600; color: var(--text-secondary);">${isHindi ? 'आवाज़ सहायक तैयार' : 'Voice Assistant ready'}</div>
          </div>
        </div>
      `;

      // Bind button taps
      gameState.options.forEach((option, index) => {
        document.getElementById(`ooo-btn-${index}`).onclick = () => {
          this.submitResponse(option.isOdd, index);
        };
      });

      // Bind Mic and Toggle Lang
      const micBtn = document.getElementById('btn-ooo-mic');
      const micStatus = document.getElementById('ooo-speech-status');
      const langBtn = document.getElementById('btn-ooo-toggle-lang');

      langBtn.onclick = () => {
        voiceLangToggle = voiceLangToggle === 'hi-IN' ? 'en-US' : 'hi-IN';
        langBtn.textContent = voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English';
        gameState.speechLang = voiceLangToggle;
        Voice.stopListening();
        micBtn.style.background = 'var(--secondary)';
        micBtn.classList.remove('mic-listening-pulse');
        micStatus.textContent = isHindi ? 'आवाज़ इनपुट तैयार' : 'Voice input ready';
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
              this.parseSpeechAnswer(result);
            },
            (state, statusMsg) => {
              micStatus.textContent = statusMsg;
              if (state === 'listening') {
                micStatus.style.color = 'var(--accent-red)';
              } else if (state === 'processing') {
                micStatus.style.color = 'var(--accent-orange)';
              } else if (state === 'error' || state === 'done') {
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
     * Map voice transcript to checking choices
     */
    parseSpeechAnswer(transcript) {
      const phrase = transcript.toLowerCase();
      let matchedIndex = -1;

      // Check transcript matching options
      gameState.options.forEach((opt, idx) => {
        if (opt.isOdd) {
          const matchers = [...(opt.englishMatch || []), ...(opt.hindiMatch || []), opt.en.toLowerCase(), opt.hi.toLowerCase()];
          if (matchers.some(word => phrase.includes(word))) {
            matchedIndex = idx;
          }
        } else {
          const matchers = [opt.en.toLowerCase(), opt.hi.toLowerCase()];
          if (matchers.some(word => phrase.includes(word))) {
            matchedIndex = idx;
          }
        }
      });

      if (matchedIndex !== -1) {
        const option = gameState.options[matchedIndex];
        this.submitResponse(option.isOdd, matchedIndex);
      } else {
        const micStatus = document.getElementById('ooo-speech-status');
        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
        micStatus.textContent = isHindi ? `सुनाई दिया: "${transcript}" (कोई मेल नहीं)` : `Heard: "${transcript}" (No match)`;
        micStatus.style.color = 'var(--accent-orange)';
      }
    },

    /**
     * Submit selected option
     */
    submitResponse(isCorrect, index) {
      if (!isSessionActive) return;
      Voice.stopListening();
      const duration = new Date() - gameState.startTime;

      // Lock buttons
      document.querySelectorAll('.ooo-opt-btn').forEach(btn => btn.disabled = true);

      // UI Indicators
      const selectedBtn = document.getElementById(`ooo-btn-${index}`);
      const feedbackEl = document.getElementById('ooo-feedback');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      let voicePrompt = "";
      if (isCorrect) {
        gameState.correctCount++;
        if (selectedBtn) {
          selectedBtn.style.background = 'var(--accent-green)';
          selectedBtn.style.color = 'white';
          selectedBtn.style.borderColor = 'var(--accent-green)';
        }
        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "बिल्कुल सही! बहुत बढ़िया।" : "Correct response! Well done.";
          feedbackEl.style.color = "var(--accent-green)";
        }
        voicePrompt = isHindi ? "बिल्कुल सही!" : "Correct!";
      } else {
        if (selectedBtn) {
          selectedBtn.style.background = 'var(--accent-red)';
          selectedBtn.style.color = 'white';
          selectedBtn.style.borderColor = 'var(--accent-red)';
        }
        
        // Highlight correct odd button in green
        const oddIdx = gameState.options.findIndex(opt => opt.isOdd);
        const oddBtn = document.getElementById(`ooo-btn-${oddIdx}`);
        if (oddBtn) {
          oddBtn.style.borderColor = 'var(--accent-green)';
          oddBtn.style.borderWidth = '3px';
        }

        if (feedbackEl) {
          feedbackEl.textContent = isHindi ? "गलत जवाब।" : "Incorrect response.";
          feedbackEl.style.color = "var(--accent-red)";
        }
        voicePrompt = isHindi ? "गलत जवाब।" : "Incorrect.";
      }

      // Save trial log
      gameState.trials.push({
        level: gameState.roundsPlayed,
        questionId: gameState.currentQuestion.id,
        category: gameState.currentQuestion.category,
        options: gameState.options.map(o => o.en).join(';'),
        selection: gameState.options[index].en,
        correct: isCorrect,
        duration: duration
      });

      // Auto-save round progress immediately
      const curAcc = (gameState.correctCount / Math.max(gameState.roundsPlayed, 1)) * 100;
      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, {
          oddoneoutAccuracy: curAcc,
          oddoneoutCorrectCount: gameState.correctCount,
          oddoneoutMax: gameState.roundsPlayed
        });
      }

      Voice.speak(voicePrompt, voiceLangToggle);

      scheduleTimeout(() => {
        if (gameState.roundsPlayed < gameState.maxRounds) {
          this.startRound();
        } else {
          this.finishSession();
        }
      }, 1500);
    },

    /**
     * Finish game and save details
     */
    finishSession() {
      this.cleanup();
      const accuracy = (gameState.correctCount / gameState.maxRounds) * 100;
      
      const summary = {
        oddoneoutAccuracy: accuracy,
        oddoneoutCorrectCount: gameState.correctCount,
        oddoneoutMax: gameState.maxRounds
      };

      document.getElementById('game-active-screen').classList.add('hidden');
      const resultsScreen = document.getElementById('game-results-screen');
      resultsScreen.classList.remove('hidden');

      const statsContainer = document.getElementById('results-stats-container');
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      statsContainer.innerHTML = `
        <div class="result-metric">
          <div class="metric-val">${accuracy.toFixed(0)}%</div>
          <div class="metric-lbl">${isHindi ? 'सटीकता' : 'Total Accuracy'}</div>
        </div>
        <div class="result-metric">
          <div class="metric-val">${gameState.correctCount} / ${gameState.maxRounds}</div>
          <div class="metric-lbl">${isHindi ? 'सही उत्तर' : 'Correct Answers'}</div>
        </div>
      `;

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(gameState.trials, summary);
      }
    },

    exitAndSave() {
      this.cleanup();
      const curAcc = gameState.roundsPlayed > 0 ? (gameState.correctCount / gameState.roundsPlayed) * 100 : 0;
      const summary = {
        oddoneoutAccuracy: curAcc,
        oddoneoutCorrectCount: gameState.correctCount,
        oddoneoutMax: gameState.roundsPlayed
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
      gameState.recognitionActive = false;
    }
  };

  window.MindSpring = window.MindSpring || {};
  window.MindSpring.OddOneOut = OddOneOut;

})(window);
