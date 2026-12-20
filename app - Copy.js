/**



 * MindSpring Cognitive Platform - Application Controller & Dashboard (app.js)



 * Coordinates page navigation, subject registration, gameplay triggers, and data analytics dashboard.



 */







(function (window) {



  'use strict';







  // Imports



  const DigitSpan = window.MindSpring.DigitSpan;



  const MemoryRecall = window.MindSpring.MemoryRecall;



  const SpatialSpan = window.MindSpring.SpatialSpan;



  const CardMatch = window.MindSpring.CardMatch;



  const OddOneOut = window.MindSpring.OddOneOut;



  const SoundRecall = window.MindSpring.SoundRecall;



  const CookingGame = window.MindSpring.CookingGame;



  const ShoppingTask = window.MindSpring.ShoppingTask;



  const TablePrepTask = window.MindSpring.TablePrepTask;



  window.MindSpring = window.MindSpring || {};

  window.MindSpring.navigateToView = navigateToView;



  const GridPuzzle = window.MindSpring.GridPuzzle;



  const Music = window.MindSpring.Music;



  const Database = window.MindSpring.Database;

  function elVal(id) {
    const el = document.getElementById(id);
    return el && el.value !== undefined && el.value !== null ? String(el.value) : '';
  }

  function elFocus(id) {
    const el = document.getElementById(id);
    if (el && typeof el.focus === 'function') el.focus();
  }







  // Active session variables



  let currentSubject = null;



  let activeSessionId = null;



  let activeGame = null;



  let currentLang = 'hi-IN'; // default is Hindi (Bilaspur/H.P. localization)



  let currentTheme = 'light';



  let isMusicPlaying = false;







  // App views mapping



  const VIEWS = {



    REGISTRATION: 'view-registration',



    HOME: 'view-home',



    GAMEPLAY: 'view-gameplay',



    DASHBOARD: 'view-dashboard',



    VOICE: 'view-voice'



  };







  const TRANSLATIONS = {



    'en-US': {



      'header-title': 'MindSpring',



      'nav-games': 'Games',



      'nav-dashboard': 'Dashboard',



      'active-subject': 'Active Patient:',



      'change-btn': 'Change',



      'welcome-title': 'Welcome to MindSpring',



      'welcome-desc': 'A cognitive gaming and assessment platform designed for memory assistance and tracking. To begin, please enter the session details below.',



      'reg-title': 'Patient Registration',



      'lbl-sub-id': 'Patient Full Name',



      'sub-id-hint': 'Enter the patient\'s full name.',



      'lbl-age': 'Age (Years)',



      'lbl-gender': 'Gender',



      'opt-select-gender': 'Select Gender',



      'opt-female': 'Female',



      'opt-male': 'Male',



      'opt-nonbinary': 'Non-binary',



      'opt-prefer-not-say': 'Prefer not to say',



      'lbl-notes': 'Session / Clinical Notes (Optional)',



      'btn-register': 'Start Session',



      'menu-title': 'Cognitive Activities',



      'menu-desc': 'Select a task below. Each activity adapts difficulty based on performance and logs metrics for analysis.',



      'game-ds-title': 'Digit Span',



      'game-ds-desc': 'Short-term and working memory. Recall digit sequences in forward or backward order.',



      'game-mr-title': 'Memory Recall Game',



      'game-mr-desc': 'Test visual memory and item recall. Remember simple objects and speak or touch them to answer.',



      'game-ss-title': 'Spatial Memory Span',



      'game-ss-desc': 'Visuospatial working memory. Watch the pattern of flashing blocks and reproduce it exactly.',



      'btn-exit-menu': 'Exit Game',



      'task-btn': 'Play Task',



      'music-on': 'Music ON',



      'music-off': 'Music OFF',



      'badge-inhibition': 'Inhibition Control',



      'badge-adaptivespeed': 'Adaptive Speed',



      'badge-workingmemory': 'Working Memory',



      'badge-adaptivelength': 'Adaptive Length',



      'badge-shortmemory': 'Short Term Memory',



      'badge-voice': 'Voice Assistant',



      'badge-spatial': 'Visuospatial Span',



      'badge-corsi': 'Corsi Blocks',



      'game-cm-title': 'Card Match',



      'game-cm-desc': 'Test visual matching and memory. Flip cards two by two to find all the matching pairs.',



      'game-ooo-title': 'Odd One Out',



      'game-ooo-desc': 'Test semantic association and logical categories. Choose the item that does not fit the group.',



      'game-sr-title': 'Sound Recall',



      'game-sr-desc': 'Test auditory memory span. Listen to synthesized acoustic sequences and recall them in order.',



      'game-cg-title': 'Cooking Recipe Master',



      'game-cg-desc': 'Test procedural culinary memory and recipe planning. Remember ingredients and step-by-step cooking order.',



      'game-st-title': 'Shopping Task',



      'game-st-desc': 'Virtual supermarket shopping. Remember items, quantities, and calculate total cost within budget.',



      'game-tpt-title': 'Table Preparation Task',



      'game-tpt-desc': 'Set dining table for guests. Arrange plates, glasses, and cutlery in correct spatial positions.',



      'badge-visuomotor': 'Visual Recall',



      'badge-adaptivegrid': 'Adaptive Grid',



      'badge-semantic': 'Categorization',



      'badge-auditory': 'Auditory Span',



      'badge-synthesis': 'Audio Synth',



      'badge-procedural': 'Procedural Memory',



      'badge-adaptivelevel': 'Adaptive Recipes',



      'badge-budgetmath': 'Memory & Calculation',



      'badge-budget': 'Budget Math',



      'badge-visuospatial': 'Visuospatial Setup',



      'badge-executive': 'Executive Planning',



      'game-gp-title': 'Grid Jigsaw Puzzle',



      'game-gp-desc': 'Visuospatial reasoning and fine motor coordination. Reconstruct pictures by fitting interlocking jigsaw puzzle pieces into the grid.',



      'badge-jigsaw': 'Jigsaw Matching',



      'badge-interlocking': 'Interlocking Pieces'



    },



    'hi-IN': {



      'header-title': 'माइंडस्प्रिंग (MindSpring)',



      'nav-games': 'खेल (Games)',



      'nav-dashboard': 'डैशबोर्ड (Dashboard)',



      'active-subject': 'सक्रिय रोगी (Active Patient):',



      'change-btn': 'बदलें (Change)',



      'welcome-title': 'माइंडस्प्रिंग में आपका स्वागत है',



      'welcome-desc': 'याददाश्त सहायता और ट्रैकिंग के लिए डिज़ाइन किया गया एक संज्ञानात्मक खेल और मूल्यांकन मंच। शुरू करने के लिए, कृपया नीचे विवरण दर्ज करें।',



      'reg-title': 'रोगी पंजीकरण (Patient Registration)',



      'lbl-sub-id': 'रोगी का पूरा नाम (Patient Full Name)',



      'sub-id-hint': 'रोगी का पूरा नाम दर्ज करें।',



      'lbl-age': 'उम्र (वर्षों में)',



      'lbl-gender': 'लिंग (Gender)',



      'opt-select-gender': 'लिंग चुनें',



      'opt-female': 'महिला (Female)',



      'opt-male': 'पुरुष (Male)',



      'opt-nonbinary': 'अन्य (Non-binary)',



      'opt-prefer-not-say': 'बताना नहीं चाहते',



      'lbl-notes': 'सत्र / क्लिनिकल नोट्स (वैकल्पिक)',



      'btn-register': 'सत्र शुरू करें',



      'menu-title': 'संज्ञानात्मक गतिविधियाँ',



      'menu-desc': 'नीचे से कोई खेल चुनें। प्रत्येक गतिविधि प्रदर्शन के आधार पर कठिनाई को अनुकूलित करती है और विश्लेषण के लिए डेटा दर्ज करती है।',



      'game-ds-title': 'अंक स्मरण क्षमता (Digit Span)',



      'game-ds-desc': 'अल्पकालिक स्मृति। सीधे (Forward) या उल्टे (Backward) क्रम में अंक अनुक्रम याद करें।',



      'game-mr-title': 'स्मरण शक्ति परीक्षण (Memory Recall)',



      'game-mr-desc': 'दृश्य स्मृति और वस्तु स्मरण का परीक्षण। सरल वस्तुओं को याद रखें और उत्तर देने के लिए बोलें या स्पर्श करें।',



      'game-ss-title': 'स्थानिक स्मृति क्षमता (Spatial Span)',



      'game-ss-desc': 'स्थानिक स्मृति क्षमता। चमकते ब्लॉकों के पैटर्न को देखें और उसे हुबहू दोहराएं।',



      'btn-exit-menu': 'खेल छोड़ें (Exit)',



      'task-btn': 'शुरू करें (Play)',



      'music-on': 'संगीत चालू (ON)',



      'music-off': 'संगीत बंद (OFF)',



      'badge-inhibition': 'आत्म-नियंत्रण (Inhibition)',



      'badge-adaptivespeed': 'अनुकूलनीय गति (Adaptive)',



      'badge-workingmemory': 'कार्यशील स्मृति (Working Memory)',



      'badge-adaptivelength': 'अनुकूलनीय लंबाई',



      'badge-shortmemory': 'अल्पकालिक स्मृति',



      'badge-voice': 'आवाज़ सहायक (Voice)',



      'badge-spatial': 'स्थानिक स्मृति क्षमता',



      'badge-corsi': 'कोर्सी ब्लॉक (Corsi)',



      'game-cm-title': 'कार्ड मिलान (Card Match)',



      'game-cm-desc': 'दृश्य मिलान और स्मृति का परीक्षण करें। कार्ड्स को एक-एक करके पलटें और समान जोड़ियां ढूंढें।',



      'game-ooo-title': 'विषम पहचान (Odd One Out)',



      'game-ooo-desc': 'तार्किक श्रेणियों का परीक्षण करें। वह विकल्प चुनें जो समूह से मेल नहीं खाता है।',



      'game-sr-title': 'ध्वनि स्मरण (Sound Recall)',



      'game-sr-desc': 'श्रवण स्मृति क्षमता का परीक्षण। प्रोग्राम-जनित ध्वनियों के क्रम को सुनें और दोहराएं।',



      'game-cg-title': 'रसोई घर - रेसिपी मास्टर (Cooking Recipe)',



      'game-cg-desc': 'रेसिपी और सामग्री का क्रम याद रखें और कदम-दर-कदम खाना पकाएं।',



      'game-st-title': 'वर्चुअल शॉपिंग (Shopping Task)',



      'game-st-desc': 'किराने की सूची और मात्रा याद रखें और बजट के भीतर सामान खरीदें।',



      'game-tpt-title': 'टेबल तैयारी (Table Prep Task)',



      'game-tpt-desc': 'भोजन के लिए टेबल सेट करें। बर्तन और कांटे/चम्मच सही स्थान पर रखें।',



      'badge-visuomotor': 'दृश्य स्मरण (Visual)',



      'badge-adaptivegrid': 'अनुकूलनीय ग्रिड',



      'badge-semantic': 'श्रेणी वर्गीकरण',



      'badge-auditory': 'श्रवण स्मृति (Auditory)',



      'badge-synthesis': 'ध्वनि जनरेटर',



      'badge-procedural': 'प्रक्रियात्मक स्मृति (Procedural)',



      'badge-adaptivelevel': 'अनुकूलनीय रेसिपी',



      'badge-budgetmath': 'स्मृति और गणित (Calculation)',



      'badge-budget': 'बजट योजना',



      'badge-visuospatial': 'स्थानिक व्यवस्था (Visuospatial)',



      'badge-executive': 'कार्यकारी योजना',



      'game-gp-title': 'ग्रिड जिग्सॉ पहेली (Grid Puzzle)',



      'game-gp-desc': 'दृश्य-स्थानिक तर्क और स्मरण शक्ति। चित्र के टुकड़ों (जिग्सॉ पीस) को ग्रिड के सही खानों में जोड़कर पूरा चित्र बनाएं।',



      'badge-jigsaw': 'जिग्सॉ मिलान',



      'badge-interlocking': 'आपसी जुड़ाव टुकड़े'



    }



  };







  function updateLanguageGlobal(lang) {



    currentLang = lang;



    localStorage.setItem('mindspring-lang', lang);







    // Update all elements with data-translate attribute



    document.querySelectorAll('[data-translate]').forEach(el => {



      const key = el.getAttribute('data-translate');



      if (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) {



        el.textContent = TRANSLATIONS[lang][key];



      }



    });







    // Update placeholders



    const subIdInput = document.getElementById('reg-subject-id');



    const ageInput = document.getElementById('reg-age');



    const notesInput = document.getElementById('reg-notes');







    if (subIdInput) {



      subIdInput.placeholder = lang === 'hi-IN' ? 'उदा. संतोष शर्मा' : 'e.g. Grandma Santosh';



    }



    if (ageInput) {



      ageInput.placeholder = lang === 'hi-IN' ? 'उदा. 74' : 'e.g. 74';



    }



    if (notesInput) {



      notesInput.placeholder = lang === 'hi-IN'



        ? 'परीक्षण की स्थिति, बेसलाइन अवलोकन आदि के बारे में विवरण दर्ज करें।'



        : 'Enter details about testing condition, observations, etc.';



    }







    // Update language choice buttons active state



    const btnHi = document.getElementById('btn-lang-hi');



    const btnEn = document.getElementById('btn-lang-en');



    if (btnHi && btnEn) {



      if (lang === 'hi-IN') {



        btnHi.classList.add('active');



        btnEn.classList.remove('active');



      } else {



        btnEn.classList.add('active');



        btnHi.classList.remove('active');



      }



    }







    // Also update music labels



    const musicLabel = document.getElementById('lbl-toggle-music');



    if (musicLabel) {



      if (isMusicPlaying) {



        musicLabel.textContent = lang === 'hi-IN' ? 'संगीत चालू (ON)' : 'Music ON';



      } else {



        musicLabel.textContent = lang === 'hi-IN' ? 'संगीत बंद (OFF)' : 'Music OFF';



      }



    }







    // Update Feedback Voice Assistant elements if present



    const feedbackBubble = document.getElementById('feedback-mascot-speech-bubble');



    if (feedbackBubble) {



      feedbackBubble.textContent = lang === 'hi-IN'



        ? '"नमस्ते! मैं आपकी प्रतिक्रिया दर्ज करने के लिए यहाँ हूँ। नीचे किसी सुझाव पर टैप करें या बोलकर बताएं!"'



        : '"Hello! I am here to help you share your thoughts. Tap any quick review chip below or speak your feedback!"';



    }



    const dictateLabel = document.getElementById('btn-dictate-label');



    if (dictateLabel) {



      dictateLabel.textContent = lang === 'hi-IN' ? 'बोलकर सुझाव दें (Tap to Speak)' : 'Tap to Speak Feedback';



    }







    // Refresh Daily Orientation Widget & Daily Level Cards in real-time



    renderDailyOrientationWidget();



    updateDailyLevelCards(lang);







    // If an active game instruction screen is open, re-initialize game to translate in-game hints



    const instrScreen = document.getElementById('game-instructions-screen');



    if (activeGame && instrScreen && !instrScreen.classList.contains('hidden')) {



      launchGame(activeGame);



    }



  }







  function initGlobalControls() {



    // 1. Language Dual Selector Setup



    const btnHi = document.getElementById('btn-lang-hi');



    const btnEn = document.getElementById('btn-lang-en');



    const savedLang = localStorage.getItem('mindspring-lang') || 'hi-IN';



    updateLanguageGlobal(savedLang);







    if (btnHi) {



      btnHi.onclick = () => updateLanguageGlobal('hi-IN');



    }



    if (btnEn) {



      btnEn.onclick = () => updateLanguageGlobal('en-US');



    }







    // 2. Theme Toggle



    const themeBtn = document.getElementById('btn-toggle-theme');



    const savedTheme = localStorage.getItem('mindspring-theme') || 'light';



    currentTheme = savedTheme;



    if (currentTheme === 'dark') {



      document.body.classList.add('dark-theme');



      themeBtn.textContent = '☀️';



    } else {



      document.body.classList.remove('dark-theme');



      themeBtn.textContent = '🌙';



    }







    themeBtn.onclick = () => {



      currentTheme = currentTheme === 'light' ? 'dark' : 'light';



      localStorage.setItem('mindspring-theme', currentTheme);



      if (currentTheme === 'dark') {



        document.body.classList.add('dark-theme');



        themeBtn.textContent = '☀️';



      } else {



        document.body.classList.remove('dark-theme');



        themeBtn.textContent = '🌙';



      }



    };







    // 3. Music Toggle



    const musicBtn = document.getElementById('btn-toggle-music');



    const musicLabel = document.getElementById('lbl-toggle-music');







    if (musicBtn) {



      musicBtn.onclick = async () => {



        const isNowPlaying = await Music.toggle();



        isMusicPlaying = isNowPlaying;



        if (isNowPlaying) {



          musicLabel.textContent = currentLang === 'hi-IN' ? 'संगीत चालू (ON)' : 'Music ON';



          musicBtn.style.background = 'var(--secondary)';



          musicBtn.style.color = 'white';



        } else {



          musicLabel.textContent = currentLang === 'hi-IN' ? 'संगीत बंद (OFF)' : 'Music OFF';



          musicBtn.style.background = 'transparent';



          musicBtn.style.color = 'var(--text-secondary)';



        }



      };



    }



  }







  let adminDashboardPollInterval = null;
  let refreshServerHealthRef = null;
  let openResetPatientPinModalRef = null;

  function escapeHtmlStr(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }







  /**



   * Set active SPA view



   */



  // Returns 0-100 accuracy for a trial, or null when the trial has no accuracy result.
  function gradeTrial(t) {
    if (!t) return null;
    if (typeof t.accuracyPct === 'number') {
      return Math.max(0, Math.min(100, Math.round(t.accuracyPct)));
    }
    if (typeof t.score === 'number' && typeof t.length === 'number' && t.length > 0) {
      return Math.max(0, Math.min(100, Math.round((t.score / t.length) * 100)));
    }
    if (typeof t.correct === 'boolean') return t.correct ? 100 : 0;
    if (typeof t.isCorrect === 'boolean') return t.isCorrect ? 100 : 0;
    const errs = typeof t.errors === 'number' ? t.errors : (typeof t.errorsInRound === 'number' ? t.errorsInRound : null);
    if (errs === null) return null;
    const total = t.steps || (t.peopleCount ? t.peopleCount * (t.itemsPerSeat || 1) : 0) || t.targetCount || 1;
    return Math.max(0, Math.min(100, Math.round(((total - errs - (t.skippedCount || t.skipped || 0)) / total) * 100)));
  }

  // Returns per-action response/reaction latency in milliseconds for a trial
  function getTrialReactionLatency(t) {
    if (!t) return 0;
    const rawDur = t.responseTimeMs || t.latencyMs || t.rt || t.timeSpentMs || t.duration || 0;
    if (typeof rawDur !== 'number' || rawDur <= 0) return 0;
    if (t.moves && t.moves > 0) {
      return Math.round(rawDur / t.moves);
    }
    if (t.flips && t.flips > 0) {
      return Math.round(rawDur / Math.max(1, t.flips));
    }
    if (t.steps && t.steps > 0) {
      return Math.round(rawDur / t.steps);
    }
    if (t.peopleCount && t.itemsPerSeat) {
      return Math.round(rawDur / Math.max(1, t.peopleCount * t.itemsPerSeat));
    }
    if (t.targetCount && t.targetCount > 0 && rawDur > 10000) {
      return Math.round(rawDur / t.targetCount);
    }
    return Math.round(rawDur);
  }



  async function navigateToView(viewId) {



    if (viewId !== VIEWS.GAMEPLAY) {



      if (activeGame) {



        await exitActiveGameAndSave();



      } else {



        clearAllActiveGameTimeouts();



      }



    }







    Object.values(VIEWS).forEach(id => {



      const el = document.getElementById(id);



      if (id === viewId) {



        el.classList.remove('hidden');



      } else {



        el.classList.add('hidden');



      }



    });







    if (viewId !== VIEWS.DASHBOARD && adminDashboardPollInterval) {
      clearInterval(adminDashboardPollInterval);
      adminDashboardPollInterval = null;
    }
    // Update Header active patient display visibility (hide on login/registration screen or when unauthenticated)



    const headerInfo = document.getElementById('header-subject-info');



    if (headerInfo) {



      if (viewId === VIEWS.REGISTRATION || !currentSubject) {



        headerInfo.classList.add('hidden');



      } else {



        headerInfo.classList.remove('hidden');



      }



    }







    // Update Nav bar highlights



    const homeBtn = document.getElementById('nav-btn-home');



    const dashBtn = document.getElementById('nav-btn-dashboard');



    const voiceBtn = document.getElementById('nav-btn-voice');







    if (homeBtn) homeBtn.classList.remove('active-nav');



    if (dashBtn) dashBtn.classList.remove('active-nav');



    if (voiceBtn) voiceBtn.classList.remove('active-nav');







    // Maintain music state if user enabled music



    if (isMusicPlaying) {



      Music.play();



    }







    if (viewId === VIEWS.HOME || viewId === VIEWS.GAMEPLAY || viewId === VIEWS.REGISTRATION) {



      if (homeBtn) homeBtn.classList.add('active-nav');



      if (viewId === VIEWS.HOME) {



        renderDailyOrientationWidget();



        updateDailyLevelCards(currentLang);



        updateGameCardProgress();



      }



    } else if (viewId === VIEWS.DASHBOARD) {

      if (dashBtn) dashBtn.classList.add('active-nav');

      await renderDashboardList();

      if (isAdminUnlocked && !adminDashboardPollInterval) {
        adminDashboardPollInterval = setInterval(() => {
          const dashEl = document.getElementById(VIEWS.DASHBOARD);
          const openModal = document.querySelector('.dialog-overlay:not(.hidden)');
          if (isAdminUnlocked && dashEl && !dashEl.classList.contains('hidden') && !openModal) {
            const q = elVal('dashboard-search').trim();
            renderDashboardList(q).catch(() => {});
          }
        }, 20000);
      }
    } else if (viewId === VIEWS.VOICE) {



      if (voiceBtn) voiceBtn.classList.add('active-nav');



      const isHindi = currentLang === 'hi-IN';



      const greeting = isHindi



        ? "नमस्ते! मैं माइंडस्प्रिंग वॉइस असिस्टेंट हूँ। आप मुझसे सहायता, गेम गाइड या प्रतिक्रिया के लिए बात कर सकते हैं।"



        : "Hello! I am MindSpring Voice Assistant. How can I help you with your cognitive wellness today?";



      const chatBubble = document.getElementById('voice-assistant-chat-bubble');



      if (chatBubble) chatBubble.textContent = `"${greeting}"`;



      try {



        MindSpring.Voice.speak(greeting, isHindi ? 'hi-IN' : 'en-US');



      } catch (e) { }



    }



  }







  /**



   * Render dynamic daily orientation widget on Games View



   */



  function renderDailyOrientationWidget() {



    const widgetCard = document.getElementById('daily-orientation-card');



    if (!widgetCard) return;







    const nickname = (currentSubject && (currentSubject.nickname || currentSubject.subjectId)) || 'Patient';



    const now = new Date();



    const isHindi = currentLang === 'hi-IN';







    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };



    const dateStr = now.toLocaleDateString(isHindi ? 'hi-IN' : 'en-US', dateOptions);







    const greetingTitle = document.getElementById('orient-greeting-title');



    const dateDisplay = document.getElementById('orient-date-display');



    const nextRoutine = document.getElementById('orient-next-routine');



    const caregiverInfo = document.getElementById('orient-caregiver-info');



    const speakBtn = document.getElementById('btn-speak-daily-orientation');







    const hour = now.getHours();



    let timeOfDayGreeting = isHindi ? 'शुभ प्रभात' : 'Good Morning';



    if (hour >= 12 && hour < 17) {



      timeOfDayGreeting = isHindi ? 'शुभ दोपहर' : 'Good Afternoon';



    } else if (hour >= 17) {



      timeOfDayGreeting = isHindi ? 'शुभ संध्या' : 'Good Evening';



    }







    if (greetingTitle) greetingTitle.textContent = `${timeOfDayGreeting}, ${nickname}!`;



    if (dateDisplay) dateDisplay.textContent = dateStr;







    let upcomingItem = isHindi ? 'कोई विशेष गतिविधि नहीं' : 'No activity scheduled';



    if (currentSubject) {



      if (hour < 11 && currentSubject.morningMed) {



        upcomingItem = currentSubject.morningMed;



      } else if (hour < 16 && currentSubject.afternoonRoutine) {



        upcomingItem = currentSubject.afternoonRoutine;



      } else if (currentSubject.eveningMed) {



        upcomingItem = currentSubject.eveningMed;



      } else if (currentSubject.morningMed) {



        upcomingItem = currentSubject.morningMed;



      }



    }



    if (nextRoutine) nextRoutine.textContent = upcomingItem;







    const prescribedExerciseEl = document.getElementById('orient-prescribed-exercise');



    if (prescribedExerciseEl) {



      const dailyPrescribed = [



        { en: '🛒 Home & Hygiene Shopping & 🍳 Shahi Paneer Recipe', hi: '🛒 रविवार स्वच्छता बाज़ार & 🍳 शाही पनीर रेसिपी' },



        { en: '🥦 Fresh Sabzi Mandi & 🃏 Fresh Fruits Pair Match', hi: '🥦 ताज़ी सब्ज़ी मंडी & 🃏 ताजे फल कार्ड मिलान' },



        { en: '🍎 Fruit Orchard Shopping & 🟢 Amber Spatial Flow', hi: '🍎 फलों की दुकान & 🟢 अंबर विज़ुअल ताल' },



        { en: '🌾 Kirana & Pantry & 🍲 Aromatic Veg Pulao Recipe', hi: '🌾 किराना व राशन स्टोर & 🍲 वेज पुलाव रेसिपी' },



        { en: '🥛 Dairy Market & 🦁 Safari Friends Jigsaw Puzzle', hi: '🥛 डेयरी व नाश्ता & 🦁 सफारी मित्र जिग्सॉ पहेली' },



        { en: '🌶️ Spice Bazaar & 🌸 Fragrant Flowers Memory Recall', hi: '🌶️ मसाला बाज़ार & 🌸 सुगंधित फूल स्मरण' },



        { en: '🍬 Sweets & Snacks & 🐘 Baby Elephant Jigsaw Puzzle', hi: '🍬 मिठाई व नमकीन & 🐘 नन्हा हाथी जिग्सॉ पहेली' }



      ];



      const todayPrescribed = dailyPrescribed[now.getDay()] || dailyPrescribed[0];



      prescribedExerciseEl.textContent = isHindi ? todayPrescribed.hi : todayPrescribed.en;



    }







    if (caregiverInfo) {



      if (currentSubject && currentSubject.caregiverName) {



        const rel = currentSubject.familyCues ? ` (${currentSubject.familyCues})` : '';



        caregiverInfo.textContent = `${currentSubject.caregiverName}${rel}`;



      } else {



        caregiverInfo.textContent = isHindi ? 'देखभालकर्ता असाइन' : 'Caregiver Assigned';



      }



    }







    if (speakBtn) {



      speakBtn.onclick = () => {



        if (window.MindSpring && window.MindSpring.Voice && window.MindSpring.Voice.speakOrientation) {



          window.MindSpring.Voice.speakOrientation(currentSubject || { nickname: 'Patient' }, currentLang);



        }



      };



    }



  }







  /**



   * Dynamically updates the level subtitle and theme label for all 9 games on the home screen



   * based on the day of the week and the current subject's progress.



   */



  function updateDailyLevelCards(lang) {



    const isHindi = (lang || currentLang) === 'hi-IN';



    const dayOfWeek = new Date().getDay(); // 0 (Sun) to 6 (Sat)



    const sum = (currentSubject && currentSubject.summary) || {};







    const DAILY_CARDS_DATA = {



      shoppingtask: [



        { en: 'Sunday Special: Home & Hygiene Store', hi: 'रविवार स्पेशल: गृहस्थी और स्वच्छता बाज़ार' },



        { en: 'Monday Special: Fresh Sabzi Mandi', hi: 'सोमवार स्पेशल: ताज़ी सब्ज़ी मंडी' },



        { en: 'Tuesday Special: Fruit Orchard', hi: 'मंगलवार स्पेशल: फलों का बाज़ार' },



        { en: 'Wednesday Special: Kirana & Pantry', hi: 'बुधवार स्पेशल: किराना व राशन स्टोर' },



        { en: 'Thursday Special: Dairy & Breakfast', hi: 'गुरुवार स्पेशल: डेयरी व नाश्ता बाज़ार' },



        { en: 'Friday Special: Spice Bazaar', hi: 'शुक्रवार स्पेशल: मसाला व रसोई बाज़ार' },



        { en: 'Saturday Special: Sweets & Snacks', hi: 'शनिवार स्पेशल: मिठाई व नमकीन बाज़ार' }



      ],



      cookinggame: [



        { en: "Today's Dish: Puri Bhaji & Shahi Paneer", hi: 'आज का पकवान: पूरी भाजी और शाही पनीर' },



        { en: "Today's Dish: Masala Chai & Dal Tadka", hi: 'आज का पकवान: मसाला चाय और दाल तड़का' },



        { en: "Today's Dish: Poha & Moong Khichdi", hi: 'आज का पकवान: पोहा और मूंग दाल खिचड़ी' },



        { en: "Today's Dish: Upma & Veg Pulao", hi: 'आज का पकवान: उपमा और वेज पुलाव' },



        { en: "Today's Dish: Aloo Paratha & Rajma Chawal", hi: 'आज का पकवान: आलू पराठा और राजमा चावल' },



        { en: "Today's Dish: Besan Chilla & Paneer Bhurji", hi: 'आज का पकवान: बेसन चीला और पनीर भुर्जी' },



        { en: "Today's Dish: Idli Sambhar & Dum Biryani", hi: 'आज का पकवान: इडली सांभर और दम बिरयानी' }



      ],



      memoryrecall: [



        { en: "Today's Theme: Sunday Home & Celebrations", hi: 'आज का विषय: रविवार उत्सव व गृहस्थी' },



        { en: "Today's Theme: Morning Pooja & Devotion", hi: 'आज का विषय: प्रातः पूजा व भक्ति' },



        { en: "Today's Theme: Kitchen & Breakfast", hi: 'आज का विषय: रसोई व स्वादिष्ट नाश्ता' },



        { en: "Today's Theme: Handloom & Traditional Crafts", hi: 'आज का विषय: पारंपरिक वस्त्र व हस्तकला' },



        { en: "Today's Theme: Indian Birds & Wildlife", hi: 'आज का विषय: भारतीय पक्षी व वन्यजीव' },



        { en: "Today's Theme: Fragrant Flowers & Flora", hi: 'आज का विषय: सुगंधित फूल व वनस्पति' },



        { en: "Today's Theme: Festive Sweets & Delicacies", hi: 'आज का विषय: मिठाइयां व उत्सव पकवान' }



      ],



      spatialspan: [



        { en: "Today's Sequence: Emerald Corsi Pattern", hi: 'आज का अनुक्रम: पन्ना ब्लॉक ताल' },



        { en: "Today's Sequence: Ruby Block Sequence", hi: 'आज का अनुक्रम: माणिक ब्लॉक ताल' },



        { en: "Today's Sequence: Amber Spatial Flow", hi: 'आज का अनुक्रम: अंबर विज़ुअल ताल' },



        { en: "Today's Sequence: Sapphire Grid Challenge", hi: 'आज का अनुक्रम: नीलम ग्रिड चुनौती' },



        { en: "Today's Sequence: Golden Corsi Sequence", hi: 'आज का अनुक्रम: स्वर्णिम ब्लॉक ताल' },



        { en: "Today's Sequence: Amethyst Spatial Recall", hi: 'आज का अनुक्रम: जामुनी स्थानिक स्मरण' },



        { en: "Today's Sequence: Turquoise Block Master", hi: 'आज का अनुक्रम: फिरोज़ा ब्लॉक मास्टर' }



      ],



      digitspan: [



        { en: "Today's Focus: Sunday Focus Digits", hi: 'आज का अभ्यास: रविवार एकाग्रता अंक' },



        { en: "Today's Focus: Monday Sharp Sequence", hi: 'आज का अभ्यास: सोमवार स्मरण अंक' },



        { en: "Today's Focus: Tuesday Dynamic Span", hi: 'आज का अभ्यास: मंगलवार सक्रिय अंक' },



        { en: "Today's Focus: Wednesday Mind Balance", hi: 'आज का अभ्यास: बुधवार संतुलन अंक' },



        { en: "Today's Focus: Thursday Wisdom Flow", hi: 'आज का अभ्यास: गुरुवार प्रवाह अंक' },



        { en: "Today's Focus: Friday Active Recall", hi: 'आज का अभ्यास: शुक्रवार त्वरित स्मरण' },



        { en: "Today's Focus: Weekend Master Digits", hi: 'आज का अभ्यास: शनिवार मास्टर अंक' }



      ],



      cardmatch: [



        { en: "Today's Deck: Garden Blooms & Flora", hi: 'आज का डेक: उपवन और फूल' },



        { en: "Today's Deck: Fresh Fruits & Orchard", hi: 'आज का डेक: ताजे फल और बाग' },



        { en: "Today's Deck: Wildlife & Animals", hi: 'आज का डेक: पशु-पक्षी और वन्यजीव' },



        { en: "Today's Deck: Indian Culture & Music", hi: 'आज का डेक: भारतीय संस्कृति व संगीत' },



        { en: "Today's Deck: Home Living & Comfort", hi: 'आज का डेक: घर-गृहस्थी वस्तुएं' },



        { en: "Today's Deck: Sweets & Cuisine", hi: 'आज का डेक: मिठाई और पकवान' },



        { en: "Today's Deck: Travel & Exploration", hi: 'आज का डेक: यात्रा और वाहन' }



      ],



      oddoneout: [



        { en: "Today's Challenge: Flora, Birds & Home", hi: 'आज की पहेली: फूल, पक्षी और गृहस्थी' },



        { en: "Today's Challenge: Kitchen & Domestic Living", hi: 'आज की पहेली: रसोई और घरेलू वस्तुएं' },



        { en: "Today's Challenge: Farm Vegetables & Transport", hi: 'आज की पहेली: सब्जियां और वाहन' },



        { en: "Today's Challenge: Music, Nature & Living", hi: 'आज की पहेली: संगीत, प्रकृति और जीवन' },



        { en: "Today's Challenge: Wildlife & Sweets", hi: 'आज की पहेली: वन्यजीव और मिठाइयां' },



        { en: "Today's Challenge: Air Transport & Spices", hi: 'आज की पहेली: विमान और सुगंधित मसाले' },



        { en: "Today's Challenge: Celebrations & Rides", hi: 'आज की पहेली: उत्सव और सवारी' }



      ],



      soundrecall: [



        { en: "Today's Sounds: Temple Chimes & Harmony", hi: 'आज के सुर: मंदिर घंटियां और शांति' },



        { en: "Today's Sounds: Morning Awakening Bells", hi: 'आज के सुर: प्रातः वेला घंटियां' },



        { en: "Today's Sounds: City Movement & Rhythm", hi: 'आज के सुर: नगर गति और सुर ताल' },



        { en: "Today's Sounds: Indian Classical Ragas", hi: 'आज के सुर: शास्त्रीय राग सुर' },



        { en: "Today's Sounds: Nature Monsoon Chimes", hi: 'आज के सुर: वर्षा और प्रकृति नाद' },



        { en: "Today's Sounds: Harmonious Home Bells", hi: 'आज के सुर: घरेलू मधुर स्वर' },



        { en: "Today's Sounds: Festive Brass & Tones", hi: 'आज के सुर: उत्सव और मंगल ध्वनि' }



      ],



      gridpuzzle: [



        { en: "Today's Jigsaw: 🦁 Safari Friends (Lion & Giraffe)", hi: 'आज की पहेली: 🦁 सफारी मित्र (शेर और जिराफ)' },



        { en: "Today's Jigsaw: 🐘 Sweet Baby Elephant & Bird", hi: 'आज की पहेली: 🐘 नन्हा हाथी और चिड़िया' },



        { en: "Today's Jigsaw: 🐼 Playful Panda & Tiger Cub", hi: 'आज की पहेली: 🐼 नटखट पांडा और शावक' },



        { en: "Today's Jigsaw: 🦁 Safari Friends (Lion & Giraffe)", hi: 'आज की पहेली: 🦁 सफारी मित्र (शेर और जिराफ)' },



        { en: "Today's Jigsaw: 🐘 Sweet Baby Elephant & Bird", hi: 'आज की पहेली: 🐘 नन्हा हाथी और चिड़िया' },



        { en: "Today's Jigsaw: 🐼 Playful Panda & Tiger Cub", hi: 'आज की पहेली: 🐼 नटखट पांडा और शावक' },



        { en: "Today's Jigsaw: 🦁 Safari Friends (Lion & Giraffe)", hi: 'आज की पहेली: 🦁 सफारी मित्र (शेर और जिराफ)' }



      ]



    };







    // Current levels based on subject's progress



    const currentLevels = {



      shoppingtask: Math.min(3, Math.max(1, (sum.shoppingTaskMax || 0) + 1)),



      cookinggame: Math.min(3, Math.max(1, (sum.cookingGameMax || 0) + 1)),



      memoryrecall: Math.min(6, Math.max(3, (sum.memoryRecallMax || 0) + 1)),



      spatialspan: Math.min(9, Math.max(2, (sum.spatialSpanMax || 0) + 1)),



      digitspan: Math.min(9, Math.max(3, (sum.digitSpanMaxForward || 0) + 1)),



      cardmatch: Math.min(4, Math.max(1, (sum.cardMatchMax || 0) + 1)),



      oddoneout: 1,



      soundrecall: Math.min(9, Math.max(2, (sum.soundRecallMax || 0) + 1)),



      gridpuzzle: Math.min(3, Math.max(1, (sum.gridPuzzleMax || 0) + 1))



    };







    Object.keys(DAILY_CARDS_DATA).forEach(gameKey => {



      const el = document.getElementById(`card-level-label-${gameKey}`);



      if (!el) return;



      const themeObj = DAILY_CARDS_DATA[gameKey][dayOfWeek] || DAILY_CARDS_DATA[gameKey][0];



      const themeText = isHindi ? themeObj.hi : themeObj.en;



      const lvl = currentLevels[gameKey] || 1;



      const lvlLabel = isHindi ? `स्तर ${lvl}` : `Level ${lvl}`;



      el.textContent = `${lvlLabel}: ${themeText}`;



    });



  }







  /**



   * Helper to format dates cleanly



   */



  function formatDate(isoStr) {



    const d = new Date(isoStr);



    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;



  }







  // ==========================================================================



  // SUBJECT REGISTRATION & SESSION MANAGEMENT



  // ==========================================================================







  // ==========================================================================



  // SUBJECT REGISTRATION, PIN AUTH & CAREGIVER ONBOARDING



  // ==========================================================================







  function initRegistrationForm() {



    const form = document.getElementById('form-registration');



    const headerInfo = document.getElementById('header-subject-info');



    const headerDisplay = document.getElementById('header-subject-display');



    const changeBtn = document.getElementById('btn-change-subject');







    // Onboarding Mode Switcher (Direct Login vs New Registration)



    const tabLogin = document.getElementById('tab-mode-login');



    const tabRegister = document.getElementById('tab-mode-register');



    const paneLogin = document.getElementById('pane-direct-login');



    const paneRegister = document.getElementById('pane-registration-wizard');







    const directSubId = document.getElementById('direct-login-subject-id');
    const directPin = document.getElementById('direct-login-pin');
    const directError = document.getElementById('direct-login-error');
    const btnSubmitDirect = document.getElementById('btn-submit-direct-login');
    const btnToggleDirectVis = document.getElementById('btn-toggle-direct-pin-vis');

    const serverStatusDot = document.getElementById('server-status-dot');
    const serverStatusText = document.getElementById('server-status-text');

    async function updateServerHealthUI() {
      if (!serverStatusDot || !serverStatusText) return;
      try {
        const health = await Database.checkServerConnection();
        if (health.online) {
          serverStatusDot.style.background = '#10b981';
          serverStatusDot.style.boxShadow = '0 0 6px #10b981';
          const isCloud = health.info && health.info.persistent;
          serverStatusText.textContent = isCloud ? '🟢 Cloud Sync Active (PostgreSQL)' : '🟢 Server Online';
          if (serverStatusText.parentElement) {
            serverStatusText.parentElement.title = isCloud
              ? 'Connected to Shared Cloud Database (PostgreSQL)'
              : 'Connected to Local MindSpring Server';
          }
        } else {
          serverStatusDot.style.background = '#f59e0b';
          serverStatusDot.style.boxShadow = '0 0 6px #f59e0b';
          serverStatusText.textContent = '🟠 Server Offline';
          if (serverStatusText.parentElement) {
            serverStatusText.parentElement.title = 'Unable to reach MindSpring server. Please refresh or check internet.';
          }
        }
      } catch (e) {}
    }
    refreshServerHealthRef = updateServerHealthUI;







    // Setup Forgot PIN / Password Reset Modal



    // Setup Forgot PIN / Password Reset Modal (Server-Verified OTP Flow)
    function setupForgotPasswordModal() {
      const dialogForgot = document.getElementById('dialog-forgot-password');
      const formForgot = document.getElementById('form-forgot-password');
      const btnOpenForgot = document.getElementById('btn-open-forgot-pin');
      const btnOpenForgotSec = document.getElementById('btn-forgot-pin-secondary');
      const btnCloseForgot = document.getElementById('btn-close-forgot-pin-modal');
      const btnCancelForgot = document.getElementById('btn-cancel-forgot-pin');
      const btnToggleForgotVis = document.getElementById('btn-toggle-forgot-pin-vis');
      const errForgot = document.getElementById('forgot-pin-error');
      const succForgot = document.getElementById('forgot-pin-success');

      const btnSendOtp = document.getElementById('btn-send-forgot-otp');
      const otpBanner = document.getElementById('forgot-otp-banner');
      const groupOtp = document.getElementById('group-forgot-otp');
      const otpCodeInput = document.getElementById('forgot-otp-code');
      const btnVerifyOtp = document.getElementById('btn-verify-forgot-otp');
      const lblOtpTimer = document.getElementById('lbl-otp-timer');
      const btnResendOtp = document.getElementById('btn-resend-forgot-otp');
      const groupPins = document.getElementById('group-forgot-pins');

      let isOtpSent = false;
      let isMobileOtpVerified = false;
      let activeResetToken = null;
      let otpTimerInterval = null;

      function resetOtpState() {
        isOtpSent = false;
        isMobileOtpVerified = false;
        activeResetToken = null;
        if (otpTimerInterval) {
          clearInterval(otpTimerInterval);
          otpTimerInterval = null;
        }
        if (otpBanner) {
          otpBanner.textContent = '';
          otpBanner.classList.add('hidden');
        }
        if (groupOtp) groupOtp.classList.add('hidden');
        if (groupPins) groupPins.classList.add('hidden');
        if (otpCodeInput) otpCodeInput.value = '';
        if (lblOtpTimer) lblOtpTimer.textContent = '';
        if (btnResendOtp) btnResendOtp.classList.add('hidden');
        if (btnSendOtp) {
          btnSendOtp.disabled = false;
          btnSendOtp.innerHTML = '<span>📲 Send OTP</span>';
        }
      }

      function startOtpTimer(seconds = 30) {
        if (otpTimerInterval) clearInterval(otpTimerInterval);
        let remaining = seconds;
        if (btnResendOtp) btnResendOtp.classList.add('hidden');
        if (lblOtpTimer) lblOtpTimer.textContent = `⏱️ Resend OTP available in ${remaining}s`;

        otpTimerInterval = setInterval(() => {
          remaining--;
          if (remaining <= 0) {
            clearInterval(otpTimerInterval);
            otpTimerInterval = null;
            if (lblOtpTimer) lblOtpTimer.textContent = "Didn't receive OTP?";
            if (btnResendOtp) btnResendOtp.classList.remove('hidden');
          } else if (lblOtpTimer) {
            lblOtpTimer.textContent = `⏱️ Resend OTP available in ${remaining}s`;
          }
        }, 1000);
      }

      const openForgot = (prefillName = '') => {
        if (!dialogForgot) return;
        if (errForgot) errForgot.textContent = '';
        if (succForgot) {
          succForgot.textContent = '';
          succForgot.classList.add('hidden');
        }
        resetOtpState();

        const nameInput = document.getElementById('forgot-patient-name');
        const phoneInput = document.getElementById('forgot-mobile-number');
        const newPinInput = document.getElementById('forgot-new-pin');
        const confirmPinInput = document.getElementById('forgot-confirm-pin');

        const typedLoginName = directSubId ? directSubId.value.trim() : '';
        if (nameInput) nameInput.value = prefillName || typedLoginName || '';
        if (phoneInput) phoneInput.value = '';
        if (newPinInput) newPinInput.value = '';
        if (confirmPinInput) confirmPinInput.value = '';

        dialogForgot.classList.remove('hidden');
        if (nameInput && !nameInput.value) {
          nameInput.focus();
        } else if (phoneInput) {
          phoneInput.focus();
        }
      };

      const closeForgot = () => {
        resetOtpState();
        if (dialogForgot) dialogForgot.classList.add('hidden');
      };

      const forgotNameIn = document.getElementById('forgot-patient-name');
      const forgotPhoneIn = document.getElementById('forgot-mobile-number');
      [forgotNameIn, forgotPhoneIn].forEach(el => {
        if (el) {
          el.addEventListener('input', () => {
            if (isOtpSent || isMobileOtpVerified || activeResetToken) {
              resetOtpState();
              if (succForgot) { succForgot.textContent = ''; succForgot.classList.add('hidden'); }
            }
          });
        }
      });

      async function handleSendOtp() {
        if (errForgot) errForgot.textContent = '';
        if (succForgot) succForgot.classList.add('hidden');

        const name = elVal('forgot-patient-name').trim();
        const mobile = elVal('forgot-mobile-number').trim();

        if (!name) {
          if (errForgot) errForgot.textContent = 'Please enter the Patient Full Name first.';
          elFocus('forgot-patient-name');
          return;
        }

        const cleanMobile = mobile.replace(/\D/g, '');
        if (!cleanMobile || cleanMobile.length < 10) {
          if (errForgot) errForgot.textContent = 'Please enter a valid 10-digit registered Mobile Number.';
          elFocus('forgot-mobile-number');
          return;
        }

        isOtpSent = false;
        isMobileOtpVerified = false;
        activeResetToken = null;
        if (groupOtp) groupOtp.classList.add('hidden');
        if (groupPins) groupPins.classList.add('hidden');

        if (btnSendOtp) {
          btnSendOtp.disabled = true;
          btnSendOtp.innerHTML = '<span>⏳ Sending...</span>';
        }

        let smsRes = { success: false, smsSent: false, error: 'Server unreachable.' };
        try {
          smsRes = await Database.sendSmsOtp(name, cleanMobile);
        } catch (e) {}

        if (btnSendOtp) {
          btnSendOtp.disabled = false;
          btnSendOtp.innerHTML = '<span>📲 Send OTP</span>';
        }

        if (smsRes && smsRes.smsSent) {
          isOtpSent = true;
          if (groupOtp) groupOtp.classList.remove('hidden');
          if (otpBanner) {
            if (smsRes.demoMode) {
              otpBanner.style.borderColor = '#f59e0b';
              otpBanner.style.background = 'rgba(245,158,11,0.12)';
              otpBanner.style.color = '#92400e';
              otpBanner.innerHTML = `<span>⚠️ <strong>Fast2SMS ₹100 Recharge Pending:</strong> Fast2SMS requires a ₹100 recharge to dispatch real SMS to mobile numbers.<br>🔑 <strong>Evaluation / Test OTP:</strong> <strong style="font-size:1.15em; color:#b45309; letter-spacing:3px;">${escapeHtmlStr(smsRes.demoOtp || '')}</strong> (Autofilled below)</span>`;
            } else {
              otpBanner.style.borderColor = '#10b981';
              otpBanner.style.background = 'rgba(16,185,129,0.12)';
              otpBanner.style.color = '#065f46';
              otpBanner.innerHTML = `<span>✅ <strong>OTP Sent via SMS to +91-XXXXXX${escapeHtmlStr(smsRes.mobileLast4 || cleanMobile.slice(-4))}</strong>. Enter the 4-digit code below.</span>`;
            }
            otpBanner.classList.remove('hidden');
          }
          if (otpCodeInput) {
            otpCodeInput.value = smsRes.demoOtp || '';
            otpCodeInput.focus();
          }
          startOtpTimer(30);
        } else if (smsRes && smsRes.smsConfigured === false) {
          if (otpBanner) {
            otpBanner.style.borderColor = '#f59e0b';
            otpBanner.style.background = 'rgba(245,158,11,0.12)';
            otpBanner.style.color = '#92400e';
            otpBanner.innerHTML = '<span>🔑 <strong>SMS OTP Not Configured</strong><br><span style="font-size:0.85rem; font-weight:500;">Please ask your Caregiver or Admin to reset your 4-digit PIN inside the Admin Portal (<strong>Dashboard → Select Patient → Reset PIN</strong>).</span></span>';
            otpBanner.classList.remove('hidden');
          }
        } else {
          if (errForgot) {
            errForgot.textContent = (smsRes && smsRes.error) ? smsRes.error : '❌ Verification failed: Patient name or mobile number does not match our records.';
          }
        }
      }

      async function handleVerifyOtp() {
        if (errForgot) errForgot.textContent = '';

        const name = elVal('forgot-patient-name').trim();
        const cleanMobile = elVal('forgot-mobile-number').replace(/\D/g, '');
        const enteredOtp = otpCodeInput ? otpCodeInput.value.trim() : '';

        if (!isOtpSent) {
          if (errForgot) errForgot.textContent = 'Please click "Send OTP" first to receive a verification code.';
          return;
        }
        if (!enteredOtp || !/^\d{4}$/.test(enteredOtp)) {
          if (errForgot) errForgot.textContent = 'Please enter the 4-digit OTP code sent to your mobile.';
          if (otpCodeInput) otpCodeInput.focus();
          return;
        }

        if (btnVerifyOtp) btnVerifyOtp.disabled = true;
        const verRes = await Database.verifyOtp(name, cleanMobile, enteredOtp);
        if (btnVerifyOtp) btnVerifyOtp.disabled = false;

        if (verRes && verRes.verified && verRes.resetToken) {
          isMobileOtpVerified = true;
          activeResetToken = verRes.resetToken;
          if (succForgot) {
            succForgot.textContent = '✅ OTP Verified Successfully! You can now set a new 4-digit PIN below.';
            succForgot.classList.remove('hidden');
          }
          if (groupPins) groupPins.classList.remove('hidden');
          const newPinIn = document.getElementById('forgot-new-pin');
          if (newPinIn) newPinIn.focus();
        } else {
          isMobileOtpVerified = false;
          activeResetToken = null;
          if (errForgot) errForgot.textContent = (verRes && verRes.error) ? verRes.error : '❌ Incorrect OTP code. Please try again.';
          if (otpCodeInput) otpCodeInput.focus();
        }
      }

      if (btnSendOtp) btnSendOtp.onclick = handleSendOtp;
      if (btnResendOtp) btnResendOtp.onclick = handleSendOtp;
      if (btnVerifyOtp) btnVerifyOtp.onclick = handleVerifyOtp;

      if (btnOpenForgot) btnOpenForgot.onclick = () => openForgot();
      if (btnOpenForgotSec) btnOpenForgotSec.onclick = () => openForgot();
      if (btnCloseForgot) btnCloseForgot.onclick = closeForgot;
      if (btnCancelForgot) btnCancelForgot.onclick = closeForgot;

      if (btnToggleForgotVis) {
        btnToggleForgotVis.onclick = () => {
          const pinInput = document.getElementById('forgot-new-pin');
          if (pinInput) {
            if (pinInput.type === 'password') {
              pinInput.type = 'text';
              btnToggleForgotVis.textContent = '🙈';
            } else {
              pinInput.type = 'password';
              btnToggleForgotVis.textContent = '👁️';
            }
          }
        };
      }

      if (formForgot) {
        formForgot.onsubmit = async (e) => {
          e.preventDefault();
          if (errForgot) errForgot.textContent = '';
          if (succForgot) {
            succForgot.textContent = '';
            succForgot.classList.add('hidden');
          }

          const name = elVal('forgot-patient-name').trim();
          const mobile = elVal('forgot-mobile-number').trim();
          const newPin = elVal('forgot-new-pin').trim();
          const confirmPin = elVal('forgot-confirm-pin').trim();

          if (!name) {
            if (errForgot) errForgot.textContent = 'Please enter the Patient Full Name.';
            return;
          }
          const cleanMobile = mobile.replace(/\D/g, '');
          if (!cleanMobile || cleanMobile.length < 10) {
            if (errForgot) errForgot.textContent = 'Please enter a valid 10-digit registered Mobile Number.';
            return;
          }
          if (!isMobileOtpVerified || !activeResetToken) {
            if (errForgot) errForgot.textContent = '⚠️ Please send and verify the SMS OTP first (or ask an Admin to reset the PIN).';
            return;
          }
          if (!newPin || !/^\d{4}$/.test(newPin)) {
            if (errForgot) errForgot.textContent = 'New PIN must be exactly 4 numeric digits.';
            return;
          }
          if (newPin !== confirmPin) {
            if (errForgot) errForgot.textContent = 'New PIN and Confirm PIN do not match.';
            return;
          }

          const btnSubmit = document.getElementById('btn-submit-forgot-pin');
          if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.innerHTML = '<span>⏳</span> <span>Resetting PIN...</span>';
          }

          try {
            const result = await Database.resetPassword(name, cleanMobile, newPin, activeResetToken);
            if (result && result.success) {
              alert(`✅ Success! PIN for patient "${name}" has been updated.
You can now log in directly.`);
              closeForgot();
              if (directSubId) directSubId.value = name;
              if (directPin) {
                directPin.value = newPin;
                directPin.focus();
              }
              if (directError) directError.textContent = '';
            } else {
              if (errForgot) {
                errForgot.textContent = (result && result.error) ? result.error : 'PIN reset failed. Please verify OTP again.';
              }
            }
          } catch (err) {
            if (errForgot) errForgot.textContent = 'An error occurred during PIN reset. Please try again.';
          } finally {
            if (btnSubmit) {
              btnSubmit.disabled = false;
              btnSubmit.innerHTML = '<span>✅ Reset PIN &amp; Log In</span>';
            }
          }
        };
      }

      return { openForgot, closeForgot };
    }

    const forgotModalHandlers = setupForgotPasswordModal();

    updateServerHealthUI().catch(() => {});

    if (tabLogin && tabRegister) {
      tabLogin.onclick = () => {
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        paneLogin.classList.remove('hidden');
        paneRegister.classList.add('hidden');
        if (directSubId) directSubId.focus();
      };
      tabRegister.onclick = () => {



        tabRegister.classList.add('active');



        tabLogin.classList.remove('active');



        paneRegister.classList.remove('hidden');



        paneLogin.classList.add('hidden');



        goToStep(1);



        const nameInput = document.getElementById('reg-subject-id');



        if (nameInput) nameInput.focus();



      };



    }







    const btnSwitchToRegLink = document.getElementById('btn-switch-to-register-link');



    if (btnSwitchToRegLink && tabRegister) {



      btnSwitchToRegLink.onclick = () => {



        tabRegister.click();



      };



    }







    if (btnToggleDirectVis && directPin) {



      btnToggleDirectVis.onclick = () => {



        if (directPin.type === 'password') {



          directPin.type = 'text';



          btnToggleDirectVis.textContent = '🙈';



        } else {



          directPin.type = 'password';



          btnToggleDirectVis.textContent = '👁️';



        }



      };



    }







    // Enable Keyboard 'Enter' key submission on Patient Name & PIN fields



    if (directSubId) {



      directSubId.addEventListener('keydown', (e) => {



        if (e.key === 'Enter') {



          e.preventDefault();



          if (directPin && !directPin.value) {



            directPin.focus();



          } else if (btnSubmitDirect) {



            btnSubmitDirect.click();



          }



        }



      });



    }







    if (directPin) {



      directPin.addEventListener('keydown', (e) => {



        if (e.key === 'Enter') {



          e.preventDefault();



          if (btnSubmitDirect) btnSubmitDirect.click();



        }



      });



    }







    // Direct Login Handler - Server-Side PIN Authentication
    if (btnSubmitDirect) {
      btnSubmitDirect.onclick = async () => {
        if (directError) directError.textContent = '';
        const typedName = directSubId ? directSubId.value.trim() : '';
        const pin = directPin ? directPin.value.trim() : '';

        if (!typedName) {
          if (directError) directError.textContent = 'Please enter the Patient Name.';
          if (directSubId) directSubId.focus();
          return;
        }

        if (!pin || !/^\d{4}$/.test(pin)) {
          if (directError) directError.textContent = 'Please enter your 4-digit Quick PIN.';
          if (directPin) directPin.focus();
          return;
        }

        const origLabel = btnSubmitDirect.innerHTML;
        btnSubmitDirect.disabled = true;
        btnSubmitDirect.innerHTML = '<span>⏳ Signing in...</span>';

        try {
          const res = await Database.loginPatient(typedName, pin);
          if (!res || !res.success || !res.profile) {
            if (directError) {
              directError.textContent = (res && res.error) ? res.error : '❌ Invalid patient name or 4-digit PIN.';
            }
            if (directPin) directPin.focus();
            return;
          }

          const targetSession = res.profile;
          currentSubject = targetSession;
          activeSessionId = targetSession.sessionId;

          const headerInfoEl = document.getElementById('header-subject-info');
          const headerDisplayEl = document.getElementById('header-subject-display');
          if (headerDisplayEl && headerInfoEl) {
            const patName = targetSession.name || targetSession.nickname || targetSession.subjectId;
            headerDisplayEl.textContent = `${patName} (${targetSession.age || 70}y/o ${targetSession.gender ? targetSession.gender.charAt(0) : ''})`;
            headerInfoEl.classList.remove('hidden');
          }

          if (targetSession.lang) {
            updateLanguageGlobal(targetSession.lang);
          }

          renderDailyOrientationWidget();

          if (directPin) directPin.value = '';
          if (directSubId) directSubId.value = '';

          navigateToView(VIEWS.HOME);
        } finally {
          btnSubmitDirect.disabled = false;
          btnSubmitDirect.innerHTML = origLabel;
        }
      };
    }
    // Wizard Step Navigation Controls



    const step1 = document.getElementById('reg-step-1');



    const step2 = document.getElementById('reg-step-2');



    const step3 = document.getElementById('reg-step-3');







    const badge1 = document.getElementById('step-badge-1');



    const badge2 = document.getElementById('step-badge-2');



    const badge3 = document.getElementById('step-badge-3');







    const btnStep1Next = document.getElementById('btn-step-1-next');



    const btnStep2Back = document.getElementById('btn-step-2-back');



    const btnStep2Next = document.getElementById('btn-step-2-next');



    const btnStep3Back = document.getElementById('btn-step-3-back');







    function goToStep(stepNum) {



      if (step1) step1.classList.add('hidden');



      if (step2) step2.classList.add('hidden');



      if (step3) step3.classList.add('hidden');







      if (badge1) badge1.classList.remove('active');



      if (badge2) badge2.classList.remove('active');



      if (badge3) badge3.classList.remove('active');







      if (stepNum === 1) {



        if (step1) step1.classList.remove('hidden');



        if (badge1) badge1.classList.add('active');



      } else if (stepNum === 2) {



        if (step2) step2.classList.remove('hidden');



        if (badge2) badge2.classList.add('active');



      } else if (stepNum === 3) {



        if (step3) step3.classList.remove('hidden');



        if (badge3) badge3.classList.add('active');



      }



    }







    if (btnStep1Next) {



      btnStep1Next.onclick = () => {



        const name = elVal('reg-subject-id').trim();



        const mobile = elVal('reg-phone').trim();



        const age = elVal('reg-age').trim();



        const gender = elVal('reg-gender');



        const pin = elVal('reg-pin').trim();







        if (!name) {



          alert("Please enter the Patient Full Name.");



          elFocus('reg-subject-id');



          return;



        }







        const cleanMobile = mobile.replace(/\D/g, '');



        if (!cleanMobile || cleanMobile.length < 10) {



          alert("⚠️ IMPORTANT: Please enter a valid 10-digit Mobile Number.\nThis is required for patient profile registration and PIN recovery.");



          elFocus('reg-phone');



          return;



        }







        if (!age || isNaN(parseInt(age, 10)) || parseInt(age, 10) <= 0) {



          alert("Please enter a valid Patient Age (in years).");



          elFocus('reg-age');



          return;



        }







        if (!gender) {



          alert("Please select the Patient Gender.");



          elFocus('reg-gender');



          return;



        }







        if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {



          alert("Please enter a 4-Digit Quick PIN (numbers only).");



          elFocus('reg-pin');



          return;



        }







        const caregiver = elVal('reg-caregiver-name').trim();



        if (!caregiver) {



          alert("⚠️ IMPORTANT: Primary Caregiver Name is required.");



          elFocus('reg-caregiver-name');



          return;



        }







        const relCues = elVal('reg-family-cues').trim();



        if (!relCues) {



          alert("⚠️ IMPORTANT: Relationship with Caregiver & Family Cues is required.");



          elFocus('reg-family-cues');



          return;



        }







        goToStep(2);



      };



    }







    if (btnStep2Back) btnStep2Back.onclick = () => goToStep(1);



    if (btnStep2Next) {



      btnStep2Next.onclick = () => {



        goToStep(3);



      };



    }



    if (btnStep3Back) btnStep3Back.onclick = () => goToStep(2);







    const btnSubmitReg = document.getElementById('btn-submit-registration');



    const btnQuickReg = document.getElementById('btn-quick-register');







    // Form Submission & Session Activation Handler



    let isSubmittingRegistration = false;



    const handleRegistrationSubmit = async (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (isSubmittingRegistration) return;
      isSubmittingRegistration = true;

      const origQuickHtml = btnQuickReg ? btnQuickReg.innerHTML : '';
      const origSubHtml = btnSubmitReg ? btnSubmitReg.innerHTML : '';

      try {
        const nameInput = document.getElementById('reg-subject-id');
        const phoneInput = document.getElementById('reg-phone');
        const ageInput = document.getElementById('reg-age');
        const genderInput = document.getElementById('reg-gender');
        const langInput = document.getElementById('reg-language');
        const pinInput = document.getElementById('reg-pin');
        const caregiverInput = document.getElementById('reg-caregiver-name');
        const cuesInput = document.getElementById('reg-family-cues');

        const name = nameInput ? nameInput.value.trim() : '';
        const mobileRaw = phoneInput ? phoneInput.value.trim() : '';
        const cleanMobile = mobileRaw.replace(/\D/g, '');
        const age = parseInt(ageInput ? ageInput.value.trim() : '', 10);
        const gender = genderInput ? genderInput.value : '';
        const lang = langInput ? langInput.value : 'hi-IN';
        const pin = pinInput ? pinInput.value.trim() : '';
        const caregiverName = caregiverInput ? caregiverInput.value.trim() : '';
        const familyCues = cuesInput ? cuesInput.value.trim() : '';

        if (!name) {
          alert('Please enter the Patient Full Name.');
          if (nameInput) nameInput.focus();
          goToStep(1);
          return;
        }
        if (!cleanMobile || cleanMobile.length < 10) {
          alert('⚠️ IMPORTANT: Please enter a valid 10-digit Mobile Number.\nThis is required for patient profile registration and PIN recovery.');
          if (phoneInput) phoneInput.focus();
          goToStep(1);
          return;
        }
        if (isNaN(age) || age <= 0 || age > 130) {
          alert('Please enter a valid Patient Age (in years).');
          if (ageInput) ageInput.focus();
          goToStep(1);
          return;
        }
        if (!gender) {
          alert('Please select the Patient Gender.');
          if (genderInput) genderInput.focus();
          goToStep(1);
          return;
        }
        if (!pin || !/^\d{4}$/.test(pin)) {
          alert('Please enter a 4-Digit Quick PIN (numbers only).');
          if (pinInput) pinInput.focus();
          goToStep(1);
          return;
        }
        if (!caregiverName) {
          alert('⚠️ IMPORTANT: Primary Caregiver Name is required.');
          if (caregiverInput) caregiverInput.focus();
          goToStep(1);
          return;
        }
        if (!familyCues) {
          alert('⚠️ IMPORTANT: Relationship with Caregiver & Family Cues is required.');
          if (cuesInput) cuesInput.focus();
          goToStep(1);
          return;
        }

        const notes = elVal('reg-notes').trim();
        const morningMed = elVal('reg-morning-med').trim();
        const afternoonRoutine = elVal('reg-afternoon-routine').trim();
        const eveningMed = elVal('reg-evening-med').trim();

        const regPayload = {
          name,
          mobile: cleanMobile,
          age,
          gender,
          lang,
          pin,
          caregiverName,
          familyCues,
          notes,
          morningMed,
          afternoonRoutine,
          eveningMed,
          timestamp: new Date().toISOString()
        };

        if (btnQuickReg) {
          btnQuickReg.disabled = true;
          btnQuickReg.innerHTML = '<span>⏳ Saving Profile...</span>';
        }
        if (btnSubmitReg) {
          btnSubmitReg.disabled = true;
          btnSubmitReg.innerHTML = '<span>⏳ Saving Profile...</span>';
        }

        const regRes = await Database.registerPatient(regPayload);
        if (!regRes || !regRes.success || !regRes.profile) {
          alert(`❌ Could not complete registration:
${(regRes && regRes.error) ? regRes.error : 'Server error. Please try again.'}`);
          return;
        }

        currentSubject = regRes.profile;
        activeSessionId = currentSubject.sessionId;

        const headerInfoEl = document.getElementById('header-subject-info');
        const headerDisplayEl = document.getElementById('header-subject-display');
        if (headerDisplayEl && headerInfoEl) {
          headerDisplayEl.textContent = `${currentSubject.name} (${currentSubject.age}y/o ${currentSubject.gender ? currentSubject.gender.charAt(0) : ''})`;
          headerInfoEl.classList.remove('hidden');
        }

        if (currentSubject.lang) {
          updateLanguageGlobal(currentSubject.lang);
        }

        if (form) form.reset();
        goToStep(1);

        alert(`🎉 Patient Profile Registered Successfully!
Welcome, ${currentSubject.name}! Your session is now active across the team portal.`);
        navigateToView(VIEWS.HOME);
      } finally {
        isSubmittingRegistration = false;
        if (btnQuickReg) {
          btnQuickReg.disabled = false;
          btnQuickReg.innerHTML = origQuickHtml;
        }
        if (btnSubmitReg) {
          btnSubmitReg.disabled = false;
          btnSubmitReg.innerHTML = origSubHtml;
        }
      }
    };
    if (btnQuickReg) {



      btnQuickReg.onclick = (e) => {



        e.preventDefault();



        handleRegistrationSubmit(e);



      };



    }



    if (btnSubmitReg) {



      btnSubmitReg.onclick = (e) => {



        e.preventDefault();



        handleRegistrationSubmit(e);



      };



    }



    if (form) {



      form.onsubmit = (e) => {



        e.preventDefault();



        handleRegistrationSubmit(e);



      };



    }







    if (changeBtn) {
      changeBtn.onclick = async () => {
        if (confirm("Changing patient profile will conclude the current testing session. Are you sure you want to proceed?")) {
          await Database.logoutPatient().catch(() => {});
          currentSubject = null;
          activeSessionId = null;
          try { localStorage.removeItem('mindspring_active_session'); } catch (e) {}
          if (headerInfo) headerInfo.classList.add('hidden');

          navigateToView(VIEWS.REGISTRATION);

          if (tabLogin && tabRegister && paneLogin && paneRegister) {
            tabLogin.classList.add('active');
            tabRegister.classList.remove('active');
            paneLogin.classList.remove('hidden');
            paneRegister.classList.add('hidden');
          }
        }
      };
    }
    // Password visibility toggle handler



    const pinVisBtn = document.getElementById('btn-toggle-pin-vis');



    const pinInput = document.getElementById('reg-pin');



    if (pinVisBtn && pinInput) {



      pinVisBtn.onclick = () => {



        if (pinInput.type === 'password') {



          pinInput.type = 'text';



          pinVisBtn.textContent = '🙈';



        } else {



          pinInput.type = 'password';



          pinVisBtn.textContent = '👁️';



        }



      };



    }



  }











  // ==========================================================================



  // GAME ROUTER & LAUNCHER



  // ==========================================================================







  function initGameLauncher() {



    // Nav menu buttons



    document.getElementById('nav-btn-home').onclick = () => {



      if (!currentSubject) {



        navigateToView(VIEWS.REGISTRATION);



      } else {



        navigateToView(VIEWS.HOME);



      }



    };







    document.getElementById('nav-btn-dashboard').onclick = () => {



      navigateToView(VIEWS.DASHBOARD);



    };







    const voiceNavBtn = document.getElementById('nav-btn-voice');



    if (voiceNavBtn) {



      voiceNavBtn.onclick = () => {



        navigateToView(VIEWS.VOICE);



      };



    }







    // Card Start play buttons



    document.querySelectorAll('.btn-game-start').forEach(btn => {



      btn.onclick = () => {



        const gameName = btn.getAttribute('data-game');



        launchGame(gameName);



      };



    });







    // Exit Gameplay button with full progress preservation

    document.getElementById('btn-leave-game').onclick = async () => {



      const isHindi = currentLang === 'hi-IN';



      const confirmMsg = isHindi



        ? "क्या आप खेल से बाहर निकलना चाहते हैं? आपका अब तक का स्तर और प्रगति सुरक्षित कर ली जाएगी।"



        : "Are you sure you want to exit? Your completed levels and progress will be saved.";







      if (confirm(confirmMsg)) {



        await exitActiveGameAndSave();



        navigateToView(VIEWS.HOME);



      }



    };







    // Final result buttons



    document.getElementById('btn-results-menu').onclick = () => {



      navigateToView(VIEWS.HOME);



    };







    document.getElementById('btn-results-retry').onclick = () => {



      launchGame(activeGame);



    };



  }







  async function exitActiveGameAndSave() {



    if (!activeGame) return;



    const currentGame = activeGame;







    try {



      let saved = null;



      switch (currentGame) {



        case 'shoppingtask':



          if (window.MindSpring && window.MindSpring.ShoppingTask && window.MindSpring.ShoppingTask.exitAndSave) {



            saved = window.MindSpring.ShoppingTask.exitAndSave();



          }



          break;



        case 'cookinggame':



          if (window.MindSpring && window.MindSpring.CookingGame && window.MindSpring.CookingGame.exitAndSave) {



            saved = window.MindSpring.CookingGame.exitAndSave();



          }



          break;



        case 'cardmatch':



          if (window.MindSpring && window.MindSpring.CardMatch && window.MindSpring.CardMatch.exitAndSave) {



            saved = window.MindSpring.CardMatch.exitAndSave();



          }



          break;



        case 'gridpuzzle':



          if (window.MindSpring && window.MindSpring.GridPuzzle && window.MindSpring.GridPuzzle.exitAndSave) {



            saved = window.MindSpring.GridPuzzle.exitAndSave();



          }



          break;



        case 'oddoneout':



          if (window.MindSpring && window.MindSpring.OddOneOut && window.MindSpring.OddOneOut.exitAndSave) {



            saved = window.MindSpring.OddOneOut.exitAndSave();



          }



          break;



        case 'memoryrecall':



          if (window.MindSpring && window.MindSpring.MemoryRecall && window.MindSpring.MemoryRecall.exitAndSave) {



            saved = window.MindSpring.MemoryRecall.exitAndSave();



          }



          break;



        case 'soundrecall':



          if (window.MindSpring && window.MindSpring.SoundRecall && window.MindSpring.SoundRecall.exitAndSave) {



            saved = window.MindSpring.SoundRecall.exitAndSave();



          }



          break;



        case 'digitspan':



          if (window.MindSpring && window.MindSpring.DigitSpan && window.MindSpring.DigitSpan.exitAndSave) {



            saved = window.MindSpring.DigitSpan.exitAndSave();



          }



          break;



        case 'spatialspan':



          if (window.MindSpring && window.MindSpring.SpatialSpan && window.MindSpring.SpatialSpan.exitAndSave) {



            saved = window.MindSpring.SpatialSpan.exitAndSave();



          }



          break;



      }







      if (saved && saved.trials && saved.trials.length > 0) {



        const saveKey = currentGame === 'digitspan' ? 'digitSpan' : currentGame;



        await saveGameData(saveKey, saved.trials, saved.summary);



      }



    } catch (err) {



      console.warn("exitActiveGameAndSave warning:", err);



    }







    clearAllActiveGameTimeouts();







    try {



      updateDailyLevelCards(currentLang);



      updateGameCardProgress();



    } catch (e) { }



  }







  function clearAllActiveGameTimeouts() {



    if (activeGame) {



      switch (activeGame) {



        case 'digitspan':



          if (DigitSpan.cleanup) DigitSpan.cleanup();



          break;



        case 'memoryrecall':



          if (MemoryRecall.cleanup) MemoryRecall.cleanup();



          break;



        case 'spatialspan':



          if (SpatialSpan.cleanup) SpatialSpan.cleanup();



          break;



        case 'cardmatch':



          if (CardMatch.cleanup) CardMatch.cleanup();



          break;



        case 'oddoneout':



          if (OddOneOut.cleanup) OddOneOut.cleanup();



          break;



        case 'soundrecall':



          if (SoundRecall.cleanup) SoundRecall.cleanup();



          break;



        case 'cookinggame':



          if (CookingGame.cleanup) CookingGame.cleanup();



          break;



        case 'shoppingtask':



          if (ShoppingTask.cleanup) ShoppingTask.cleanup();



          break;



        case 'gridpuzzle':



          if (GridPuzzle.cleanup) GridPuzzle.cleanup();



          break;



      }



      activeGame = null;



    }



  }







  /**



   * Launch a specific game workflow



   */



  function launchGame(gameName) {



    if (!currentSubject) {



      alert("Please register a subject before playing cognitive tasks.");



      navigateToView(VIEWS.REGISTRATION);



      return;



    }







    if (activeGame) {



      clearAllActiveGameTimeouts();



    }



    activeGame = gameName;



    navigateToView(VIEWS.GAMEPLAY);







    // Reset result action buttons so previous games (e.g. GridPuzzle) cannot leak overrides



    const btnResultsMenu = document.getElementById('btn-results-menu');



    if (btnResultsMenu) {



      btnResultsMenu.onclick = () => {



        navigateToView(VIEWS.HOME);



      };



    }



    const btnResultsRetry = document.getElementById('btn-results-retry');



    if (btnResultsRetry) {



      btnResultsRetry.onclick = () => {



        launchGame(activeGame);



      };



    }







    // Reset gameplay screen states



    document.getElementById('game-instructions-screen').classList.remove('hidden');



    document.getElementById('game-active-screen').classList.add('hidden');



    document.getElementById('game-results-screen').classList.add('hidden');







    const instrContainer = document.getElementById('game-instructions-screen');



    const activeContainer = document.getElementById('game-active-screen');



    const resultsContainer = document.getElementById('game-results-screen');







    // Launch proper engine



    switch (gameName) {



      case 'digitspan':



        DigitSpan.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('digitSpan', trials, summary);



        });



        break;



      case 'memoryrecall':



        MemoryRecall.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('memoryrecall', trials, summary);



        });



        break;



      case 'spatialspan':



        SpatialSpan.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('spatialspan', trials, summary);



        });



        break;



      case 'cardmatch':



        CardMatch.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('cardmatch', trials, summary);



        });



        break;



      case 'oddoneout':



        OddOneOut.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('oddoneout', trials, summary);



        });



        break;



      case 'soundrecall':



        SoundRecall.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('soundrecall', trials, summary);



        });



        break;



      case 'cookinggame':



        CookingGame.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('cookinggame', trials, summary);



        });



        break;



      case 'shoppingtask':



        ShoppingTask.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('shoppingtask', trials, summary);



        });



        break;



      case 'gridpuzzle':



        GridPuzzle.init(instrContainer, activeContainer, resultsContainer, async (trials, summary) => {



          await saveGameData('gridpuzzle', trials, summary);



        });



        break;



    }



  }







  /**



   * Appends gameplay results into session database



   */



  async function saveGameData(gameKey, trials, summary) {



    if (!currentSubject) return;







    // 1. Instantly render post-game dashboard analytics on screen (0ms UI latency)

    // ONLY when the game results screen is actually visible (skip during mid-game auto-saves)

    const gameplayView = document.getElementById('view-gameplay');

    const resultsScreenEl = document.getElementById('game-results-screen');

    const isResultsScreenVisible =

      gameplayView && !gameplayView.classList.contains('hidden') &&

      resultsScreenEl && !resultsScreenEl.classList.contains('hidden');

    if (isResultsScreenVisible) {

      try {



        renderPostGameDashboard(gameKey, trials, summary);



      } catch (err) {



        console.warn("Post-game dashboard render warning:", err);



      }

    }







    // 2. Ensure currentSubject object structure



    activeSessionId = currentSubject.sessionId || activeSessionId || ('MS-' + Date.now());



    currentSubject.sessionId = activeSessionId;



    currentSubject.trials = currentSubject.trials || {};



    currentSubject.summary = currentSubject.summary || {};







    // 3. Update trials log



    if (Array.isArray(trials) && trials.length > 0) {



      currentSubject.trials[gameKey] = trials;



      if (gameKey === 'digitSpan' || gameKey === 'digitspan') {



        currentSubject.trials['digitSpan'] = trials;



        currentSubject.trials['digitspan'] = trials;



      }



    }







    // 4. Merge summary stats



    if (summary && typeof summary === 'object') {



      Object.assign(currentSubject.summary, summary);



    }







    // 5. Save to backend database API
    try {
      const saveRes = await Database.saveSession(currentSubject);
      if (saveRes && saveRes.status === 401) {
        console.warn('Patient session expired; please log in again to sync new trials.');
      }
    } catch (e) {
      console.warn('Backend save session warning:', e);
    }
    // 7. Refresh dashboard views if active



    try {



      if (selectedSessionId === currentSubject.sessionId) {



        await loadSessionDetails(currentSubject.sessionId);



      }



    } catch (e) { }







    // 8. Instantly refresh home game card progress bars & daily level labels



    try {



      updateGameCardProgress();



      updateDailyLevelCards(currentLang);



    } catch (e) { }



  }







  /**



   * Renders celebratory post-game telemetry dashboard on game completion screen



   */



  // [LEGACY RETIRED - Modern Image 2 hero dashboard is rendered by active renderPostGameDashboard at end of file]
  function _legacyRenderPostGameDashboard(gameKey, trials, summary) {



    const resultsContainer = document.getElementById('game-results-screen');



    const statsBox = document.getElementById('results-stats-container');



    if (!resultsContainer || !statsBox) return;







    // Show results container, hide instructions & active arena



    document.getElementById('game-instructions-screen').classList.add('hidden');



    document.getElementById('game-active-screen').classList.add('hidden');



    resultsContainer.classList.remove('hidden');







    // 1. Calculate trial analytics



    let totalTrials = Array.isArray(trials) ? trials.length : 0;



    let correctCount = 0;



    let accuracySum = 0;



    let latencies = [];







    if (Array.isArray(trials)) {



      trials.forEach(t => {



        let tAcc = 100;



        if (t.accuracyPct !== undefined) {



          tAcc = t.accuracyPct;



        } else if (t.errors !== undefined || t.errorsInRound !== undefined) {



          const errs = t.errors !== undefined ? t.errors : (t.errorsInRound || 0);



          const skips = t.skippedCount || 0;



          const total = t.steps || (t.peopleCount ? t.peopleCount * t.itemsPerSeat : 0) || t.targetCount || 1;



          tAcc = Math.max(0, Math.round(((total - errs - skips) / total) * 100));



        } else if (t.correct === false || t.isCorrect === false) {



          tAcc = 0;



        }







        accuracySum += tAcc;



        if (tAcc === 100 && (t.correct !== false)) correctCount++;







        if (t.responseTimeMs || t.latencyMs || t.timeSpentMs || t.duration) {



          latencies.push(t.responseTimeMs || t.latencyMs || t.timeSpentMs || t.duration);



        }



      });



    }







    let accuracyPct = totalTrials > 0 ? Math.round(accuracySum / totalTrials) : 85;



    if (summary && summary.oddoneoutAccuracy !== undefined && gameKey === 'oddoneout') {



      accuracyPct = Math.round(summary.oddoneoutAccuracy);



    }







    let avgLatency = latencies.length > 0



      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)



      : 1850;







    // 2. Achievement Badge Banner logic



    let badgeText = "🏆 LEVEL CLEARED! OUTSTANDING MEMORY!";



    let badgeStyle = "";



    if (accuracyPct >= 90) {



      badgeText = "🌟 PERFECT RECALL! LEVEL MASTERED! 🌟";



    } else if (accuracyPct >= 70) {



      badgeText = "🎯 EXCELLENT FOCUS! HIGH SCORE UNLOCKED! 🎯";



    } else {



      badgeText = "💡 GOOD EXERCISE! GREAT PROGRESS! 💡";



      badgeStyle = "style='background: linear-gradient(135deg, #10b981, #059669);'";



    }







    // 3. SVG Accuracy Circular Gauge Calculation (Radius = 52, Circumference = 326.72)



    const circumference = 326.72;



    const strokeDashoffset = circumference - (circumference * accuracyPct / 100);







    // 4. SVG Response Latency Trend Line Graph



    let pointsString = "";



    let dotsSvg = "";



    if (latencies.length > 0) {



      const minL = Math.min(...latencies, 500);



      const maxL = Math.max(...latencies, 4000);



      const width = 280;



      const height = 70;



      const step = latencies.length > 1 ? width / (latencies.length - 1) : width / 2;







      pointsString = latencies.map((l, i) => {



        const x = Math.round(i * step);



        const normY = (l - minL) / (maxL - minL || 1);



        const y = Math.round(height - normY * (height - 15) - 5);



        dotsSvg += `<circle cx="${x}" cy="${y}" r="4" fill="#38bdf8" stroke="#ffffff" stroke-width="2"><title>Trial ${i + 1}: ${l}ms</title></circle>`;



        return `${x},${y}`;



      }).join(" ");



    } else {



      pointsString = "0,45 70,25 140,40 210,20 280,30";



      dotsSvg = `<circle cx="140" cy="40" r="4" fill="#38bdf8" stroke="#ffffff" stroke-width="2"></circle>`;



    }







    // Render HTML



    statsBox.innerHTML = `



      <div style="text-align: center; margin-bottom: 1rem;">



        <span class="badge-gold-banner" ${badgeStyle}>${badgeText}</span>



      </div>







      <div class="post-game-dashboard-container">



        <!-- Card 1: Accuracy Gauge -->



        <div class="post-game-card">



          <h4 style="margin: 0 0 1rem 0; font-size: 0.9rem; color: var(--text-secondary);">ACCURACY RATE</h4>



          <div class="gauge-wrapper">



            <svg class="accuracy-gauge-svg" viewBox="0 0 120 120">



              <circle class="gauge-bg" cx="60" cy="60" r="52"></circle>



              <circle class="gauge-fill" id="animated-gauge-fill" cx="60" cy="60" r="52" style="stroke-dashoffset: ${circumference};"></circle>



            </svg>



            <div class="gauge-text-center">${accuracyPct}%</div>



          </div>



          <span style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">${correctCount} of ${totalTrials || 1} trials correct</span>



        </div>







        <!-- Card 2: Response Latency Trend Graph -->



        <div class="post-game-card">



          <h4 style="margin: 0 0 0.5rem 0; font-size: 0.9rem; color: var(--text-secondary);">REACTION TIME TREND (ms)</h4>



          <div style="font-size: 1.4rem; font-weight: 700; color: var(--primary); margin-bottom: 4px;">



            ${avgLatency} <span style="font-size: 0.85rem; font-weight: 500; color: var(--text-muted);">ms avg</span>



          </div>



          <div class="latency-chart-box">



            <svg class="latency-svg-chart" viewBox="0 0 280 80">



              <defs>



                <linearGradient id="latencyGrad" x1="0%" y1="0%" x2="0%" y2="100%">



                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.4"/>



                  <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>



                </linearGradient>



              </defs>



              <polyline points="${pointsString}" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>



              ${dotsSvg}



            </svg>



          </div>



          <span style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">Trial Latency Metrics</span>



        </div>



      </div>



    `;







    // Trigger smooth circular SVG fill animation on next frame



    requestAnimationFrame(() => {



      setTimeout(() => {



        const fillCircle = document.getElementById('animated-gauge-fill');



        if (fillCircle) {



          fillCircle.style.strokeDashoffset = strokeDashoffset;



        }



      }, 50);



    });







    // Update level progress fill bars on home view cards



    updateGameCardProgress();



  }







  /**



   * Dynamically updates the level progress fill bars on game selector cards



   */



  function updateGameCardProgress() {



    updateDailyLevelCards(currentLang);



    if (!currentSubject) return;







    const glassNameEl = document.getElementById('glass-patient-display-name');



    if (glassNameEl) {



      glassNameEl.textContent = currentSubject.nickname || currentSubject.subjectId || 'Patient';



    }







    const sum = currentSubject.summary || {};



    const trials = currentSubject.trials || {};







    const progressMap = {



      digitspan: Math.min(100, Math.round(((sum.digitSpanMaxForward || 0) / 9) * 100)),



      memoryrecall: Math.min(100, Math.round(((sum.memoryRecallMax || 0) / 6) * 100)),



      spatialspan: Math.min(100, Math.round(((sum.spatialSpanMax || 0) / 9) * 100)),



      cardmatch: Math.min(100, Math.round(((sum.cardMatchMax || 0) / 4) * 100)),



      oddoneout: Math.min(100, Math.round(sum.oddoneoutAccuracy !== undefined ? sum.oddoneoutAccuracy : ((Array.isArray(trials.oddoneout) && trials.oddoneout.length > 0) ? 75 : 0))),



      soundrecall: Math.min(100, Math.round(((sum.soundRecallMax || 0) / 9) * 100)),



      cookinggame: Math.min(100, Math.round(((sum.cookingGameMax || 0) / 3) * 100)),



      shoppingtask: Math.min(100, Math.round(((sum.shoppingTaskMax || 0) / 3) * 100)),



      gridpuzzle: Math.min(100, Math.round(((sum.gridPuzzleMax || 0) / 3) * 100)),



      tablepreptask: Math.min(100, Math.round(((sum.tablePrepTaskMax || 0) / 3) * 100))



    };







    Object.keys(progressMap).forEach(gameKey => {



      const pct = progressMap[gameKey];



      const fillEl = document.getElementById(`card-progress-fill-${gameKey}`);



      const pctEl = document.getElementById(`card-progress-pct-${gameKey}`);







      if (fillEl) fillEl.style.width = `${pct}%`;



      if (pctEl) pctEl.textContent = `${pct}%`;



    });



  }







  /**



   * Initializes interactive Voice Assistant in Feedback section & Web Speech TTS



   */



  function initMascotAssistant() {



    const feedbackBubble = document.getElementById('feedback-mascot-speech-bubble');



    const feedbackSoundwave = document.getElementById('feedback-mascot-soundwave');



    const feedbackChips = document.querySelectorAll('.feedback-prompt-chip');



    const feedbackAvatar = document.getElementById('feedback-mascot-avatar');



    const readPromptBtn = document.getElementById('btn-feedback-read-prompt');



    const commentsInput = document.getElementById('txt-voice-feedback-comments');







    let ttsTimeout = null;







    function speakFeedbackAssistant(text, lang) {



      if (!text) return;







      if (feedbackBubble) {



        feedbackBubble.textContent = `"${text}"`;



      }







      if (feedbackSoundwave) feedbackSoundwave.classList.remove('hidden');







      if ('speechSynthesis' in window) {



        window.speechSynthesis.cancel();



        const utterance = new SpeechSynthesisUtterance(text);



        utterance.lang = lang || currentLang || 'hi-IN';



        utterance.rate = 0.88; // Elderly friendly cadence







        utterance.onend = () => {



          if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



        };



        utterance.onerror = () => {



          if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



        };







        window.speechSynthesis.speak(utterance);



      }







      if (ttsTimeout) clearTimeout(ttsTimeout);



      ttsTimeout = setTimeout(() => {



        if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



      }, 5000);



    }







    // Avatar click greeting



    if (feedbackAvatar) {



      feedbackAvatar.onclick = () => {



        const greeting = currentLang === 'hi-IN'



          ? "नमस्ते! मैं आपका माइंडस्प्रिंग फीडबैक सहायक हूँ। कृपया बताएं कि आवाज़ सहायता आपको कैसी लगी!"



          : "Hello! I am your MindSpring Feedback Assistant. Please tell me how your voice assistance experience was!";



        speakFeedbackAssistant(greeting, currentLang);



      };



    }







    // Read instructions aloud for elderly patients



    if (readPromptBtn) {



      readPromptBtn.onclick = () => {



        const promptText = currentLang === 'hi-IN'



          ? "माइंडस्प्रिंग गाइड आज आपके लिए कितना मददगार रहा? नीचे सितारे चुनें, सुझाव पर टैप करें या माइक बटन दबाकर बोलें।"



          : "How helpful was MindSpring Guide today? Select your star rating, tap quick suggestions, or press the microphone button to speak your feedback.";



        speakFeedbackAssistant(promptText, currentLang);



      };



    }







    // Prompt chips for feedback



    feedbackChips.forEach(chip => {



      chip.onclick = () => {



        const isHi = currentLang === 'hi-IN';



        const speakText = isHi



          ? (chip.getAttribute('data-speak-hi') || chip.textContent)



          : (chip.getAttribute('data-speak-en') || chip.textContent);



        const presetText = chip.getAttribute('data-text') || speakText;



        const checkId = chip.getAttribute('data-check');



        const starsVal = chip.getAttribute('data-stars');







        // Speak aloud



        speakFeedbackAssistant(speakText, currentLang);







        // Check criteria checkbox if applicable



        if (checkId) {



          const chk = document.getElementById(checkId);



          if (chk) chk.checked = true;



        }







        // Set star rating if applicable



        if (starsVal) {



          const targetStar = document.querySelector(`.star-item[data-value="${starsVal}"]`);



          if (targetStar) targetStar.click();



        }







        // Append or set text in comments



        if (commentsInput) {



          if (commentsInput.value.trim().length > 0) {



            if (!commentsInput.value.includes(presetText)) {



              commentsInput.value += ` | ${presetText}`;



            }



          } else {



            commentsInput.value = presetText;



          }



        }



      };



    });



  }











  // ==========================================================================



  // RESEARCHER DASHBOARD & VISUALIZATION ENGINE (SVG CHARTS)



  // ==========================================================================



  let selectedSessionId = null;



  let isAdminUnlocked = false;
  let currentAdmin = null;
  let adminStatusReadyPromise = null;

  function initAdminAuthModals() {
    const btnToggleAdmin = document.getElementById('btn-toggle-admin-portal');
    const loginModal = document.getElementById('dialog-admin-login');
    const closeLoginBtn = document.getElementById('btn-close-admin-login');
    const cancelLoginBtn = document.getElementById('btn-cancel-admin-login');
    const loginForm = document.getElementById('form-admin-login');
    const loginError = document.getElementById('admin-login-error');

    const passModal = document.getElementById('dialog-change-admin-password');
    const closePassBtn = document.getElementById('btn-close-change-pass-modal');
    const cancelPassBtn = document.getElementById('btn-cancel-change-pass');
    const passNotice = document.getElementById('admin-change-pass-notice');
    const passForm = document.getElementById('form-change-admin-password');
    const passError = document.getElementById('admin-change-pass-error');
    let isMandatoryPassChange = false;

    function openChangeAdminPassModal({ mandatory = false } = {}) {
      if (!passModal || !currentAdmin) return;
      isMandatoryPassChange = Boolean(mandatory);
      const targetLabel = document.getElementById('admin-pass-target-label');
      if (targetLabel) targetLabel.textContent = `Editing Password for: ${currentAdmin.name || 'Master Admin'}`;
      const elCur = document.getElementById('pass-current');
      const elNew = document.getElementById('pass-new');
      const elConf = document.getElementById('pass-confirm');
      if (elCur) elCur.value = '';
      if (elNew) elNew.value = '';
      if (elConf) elConf.value = '';
      if (passError) passError.textContent = '';

      if (passNotice) {
        if (isMandatoryPassChange) {
          passNotice.textContent = '⚠️ First-time Security Setup: You logged in with default PIN 9999. Enter 9999 below and choose your own private password.';
          passNotice.classList.remove('hidden');
        } else {
          passNotice.textContent = '';
          passNotice.classList.add('hidden');
        }
      }
      if (closePassBtn) closePassBtn.classList.toggle('hidden', isMandatoryPassChange);
      if (cancelPassBtn) cancelPassBtn.classList.toggle('hidden', isMandatoryPassChange);

      passModal.classList.remove('hidden');
      if (elCur) elCur.focus();
    }
    window._mindspringOpenAdminPassModal = openChangeAdminPassModal;

    // Admin: Reset Patient 4-Digit PIN Modal
    const resetPatModal = document.getElementById('dialog-reset-patient-pin');
    const closeResetPatBtn = document.getElementById('btn-close-reset-patient-pin');
    const cancelResetPatBtn = document.getElementById('btn-cancel-reset-patient-pin');
    const resetPatForm = document.getElementById('form-reset-patient-pin');
    const resetPatErr = document.getElementById('reset-patient-pin-error');
    const resetPatLbl = document.getElementById('reset-patient-pin-label');
    let resetTargetSessionId = null;

    openResetPatientPinModalRef = (sessionId, patientName) => {
      if (!resetPatModal || !isAdminUnlocked) return;
      resetTargetSessionId = sessionId;
      if (resetPatLbl) resetPatLbl.textContent = `Patient: ${patientName || sessionId}`;
      const p1 = document.getElementById('admin-reset-patient-new-pin');
      const p2 = document.getElementById('admin-reset-patient-confirm-pin');
      if (p1) p1.value = '';
      if (p2) p2.value = '';
      if (resetPatErr) resetPatErr.textContent = '';
      resetPatModal.classList.remove('hidden');
      if (p1) p1.focus();
    };

    const closeResetPatModal = () => {
      resetTargetSessionId = null;
      if (resetPatModal) resetPatModal.classList.add('hidden');
    };
    if (closeResetPatBtn) closeResetPatBtn.onclick = closeResetPatModal;
    if (cancelResetPatBtn) cancelResetPatBtn.onclick = closeResetPatModal;

    if (resetPatForm) {
      resetPatForm.onsubmit = async (e) => {
        e.preventDefault();
        if (resetPatErr) resetPatErr.textContent = '';
        if (!resetTargetSessionId) return;

        const p1 = elVal('admin-reset-patient-new-pin').trim();
        const p2 = elVal('admin-reset-patient-confirm-pin').trim();

        if (!/^\d{4}$/.test(p1)) {
          if (resetPatErr) resetPatErr.textContent = 'New PIN must be exactly 4 numeric digits.';
          return;
        }
        if (p1 !== p2) {
          if (resetPatErr) resetPatErr.textContent = 'PINs do not match.';
          return;
        }

        const res = await Database.resetPatientPinByAdmin(resetTargetSessionId, p1);
        if (!res || !res.success) {
          if (resetPatErr) resetPatErr.textContent = (res && res.error) ? res.error : 'Could not update patient PIN.';
          return;
        }
        closeResetPatModal();
        alert(`✅ ${res.message || 'Patient PIN updated.'}`);
      };
    }

    // Admin Portal Unlock / Lock button
    if (btnToggleAdmin) {
      btnToggleAdmin.onclick = async () => {
        if (isAdminUnlocked) {
          await Database.logoutAdmin().catch(() => {});
          isAdminUnlocked = false;
          currentAdmin = null;
          if (adminDashboardPollInterval) {
            clearInterval(adminDashboardPollInterval);
            adminDashboardPollInterval = null;
          }
          await renderDashboardList();
        } else {
          if (loginError) loginError.textContent = '';
          const pinInput = document.getElementById('admin-input-pin');
          if (pinInput) pinInput.value = '';
          if (loginModal) loginModal.classList.remove('hidden');
          if (pinInput) pinInput.focus();
        }
      };
    }

    if (closeLoginBtn) closeLoginBtn.onclick = () => loginModal && loginModal.classList.add('hidden');
    if (cancelLoginBtn) cancelLoginBtn.onclick = () => loginModal && loginModal.classList.add('hidden');

    const toggleVisBtn = document.getElementById('btn-toggle-admin-login-vis');
    const adminPinInput = document.getElementById('admin-input-pin');
    if (toggleVisBtn && adminPinInput) {
      toggleVisBtn.onclick = () => {
        if (adminPinInput.type === 'password') {
          adminPinInput.type = 'text';
          toggleVisBtn.textContent = '🙈';
        } else {
          adminPinInput.type = 'password';
          toggleVisBtn.textContent = '👁️';
        }
      };
    }

    // Submit Admin Login Form (Server-Verified HttpOnly Session)
    if (loginForm) {
      loginForm.onsubmit = async (e) => {
        e.preventDefault();
        if (loginError) loginError.textContent = '';

        const enteredPin = elVal('admin-input-pin').trim();

        if (!enteredPin) {
          if (loginError) loginError.textContent = 'Please enter the Admin password.';
          return;
        }

        const res = await Database.loginAdmin(enteredPin);
        if (!res || !res.success || !res.admin) {
          if (loginError) loginError.textContent = (res && res.error) ? `❌ ${res.error}` : '❌ Incorrect Password. Please try again.';
          return;
        }

        currentAdmin = res.admin;
        isAdminUnlocked = true;
        if (loginModal) loginModal.classList.add('hidden');

        await renderDashboardList();

        const dashEl = document.getElementById(VIEWS.DASHBOARD);
        if (dashEl && !dashEl.classList.contains('hidden') && !adminDashboardPollInterval) {
          adminDashboardPollInterval = setInterval(() => {
            const d = document.getElementById(VIEWS.DASHBOARD);
            const openModal = document.querySelector('.dialog-overlay:not(.hidden)');
            if (isAdminUnlocked && d && !d.classList.contains('hidden') && !openModal) {
              const q = elVal('dashboard-search').trim();
              renderDashboardList(q).catch(() => {});
            }
          }, 20000);
        }

        if (currentAdmin.isDefaultPin) {
          openChangeAdminPassModal({ mandatory: true });
        }
      };
    }

    if (closePassBtn) closePassBtn.onclick = () => { if (!isMandatoryPassChange && passModal) passModal.classList.add('hidden'); };
    if (cancelPassBtn) cancelPassBtn.onclick = () => { if (!isMandatoryPassChange && passModal) passModal.classList.add('hidden'); };

    if (passForm) {
      passForm.onsubmit = async (e) => {
        e.preventDefault();
        if (passError) passError.textContent = '';

        const currentPass = elVal('pass-current').trim();
        const newPass = elVal('pass-new').trim();
        const confirmPass = elVal('pass-confirm').trim();

        if (!newPass || newPass.length < 4) {
          if (passError) passError.textContent = '❌ New password must be at least 4 characters.';
          return;
        }
        if (newPass === '9999') {
          if (passError) passError.textContent = "❌ Please choose a private password instead of default '9999'.";
          return;
        }
        if (newPass !== confirmPass) {
          if (passError) passError.textContent = '❌ New password and confirmation do not match.';
          return;
        }

        const res = await Database.changeAdminPassword(currentPass, newPass);
        if (!res || !res.success) {
          if (passError) passError.textContent = (res && res.error) ? `❌ ${res.error}` : '❌ Failed to update password.';
          return;
        }

        currentAdmin = res.admin || currentAdmin;
        isMandatoryPassChange = false;
        if (closePassBtn) closePassBtn.classList.remove('hidden');
        if (cancelPassBtn) cancelPassBtn.classList.remove('hidden');
        if (passNotice) {
          passNotice.textContent = '';
          passNotice.classList.add('hidden');
        }

        document.getElementById('pass-current').value = '';
        document.getElementById('pass-new').value = '';
        document.getElementById('pass-confirm').value = '';

        if (passModal) passModal.classList.add('hidden');
        await renderDashboardList();
        alert('✅ Password updated securely on the shared server!');
      };
    }
  }
  function initDashboard() {



    initAdminAuthModals();







    const searchInput = document.getElementById('dashboard-search');







    // Search filter



    if (searchInput) {



      searchInput.oninput = async () => {



        await renderDashboardList(searchInput.value.trim());



      };



    }







    // Bulk actions



    const btnExportJson = document.getElementById('btn-export-all-json');



    if (btnExportJson) {



      btnExportJson.onclick = async () => {



        await Database.exportAllToJSON();



      };



    }







    const btnExportCsv = document.getElementById('btn-export-all-summary-csv');



    if (btnExportCsv) {



      btnExportCsv.onclick = async () => {



        await Database.exportSessionsToCSV();



      };



    }







    const btnClearDb = document.getElementById('btn-clear-db');



    if (btnClearDb) {



      btnClearDb.onclick = () => {



        showDialogConfirm(



          "Permanently Wipe Database?",



          "This will delete ALL recorded subjects and trials from the server. Make sure you have exported your backups first!",



          async () => {



            await Database.clearAll();



            selectedSessionId = null;



            document.getElementById('dashboard-session-detail').classList.add('hidden');



            document.getElementById('dashboard-no-selection').classList.remove('hidden');



            await renderDashboardList();



          }



        );



      };



    }







    // Sub-tab selectors



    document.querySelectorAll('.tabs-nav .tab-btn').forEach(btn => {



      btn.onclick = () => {



        document.querySelectorAll('.tabs-nav .tab-btn').forEach(b => b.classList.remove('active-tab'));



        document.querySelectorAll('.tabs-content-pane .tab-pane').forEach(p => p.classList.remove('active-pane'));







        btn.classList.add('active-tab');



        const targetTab = btn.getAttribute('data-tab');



        const pane = document.getElementById(targetTab);



        if (pane) pane.classList.add('active-pane');



      };



    });



  }







  function showDialogConfirm(title, message, onConfirm) {



    if (window.confirm(`${title}\n\n${message}`)) {



      if (typeof onConfirm === 'function') {



        onConfirm();



      }



    }



  }







  /**



   * Refreshes the left sidebar list of subjects



   */



  async function renderDashboardList(filterQuery = '') {
    if (adminStatusReadyPromise) {
      try { await adminStatusReadyPromise; } catch (e) {}
    }
    const list = document.getElementById('session-list');
    if (!list) return;
    list.innerHTML = '';

    const sidebarTitle = document.getElementById('dashboard-sidebar-title');
    const adminBanner = document.getElementById('admin-mode-banner');
    const adminActions = document.getElementById('sidebar-admin-actions');
    const searchWrapper = document.getElementById('sidebar-search-wrapper');
    const btnToggleAdmin = document.getElementById('btn-toggle-admin-portal');
    const detailPane = document.getElementById('dashboard-session-detail');
    const noSelPane = document.getElementById('dashboard-no-selection');

    let sessions = [];

    if (isAdminUnlocked) {
      const adminNameStr = (currentAdmin && currentAdmin.name) ? currentAdmin.name : 'Master Admin';
      if (sidebarTitle) sidebarTitle.textContent = 'Admin Portal - All Patient Profiles';
      if (adminActions) adminActions.classList.remove('hidden');
      if (searchWrapper) searchWrapper.classList.remove('hidden');
      if (btnToggleAdmin) btnToggleAdmin.textContent = '🔓 Admin Active';

      if (adminBanner) {
        adminBanner.innerHTML = `
          <span>🔓 <strong>${escapeHtmlStr(adminNameStr)} Active</strong></span>
          <div style="display: flex; flex-wrap: wrap; gap: 4px;">
            <button id="btn-sync-admin-dashboard" class="btn btn-xs btn-outline" style="font-size:0.75rem; padding: 2px 6px;" title="Refresh patient records from server">🔄 Sync</button>
            <button id="btn-change-admin-pin" class="btn btn-xs btn-outline" style="font-size:0.75rem; padding: 2px 6px;" title="Change Admin Password">⚙️ Password</button>
            <button id="btn-lock-admin" class="btn btn-xs btn-outline" style="font-size:0.75rem; padding: 2px 6px;">🔒 Lock</button>
          </div>
        `;
        adminBanner.classList.remove('hidden');

        const syncBtn = document.getElementById('btn-sync-admin-dashboard');
        const passBtn = document.getElementById('btn-change-admin-pin');
        const lockBtn = document.getElementById('btn-lock-admin');

        if (syncBtn) {
          syncBtn.onclick = async () => {
            syncBtn.disabled = true;
            syncBtn.textContent = '⏳ Syncing';
            await renderDashboardList(elVal('dashboard-search').trim());
          };
        }
        if (passBtn) {
          passBtn.onclick = () => {
            if (typeof window._mindspringOpenAdminPassModal === 'function') {
              window._mindspringOpenAdminPassModal({ mandatory: Boolean(currentAdmin && currentAdmin.isDefaultPin) });
            }
          };
        }
        if (lockBtn) {
          lockBtn.onclick = async () => {
            await Database.logoutAdmin().catch(() => {});
            isAdminUnlocked = false;
            currentAdmin = null;
            if (adminDashboardPollInterval) {
              clearInterval(adminDashboardPollInterval);
              adminDashboardPollInterval = null;
            }
            await renderDashboardList();
          };
        }
      }

      let serverSessions = [];
      let serverProfiles = [];
      try { serverSessions = await Database.getAllSessions(); } catch (e) {}
      try { serverProfiles = await Database.getProfiles(); } catch (e) {}
      if (!Array.isArray(serverSessions)) serverSessions = [];
      if (!Array.isArray(serverProfiles)) serverProfiles = [];

      const sessionMap = new Map();
      serverSessions.forEach(s => { if (s && s.sessionId) sessionMap.set(s.sessionId, s); });
      serverProfiles.forEach(p => {
        if (!p || !p.sessionId || sessionMap.has(p.sessionId)) return;
        sessionMap.set(p.sessionId, {
          ...p,
          trials: p.trials || {
            digitSpan: [], memoryrecall: [], spatialspan: [],
            cardmatch: [], oddoneout: [], soundrecall: [],
            cookinggame: [], shoppingtask: [], tablepreptask: [], gridpuzzle: []
          }
        });
      });

      sessions = Array.from(sessionMap.values()).sort(
        (a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0)
      );

      if (currentAdmin && currentAdmin.isDefaultPin && typeof window._mindspringOpenAdminPassModal === 'function') {
        const passModalEl = document.getElementById('dialog-change-admin-password');
        if (passModalEl && passModalEl.classList.contains('hidden')) {
          window._mindspringOpenAdminPassModal({ mandatory: true });
        }
      }
    } else if (currentSubject) {
      if (sidebarTitle) sidebarTitle.textContent = 'Active Patient Dashboard';
      if (adminBanner) adminBanner.classList.add('hidden');
      if (adminActions) adminActions.classList.add('hidden');
      if (searchWrapper) searchWrapper.classList.add('hidden');
      if (btnToggleAdmin) btnToggleAdmin.textContent = '🔐 Admin Portal';

      let ownSession = currentSubject;
      if (currentSubject.sessionId) {
        try {
          const freshOwn = await Database.getSession(currentSubject.sessionId);
          if (freshOwn && freshOwn.sessionId) {
            ownSession = freshOwn;
            currentSubject = freshOwn;
          }
        } catch (e) {}
      }
      sessions = [ownSession];
    } else {
      if (sidebarTitle) sidebarTitle.textContent = 'Patient Dashboard (Privacy Protected)';
      if (adminBanner) adminBanner.classList.add('hidden');
      if (adminActions) adminActions.classList.add('hidden');
      if (searchWrapper) searchWrapper.classList.add('hidden');
      if (btnToggleAdmin) btnToggleAdmin.textContent = '🔐 Admin Portal';
      sessions = [];
    }

    if (sessions.length === 0) {
      if (!isAdminUnlocked && !currentSubject) {
        list.innerHTML = `
          <li style="padding: 2rem 1rem; text-align: center; color: var(--text-secondary); list-style: none;">
            <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🔒</div>
            <div style="font-weight: 700; color: var(--text-primary); font-size: 1rem;">Admin Portal Access Only</div>
            <div style="font-size: 0.82rem; margin-top: 6px; line-height: 1.45; opacity: 0.85;">
              To protect patient privacy, registered profiles are accessible in the <strong>Admin Portal</strong> only.
            </div>
            <button id="btn-open-admin-from-list" class="btn btn-primary btn-sm" style="margin-top: 1rem; width: 100%; justify-content: center;">
              🔑 Unlock Admin Portal
            </button>
          </li>
        `;
        const openAdminBtn = document.getElementById('btn-open-admin-from-list');
        if (openAdminBtn && btnToggleAdmin) {
          openAdminBtn.onclick = () => btnToggleAdmin.click();
        }
      } else {
        list.innerHTML = `
          <li style="padding: 2rem 1rem; text-align: center; color: var(--text-secondary); opacity: 0.8; list-style: none;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">📂</div>
            <div style="font-weight: 600;">No Patient Records Found</div>
            <div style="font-size: 0.8rem; margin-top: 4px;">Registered patients and game sessions will appear here.</div>
          </li>
        `;
      }

      selectedSessionId = null;
      if (detailPane) detailPane.classList.add('hidden');
      if (noSelPane) {
        if (!isAdminUnlocked && !currentSubject) {
          noSelPane.innerHTML = `
            <div style="text-align: center; padding: 3.5rem 1.5rem;">
              <div style="font-size: 3.5rem; margin-bottom: 1rem;">🛡️</div>
              <h3 style="color: var(--primary); margin-bottom: 0.5rem;">Patient Data Privacy Active</h3>
              <p style="max-width: 520px; margin: 0 auto 1.5rem auto; color: var(--text-muted); font-size: 0.95rem; line-height: 1.5;">
                Individual patient records and cognitive telemetry are shown only for the active logged-in patient or to the signed-in <strong>Admin</strong>.
              </p>
              <button id="btn-open-admin-hero-prompt" class="btn btn-primary btn-lg" style="margin-top: 0.5rem;">
                🔐 Unlock Admin Portal to View Profiles
              </button>
            </div>
          `;
          const heroBtn = document.getElementById('btn-open-admin-hero-prompt');
          if (heroBtn && btnToggleAdmin) {
            heroBtn.onclick = () => btnToggleAdmin.click();
          }
        } else {
          noSelPane.innerHTML = `
            <div style="text-align: center; padding: 3rem 1.5rem;">
              <div style="font-size: 3rem; margin-bottom: 1rem;">📊</div>
              <h3 style="color: var(--primary); margin-bottom: 0.5rem;">Select a Patient Profile</h3>
              <p style="color: var(--text-muted);">Choose a patient record from the sidebar list to view cognitive telemetry.</p>
            </div>
          `;
        }
        noSelPane.classList.remove('hidden');
      }
      return;
    }

    const q = (filterQuery || '').toLowerCase().trim();
    const filtered = sessions.filter(s => {
      if (!s) return false;
      const name = String(s.name || '').toLowerCase();
      const sub = String(s.subjectId || '').toLowerCase();
      const nick = String(s.nickname || '').toLowerCase();
      const phone = String(s.mobile || s.phone || '').toLowerCase();
      return name.includes(q) || sub.includes(q) || nick.includes(q) || phone.includes(q);
    });

    if (filtered.length === 0) {
      list.innerHTML = '<li class="empty-list-message" style="padding: 1rem; text-align: center; color: var(--text-muted);">No matching patient records found.</li>';
      return;
    }

    if (!selectedSessionId || !filtered.some(s => s.sessionId === selectedSessionId)) {
      selectedSessionId = filtered[0].sessionId;
    }

    filtered.forEach(session => {
      const li = document.createElement('li');
      li.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:10px; padding:0.75rem; margin-bottom:0.5rem; border-radius:8px; border:1px solid var(--border-color); background:var(--bg-card); cursor:pointer;';

      if (session.sessionId === selectedSessionId) {
        li.className = 'active-session';
        li.style.borderColor = 'var(--primary)';
        li.style.background = 'rgba(45, 106, 79, 0.12)';
      }

      const displayName = session.name || session.nickname || session.subjectId || 'Patient';
      const phoneStr = session.mobile || session.phone || '';
      const phoneDisplay = phoneStr ? ` • 📱 ${escapeHtmlStr(phoneStr)}` : '';
      const dateStr = session.timestamp ? new Date(session.timestamp).toLocaleDateString() : 'Recorded';

      const deleteBtnHTML = isAdminUnlocked
        ? '<button class="btn-delete-session" title="Delete patient record" style="background: transparent; border: none; cursor: pointer; font-size: 1.1rem; padding: 4px;">🗑️</button>'
        : '';

      li.innerHTML = `
        <div class="session-info-click-area" style="flex-grow: 1;">
          <div class="session-item-header" style="font-weight: 700; color: var(--text-primary); display: flex; justify-content: space-between;">
            <span>${escapeHtmlStr(displayName)}</span>
            <span class="session-item-date" style="font-size: 0.8rem; opacity: 0.75;">${escapeHtmlStr(dateStr)}</span>
          </div>
          <div style="font-size: 0.8rem; opacity: 0.85; margin-top: 4px;">Age: ${session.age || 70} | Gender: ${escapeHtmlStr(session.gender || 'Female')}${phoneDisplay}</div>
        </div>
        ${deleteBtnHTML}
      `;

      li.querySelector('.session-info-click-area').onclick = async () => {
        selectedSessionId = session.sessionId;
        await renderDashboardList(filterQuery);
      };

      const delBtn = li.querySelector('.btn-delete-session');
      if (delBtn) {
        delBtn.onclick = async (e) => {
          e.stopPropagation();
          const confirmed = window.confirm(`Permanently delete patient "${displayName}" and all session records?

This cannot be undone.`);
          if (!confirmed) return;

          const delRes = await Database.deleteProfile(session.sessionId || displayName);
          if (!delRes || !delRes.success) {
            alert((delRes && delRes.error) ? delRes.error : 'Failed to delete patient profile.');
            return;
          }

          if (currentSubject && currentSubject.sessionId === session.sessionId) {
            currentSubject = null;
            activeSessionId = null;
            const hdrEl = document.getElementById('header-subject-info'); if (hdrEl) hdrEl.classList.add('hidden');
          }

          if (selectedSessionId === session.sessionId) {
            selectedSessionId = null;
            if (detailPane) detailPane.classList.add('hidden');
            if (noSelPane) noSelPane.classList.remove('hidden');
          }

          await renderDashboardList(filterQuery);
        };
      }

      list.appendChild(li);
    });

    if (selectedSessionId) {
      await loadSessionDetails(selectedSessionId);
    }
  }

  /**
   * Populates the detail view panel of the dashboard
   */
  async function loadSessionDetails(sessionId) {
    if (!sessionId) return;

    let session = null;
    try {
      session = await Database.getSession(sessionId);
    } catch (e) {
      console.warn('Error fetching session details from Database API', e);
    }

    if (!session && currentSubject && currentSubject.sessionId === sessionId) {
      session = currentSubject;
    }

    if (!session) {
      const noSelEl = document.getElementById('dashboard-no-selection');
      const detailEl = document.getElementById('dashboard-session-detail');
      if (noSelEl) noSelEl.classList.remove('hidden');
      if (detailEl) detailEl.classList.add('hidden');
      return;
    }
    const noSelEl = document.getElementById('dashboard-no-selection');



    const detailEl = document.getElementById('dashboard-session-detail');







    if (noSelEl) noSelEl.classList.add('hidden');



    if (detailEl) detailEl.classList.remove('hidden');







    // Populate Image 2 Hero Card inside Dashboard Detail view



    const heroContainer = document.getElementById('image2-dashboard-hero-container');



    if (heroContainer) {



      const now = new Date();



      const dateStr = session.timestamp ? new Date(session.timestamp).toLocaleDateString() : now.toLocaleDateString();



      const timeStr = session.timestamp ? new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });







      const sum = session.summary || {};



      const trials = session.trials || {};







      // 1. Determine primary game title & max level from actual played trials



      let primaryGameTitle = 'Cognitive Health Session';



      let maxLevel = 1;







      const allTrialLevels = [];



      if (trials) {



        Object.keys(trials).forEach(k => {



          if (Array.isArray(trials[k])) {



            trials[k].forEach(t => {



              if (t.level !== undefined && t.level !== null) allTrialLevels.push(t.level);



              if (t.length !== undefined && t.length !== null) allTrialLevels.push(t.length);



              if (t.gridSize) {



                if (t.gridSize.includes('2 pairs')) allTrialLevels.push(1);



                else if (t.gridSize.includes('3 pairs')) allTrialLevels.push(2);



                else if (t.gridSize.includes('6 pairs')) allTrialLevels.push(3);



                else if (t.gridSize.includes('8 pairs')) allTrialLevels.push(4);



              }



            });



          }



        });



      }







      if (allTrialLevels.length > 0) {



        maxLevel = Math.max(...allTrialLevels);



      } else {



        maxLevel = Math.max(



          0,



          sum.cookingGameMax || 0,



          sum.shoppingTaskMax || 0,



          sum.tablePrepTaskMax || 0,



          sum.digitSpanMaxForward || 0,



          sum.spatialSpanMax || 0,



          sum.cardMatchMax || 0,



          sum.memoryRecallMax || 0,



          sum.soundRecallMax || 0,



          1



        );



      }







      if (trials.cookinggame && trials.cookinggame.length > 0) primaryGameTitle = 'Cooking Recipe Master';
      else if (trials.shoppingtask && trials.shoppingtask.length > 0) primaryGameTitle = 'Virtual Supermarket';
      else if (trials.tablepreptask && trials.tablepreptask.length > 0) primaryGameTitle = 'Table Preparation Task';
      else if (trials.digitSpan && trials.digitSpan.length > 0) primaryGameTitle = 'Digit Memory Span';
      else if (trials.digitspan && trials.digitspan.length > 0) primaryGameTitle = 'Digit Memory Span';
      else if (trials.memoryrecall && trials.memoryrecall.length > 0) primaryGameTitle = 'Memory Recall';
      else if (trials.spatialspan && trials.spatialspan.length > 0) primaryGameTitle = 'Spatial Memory Span';
      else if (trials.cardmatch && trials.cardmatch.length > 0) primaryGameTitle = 'Card Match Game';
      else if (trials.oddoneout && trials.oddoneout.length > 0) primaryGameTitle = 'Odd One Out';
      else if (trials.soundrecall && trials.soundrecall.length > 0) primaryGameTitle = 'Sound Recall';
      else if (trials.gridpuzzle && trials.gridpuzzle.length > 0) primaryGameTitle = 'Grid Jigsaw Puzzle';







      // 2. Flatten all real trials with game context



      let allTrialsList = [];



      const GAME_NAMES = {
        cookinggame: 'Cooking Recipe',
        shoppingtask: 'Supermarket',
        tablepreptask: 'Table Prep',
        digitSpan: 'Digit Span',
        digitspan: 'Digit Span',
        memoryrecall: 'Memory Recall',
        spatialspan: 'Spatial Span',
        cardmatch: 'Card Match',
        oddoneout: 'Odd One Out',
        soundrecall: 'Sound Recall',
        gridpuzzle: 'Grid Puzzle'
      };







      if (trials) {



        Object.keys(trials).forEach(k => {



          if (Array.isArray(trials[k]) && trials[k].length > 0) {



            trials[k].forEach(t => {



              allTrialsList.push({



                ...t,



                gameName: GAME_NAMES[k] || k,



                gameKey: k



              });



            });



          }



        });



      }







      // 3. Compute real accuracy, total score, total duration, and average reaction time



      let accuracyVal = 0;



      let scoreValStr = '0 pts';



      let timeValStr = '0s';



      let latencyStr = '0ms';



      let totalDurationMs = 0;



      let validLatencies = [];



      let totalPoints = 0;







      if (allTrialsList.length > 0) {
        let accSum = 0;
        let correctCount = 0;
        let gradedAccList = [];

        allTrialsList.forEach(t => {
          let tAcc = gradeTrial(t);
          if (tAcc !== null) {
            tAcc = Math.max(0, Math.min(100, Math.round(tAcc)));
            gradedAccList.push(tAcc);
          } else {
            tAcc = 100;
          }
          accSum += tAcc;
          if (tAcc === 100 && t.correct !== false) correctCount++;







          const trialLevel = t.level || t.length || 1;



          const trialDur = t.duration || t.responseTimeMs || t.latencyMs || t.timeSpentMs || t.rt || 0;







          // Compute score for each trial based on accuracy and level



          const trialScore = Math.round((tAcc / 100) * 1000) + (trialLevel * 250);



          totalPoints += trialScore;







          if (typeof trialDur === 'number' && trialDur > 0) {



            totalDurationMs += trialDur;



            const actionRt = getTrialReactionLatency(t);
            if (actionRt > 0) {
              validLatencies.push(actionRt);
            }



          }



        });







        if (gradedAccList.length > 0) {
          accuracyVal = Math.round(gradedAccList.reduce((x, y) => x + y, 0) / gradedAccList.length);
        } else if (sum.oddoneoutAccuracy !== undefined) {
          accuracyVal = Math.round(sum.oddoneoutAccuracy);
        } else {
          accuracyVal = 0;
        }
        accuracyVal = Math.max(0, Math.min(100, accuracyVal));



        scoreValStr = `${totalPoints.toLocaleString()} pts`;







        const totalSecs = Math.max(1, Math.round(totalDurationMs / 1000));



        const mins = Math.floor(totalSecs / 60);



        const secs = totalSecs % 60;



        if (mins > 0) {



          timeValStr = `${mins}:${String(secs).padStart(2, '0')} min`;



        } else {



          timeValStr = `${secs}s`;



        }







        if (validLatencies.length > 0) {



          const avgRt = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;



          latencyStr = avgRt >= 1000 ? (avgRt / 1000).toFixed(1) + 's' : Math.round(avgRt) + 'ms';



        }



      }







      // 4. Calculate real domain scores for Cognitive Strengths (Attention, Focus, Speed)



      let spdPct = 80;
      if (validLatencies.length > 0) {
        const avgRtMs = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;
        spdPct = Math.max(20, Math.min(99, Math.round(100 - (avgRtMs / 5000) * 50)));
      }

      let attPct = accuracyVal;
      let focPct = accuracyVal;







      const attTrials = allTrialsList.filter(t => ['digitSpan', 'digitspan', 'memoryrecall', 'soundrecall', 'oddoneout'].includes(t.gameKey));
      const focTrials = allTrialsList.filter(t => ['spatialspan', 'cardmatch', 'cookinggame', 'shoppingtask', 'tablepreptask', 'gridpuzzle'].includes(t.gameKey));

      if (attTrials.length > 0) {
        const attGrades = attTrials.map(gradeTrial).filter(v => v !== null);
        if (attGrades.length > 0) {
          attPct = Math.round(attGrades.reduce((a, b) => a + b, 0) / attGrades.length);
        }
      }

      if (focTrials.length > 0) {
        const focGrades = focTrials.map(gradeTrial).filter(v => v !== null);
        if (focGrades.length > 0) {
          focPct = Math.round(focGrades.reduce((a, b) => a + b, 0) / focGrades.length);
        }
      }

      attPct = Math.max(0, Math.min(100, attPct));
      focPct = Math.max(0, Math.min(100, focPct));







      heroContainer.innerHTML = buildImage2PostGameDashboardHTML(



        session.name || session.nickname || session.subjectId || 'Patient',



        dateStr,



        timeStr,



        primaryGameTitle,



        maxLevel,



        accuracyVal,



        scoreValStr,



        timeValStr,



        latencyStr,



        allTrialsList,



        { attention: attPct, focus: focPct, speed: spdPct }



      );



    }







    // Demographic Info with safe element lookups



    const titleEl = document.getElementById('detail-subject-title');
    if (titleEl) {
      const pName = session.name || session.nickname || session.subjectId || 'Patient';
      if (isAdminUnlocked) {
        titleEl.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; width: 100%;">
            <span>Patient: ${escapeHtmlStr(pName)}</span>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" id="btn-admin-reset-patient-pin" class="btn btn-outline btn-sm" style="font-size: 0.85rem; padding: 6px 12px; font-weight: 700;" title="Reset this patient's 4-digit login PIN">
                🔑 Reset PIN
              </button>
              <button type="button" id="btn-delete-active-profile" class="btn btn-danger btn-sm" style="font-size: 0.88rem; padding: 6px 12px; font-weight: 700;" title="Permanently wipe profile and data from backend server">
                🗑️ Delete Profile from Server
              </button>
            </div>
          </div>
        `;

        const resetPinBtn = document.getElementById('btn-admin-reset-patient-pin');
        if (resetPinBtn) {
          resetPinBtn.onclick = () => {
            if (typeof openResetPatientPinModalRef === 'function') {
              openResetPatientPinModalRef(session.sessionId, pName);
            }
          };
        }

        const delBtn = document.getElementById('btn-delete-active-profile');
        if (delBtn) {
          delBtn.onclick = async () => {
            const confirmed = window.confirm(`Permanently delete "${pName}" and all associated session records from the server?

This cannot be undone.`);
            if (!confirmed) return;

            const delRes = await Database.deleteProfile(session.sessionId || pName);
            if (!delRes || !delRes.success) {
              alert((delRes && delRes.error) ? delRes.error : 'Failed to delete patient profile.');
              return;
            }

            if (currentSubject && currentSubject.sessionId === session.sessionId) {
              currentSubject = null;
              activeSessionId = null;
              const hdrEl = document.getElementById('header-subject-info'); if (hdrEl) hdrEl.classList.add('hidden');
            }

            selectedSessionId = null;
            const detailPane = document.getElementById('dashboard-session-detail');
            const noSelPane = document.getElementById('dashboard-no-selection');
            if (detailPane) detailPane.classList.add('hidden');
            if (noSelPane) noSelPane.classList.remove('hidden');

            await renderDashboardList();
            alert(`✅ Patient profile "${pName}" deleted successfully from server!`);
          };
        }
      } else {
        titleEl.textContent = `Patient: ${pName}`;
      }
    }
    const timeEl = document.getElementById('detail-timestamp');



    if (timeEl) timeEl.textContent = `Session Recorded: ${session.timestamp ? formatDate(session.timestamp) : 'Recent'}`;







    const ageEl = document.getElementById('detail-age');



    if (ageEl) ageEl.textContent = session.age || 70;







    const genderEl = document.getElementById('detail-gender');



    if (genderEl) genderEl.textContent = session.gender || 'N/A';







    const notesEl = document.getElementById('detail-notes');



    if (notesEl) notesEl.textContent = session.notes || "No research or clinical notes provided for this session.";







    // Quick Stats cards



    const sum = session.summary || {};







    const dsStatEl = document.getElementById('detail-stat-digitspan');



    if (dsStatEl) {



      dsStatEl.textContent = `F:${sum.digitSpanMaxForward || 0} / B:${sum.digitSpanMaxBackward || 0}`;



    }







    const mrStatEl = document.getElementById('detail-stat-memoryrecall');



    if (mrStatEl) mrStatEl.textContent = sum.memoryRecallMax || '0';







    const ssStatEl = document.getElementById('detail-stat-spatialspan');



    if (ssStatEl) ssStatEl.textContent = sum.spatialSpanMax || '0';







    const cmStatEl = document.getElementById('detail-stat-cardmatch');



    if (cmStatEl) cmStatEl.textContent = sum.cardMatchMax || '0';







    const oooStatEl = document.getElementById('detail-stat-oddoneout');
    if (oooStatEl) {
      if (sum.oddoneoutAccuracy !== undefined) {
        oooStatEl.textContent = `${sum.oddoneoutAccuracy.toFixed(0)}%`;
      } else if (session.trials && session.trials.oddoneout && session.trials.oddoneout.length > 0) {
        const oooCor = session.trials.oddoneout.filter(t => t.correct).length;
        oooStatEl.textContent = `${Math.round((oooCor / session.trials.oddoneout.length) * 100)}%`;
      } else {
        oooStatEl.textContent = 'N/A';
      }
    }

    const srStatEl = document.getElementById('detail-stat-soundrecall');
    if (srStatEl) srStatEl.textContent = sum.soundRecallMax || (session.trials && session.trials.soundrecall && session.trials.soundrecall.length > 0 ? Math.max(...session.trials.soundrecall.map(t => t.length || 0)) : '0');

    const cgEl = document.getElementById('detail-stat-cookinggame');
    if (cgEl) cgEl.textContent = sum.cookingGameMax || (session.trials && session.trials.cookinggame && session.trials.cookinggame.length > 0 ? Math.max(...session.trials.cookinggame.map(t => t.level || 0)) : '0');

    const stEl = document.getElementById('detail-stat-shoppingtask');
    if (stEl) stEl.textContent = sum.shoppingTaskMax || (session.trials && session.trials.shoppingtask && session.trials.shoppingtask.length > 0 ? Math.max(...session.trials.shoppingtask.map(t => t.level || 0)) : '0');

    const gpEl = document.getElementById('detail-stat-gridpuzzle');
    if (gpEl) {
      const gpMaxLvl = sum.gridPuzzleMax || (session.trials && session.trials.gridpuzzle && session.trials.gridpuzzle.length > 0 ? Math.max(...session.trials.gridpuzzle.map(t => t.level || 0)) : 0);
      gpEl.textContent = gpMaxLvl ? 'Level ' + gpMaxLvl : '0';
    }







    session.trials = session.trials || {



      digitSpan: [],



      memoryrecall: [],



      spatialspan: [],



      cardmatch: [],



      oddoneout: [],



      soundrecall: [],



      cookinggame: [],



      shoppingtask: [],



      gridpuzzle: []



    };







    // Calculate and render Cognitive Fingerprint Profile



    calculateCognitiveFingerprint(session);







    // Set up task detail views



    populateDigitSpanTab(session);



    populateMemoryRecallTab(session);



    populateSpatialSpanTab(session);



    populateCardMatchTab(session);



    populateOddOneOutTab(session);



    populateSoundRecallTab(session);



    populateCookingGameTab(session);



    populateShoppingTaskTab(session);



    populateGridPuzzleTab(session);



  }







  /**



   * Computes multidimensional domain scores (0-100%) and renders Fingerprint Profile



   */



  function calculateCognitiveFingerprint(session) {



    if (!session) return;



    const sum = session.summary || {};



    const trials = session.trials || {};







    // 1. Working Memory (Digit Span max / 7)



    const dsTrials = trials.digitSpan || trials.digitspan || [];



    let dsMax = Math.max(sum.digitSpanMaxForward || 0, sum.digitSpanMaxBackward || 0);



    if (dsMax === 0 && dsTrials.length > 0) {



      dsMax = Math.max(...dsTrials.map(t => t.length || 0));



    }



    const digitSpanVal = Math.min(100, Math.round((dsMax / 7) * 100));







    // 2. Short-term Visual Memory (Memory Recall max / 6)



    const mrTrials = trials.memoryrecall || [];



    let mrMax = sum.memoryRecallMax || 0;



    if (mrMax === 0 && mrTrials.length > 0) {



      mrMax = Math.max(...mrTrials.map(t => t.score || t.length || 0));



    }



    const memoryRecallVal = Math.min(100, Math.round((mrMax / 6) * 100));







    // 3. Visuospatial Span (Spatial Span max / 6)



    const ssTrials = trials.spatialspan || [];



    let ssMax = sum.spatialSpanMax || 0;



    if (ssMax === 0 && ssTrials.length > 0) {



      ssMax = Math.max(...ssTrials.map(t => t.length || 0));



    }



    const spatialSpanVal = Math.min(100, Math.round((ssMax / 6) * 100));







    // 4. Categorization (Odd One Out accuracy: 0-100%)



    const oooTrials = trials.oddoneout || [];



    let oooVal = sum.oddoneoutAccuracy !== undefined ? Math.round(sum.oddoneoutAccuracy) : 0;



    if (oooVal === 0 && oooTrials.length > 0) {



      const correctCount = oooTrials.filter(t => t.correct).length;



      oooVal = Math.round((correctCount / oooTrials.length) * 100);



    }







    // 5. Auditory Memory (Sound Recall max / 6)



    const srTrials = trials.soundrecall || [];



    let srMax = sum.soundRecallMax || 0;



    if (srMax === 0 && srTrials.length > 0) {



      srMax = Math.max(...srTrials.map(t => t.length || 0));



    }



    const soundRecallVal = Math.min(100, Math.round((srMax / 6) * 100));







    // 6. Procedural Culinary Memory (Cooking Game max / 3)



    const cgTrials = trials.cookinggame || [];



    let cgMax = sum.cookingGameMax || 0;



    if (cgMax === 0 && cgTrials.length > 0) {



      cgMax = Math.max(...cgTrials.map(t => t.level || 0));



    }



    const cookingVal = Math.min(100, Math.round((cgMax / 3) * 100));







    // 7. Visual Pair Matching (Card Match max / 4)



    const cmTrials = trials.cardmatch || [];



    let cmMax = sum.cardMatchMax || 0;



    if (cmMax === 0 && cmTrials.length > 0) {



      cmMax = Math.max(...cmTrials.map(t => t.level || 0));



    }



    const cardMatchVal = Math.min(100, Math.round((cmMax / 4) * 100));







    // 8. Budget Calculation & Shopping (Shopping Task max / 4)



    const stTrials = trials.shoppingtask || [];



    let stMax = sum.shoppingTaskMax || 0;



    if (stMax === 0 && stTrials.length > 0) {



      stMax = Math.max(...stTrials.map(t => t.level || 0));



    }



    const shoppingVal = Math.min(100, Math.round((stMax / 4) * 100));







    // 9. Visuospatial Setup (Table Prep Task max / 4)



    const tptTrials = trials.tablepreptask || [];



    let tptMax = sum.tablePrepTaskMax || 0;



    if (tptMax === 0 && tptTrials.length > 0) {



      tptMax = Math.max(...tptTrials.map(t => t.level || 0));



    }



    const tablePrepVal = Math.min(100, Math.round((tptMax / 4) * 100));







    // 10. Grid Piece Arrangement Puzzle (Grid Puzzle max / 3)



    const gpTrials = trials.gridpuzzle || [];



    let gpMax = sum.gridPuzzleMax || 0;



    if (gpMax === 0 && gpTrials.length > 0) {



      gpMax = Math.max(...gpTrials.map(t => t.level || 0));



    }



    const gridPuzzleVal = Math.min(100, Math.round((gpMax / 3) * 100));







    // Home game card updates



    const gpFillEl = document.getElementById('card-progress-fill-gridpuzzle');



    const gpPctEl = document.getElementById('card-progress-pct-gridpuzzle');



    const gpLabelEl = document.getElementById('card-level-label-gridpuzzle');



    if (gpFillEl) gpFillEl.style.width = gridPuzzleVal + '%';



    if (gpPctEl) gpPctEl.textContent = gridPuzzleVal + '%';



    if (gpLabelEl && gpMax) gpLabelEl.textContent = `Level ${gpMax}: Grid Cleared`;







    // Helper to safely set percentage value and bar width
    const setDomainBar = (valId, barId, val, tested) => {
      const elVal = document.getElementById(valId);
      const elBar = document.getElementById(barId);
      if (elVal) elVal.textContent = tested ? val + '%' : 'Not Tested';
      if (elBar) elBar.style.width = tested ? val + '%' : '0%';
    };

    const dsTested = (dsMax > 0 || dsTrials.length > 0);
    const mrTested = (mrMax > 0 || mrTrials.length > 0);
    const ssTested = (ssMax > 0 || ssTrials.length > 0);
    const oooTested = (sum.oddoneoutAccuracy !== undefined || oooTrials.length > 0);
    const srTested = (srMax > 0 || srTrials.length > 0);
    const cgTested = (cgMax > 0 || cgTrials.length > 0);
    const cmTested = (cmMax > 0 || cmTrials.length > 0);
    const stTested = (stMax > 0 || stTrials.length > 0);
    const tptTested = (tptMax > 0 || tptTrials.length > 0);
    const gpTested = (gpMax > 0 || gpTrials.length > 0);

    setDomainBar('fp-val-digitspan', 'fp-bar-digitspan', digitSpanVal, dsTested);
    setDomainBar('fp-val-memoryrecall', 'fp-bar-memoryrecall', memoryRecallVal, mrTested);
    setDomainBar('fp-val-spatialspan', 'fp-bar-spatialspan', spatialSpanVal, ssTested);
    setDomainBar('fp-val-oddoneout', 'fp-bar-oddoneout', oooVal, oooTested);
    setDomainBar('fp-val-soundrecall', 'fp-bar-soundrecall', soundRecallVal, srTested);
    setDomainBar('fp-val-cookinggame', 'fp-bar-cookinggame', cookingVal, cgTested);
    setDomainBar('fp-val-cardmatch', 'fp-bar-cardmatch', cardMatchVal, cmTested);
    setDomainBar('fp-val-shoppingtask', 'fp-bar-shoppingtask', shoppingVal, stTested);
    setDomainBar('fp-val-tablepreptask', 'fp-bar-tablepreptask', tablePrepVal, tptTested);
    setDomainBar('fp-val-gridpuzzle', 'fp-bar-gridpuzzle', gridPuzzleVal, gpTested);







    // Generate Clinical Summary & Recommendations
    const summaryEl = document.getElementById('fingerprint-clinical-summary');
    if (summaryEl) {
      const allDomains = [
        { name: 'Working Memory (Digit Span)', val: digitSpanVal, tested: dsTested },
        { name: 'Short-Term Visual (Memory Recall)', val: memoryRecallVal, tested: mrTested },
        { name: 'Visuospatial Span (Spatial Span)', val: spatialSpanVal, tested: ssTested },
        { name: 'Categorization (Odd One Out)', val: oooVal, tested: oooTested },
        { name: 'Auditory Memory (Sound Recall)', val: soundRecallVal, tested: srTested },
        { name: 'Procedural Memory (Cooking Game)', val: cookingVal, tested: cgTested },
        { name: 'Visual Recall (Card Match)', val: cardMatchVal, tested: cmTested },
        { name: 'Budget Math (Shopping Task)', val: shoppingVal, tested: stTested },
        { name: 'Visuospatial Setup (Table Prep)', val: tablePrepVal, tested: tptTested },
        { name: 'Pattern Grid (Grid Puzzle)', val: gridPuzzleVal, tested: gpTested }
      ];

      const testedDomains = allDomains.filter(d => d.tested);
      if (testedDomains.length === 0) {
        summaryEl.textContent = "Play cognitive activities to calculate baseline cognitive domain strengths.";
      } else {
        const sorted = [...testedDomains].sort((a, b) => b.val - a.val);
        const strongest = sorted[0];
        const weakest = sorted[sorted.length - 1];
        const untestedCount = allDomains.length - testedDomains.length;

        let msg = `Patient demonstrates strongest cognitive performance in ${strongest.name} (${strongest.val}%).`;
        if (testedDomains.length > 1 && weakest.val < strongest.val) {
          msg += ` Targeted cognitive therapy is recommended for ${weakest.name} (${weakest.val}%).`;
        } else if (strongest.val >= 80) {
          msg += ` Performance across assessed domains is within high functional limits.`;
        }
        if (untestedCount > 0) {
          msg += ` (${untestedCount} unassessed domain${untestedCount > 1 ? 's' : ''} pending assessment).`;
        }
        summaryEl.textContent = msg;
      }
    }



  }







  // ==========================================================================



  // DATA RENDERING AND CHART PLOTS



  // ==========================================================================







  function populateMemoryRecallTab(session) {



    const trials = session.trials.memoryrecall || [];



    const tbody = document.querySelector('#table-memoryrecall tbody');



    tbody.innerHTML = '';







    // Bind export button



    document.getElementById('btn-csv-memoryrecall').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'memoryrecall');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="7" class="empty-list-message">No Memory Recall data logged.</td></tr>';



      document.getElementById('chart-memory-recall').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Length ${t.length}</td>



        <td>${t.sequence.join(', ')}</td>



        <td>${t.entered.join(', ') || 'No words matched'}</td>



        <td>${t.score} / ${t.length}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Correct' : 'Error'}</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    // Plot spans



    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const scores = trials.map(t => t.score);



    renderSVGLineChart(



      'chart-memory-recall',



      'Items Recalled per Round',



      xLabels,



      scores,



      '#1a759f'



    );



  }







  function populateDigitSpanTab(session) {



    const trials = session.trials.digitSpan || [];



    const tbody = document.querySelector('#table-digitspan tbody');



    tbody.innerHTML = '';







    document.getElementById('btn-csv-digitspan').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'digitSpan');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="7" class="empty-list-message">No Digit Span data logged.</td></tr>';



      document.getElementById('chart-digit-span').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>${t.direction}</td>



        <td>Length ${t.length}</td>



        <td>${t.sequence.join('-')}</td>



        <td>${t.entered.join('-') || 'Clear'}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Correct' : 'Error'}</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    // Plot spans over rounds



    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const lengths = trials.map(t => t.length);



    renderSVGLineChart(



      'chart-digit-span',



      'Memory Sequence Capacity (Digit Length)',



      xLabels,



      lengths,



      '#7c3aed'



    );



  }







  // Stroop task removed







  function populateSpatialSpanTab(session) {



    const trials = session.trials.spatialspan || [];



    const tbody = document.querySelector('#table-spatialspan tbody');



    tbody.innerHTML = '';







    document.getElementById('btn-csv-spatialspan').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'spatialspan');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="6" class="empty-list-message">No Spatial memory data logged.</td></tr>';



      document.getElementById('chart-spatial-span').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Length ${t.length}</td>



        <td>${t.sequence.join(', ')}</td>



        <td>${t.entered.join(', ') || 'None'}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Correct' : 'Error'}</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    // Plot spans



    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const lengths = trials.map(t => t.length);







    renderSVGLineChart(



      'chart-spatial-span',



      'Memory Sequence Capacity (Block Length)',



      xLabels,



      lengths,



      '#0d9488'



    );



  }











  // ==========================================================================



  // CUSTOM PURE JAVASCRIPT SVG CHART GENERATOR (No Chart.js needed!)



  // ==========================================================================







  /**



   * Render single line chart



   */



  function renderSVGLineChart(containerId, title, xLabels, yData, strokeColor) {



    const container = document.getElementById(containerId);



    if (!container) return;







    if (xLabels.length === 0 || yData.length === 0) {



      container.innerHTML = `<p style="color:var(--text-muted); text-align:center;">No data to chart.</p>`;



      return;



    }







    const width = 500;



    const height = 220;



    const padding = { top: 35, right: 25, bottom: 35, left: 55 };







    // Calculate Y scale range



    const maxVal = Math.max(...yData.filter(v => v !== null)) * 1.15 || 10;



    const minVal = 0; // standard baseline







    const getX = (index) => padding.left + (index / (xLabels.length - 1 || 1)) * (width - padding.left - padding.right);



    const getY = (val) => {



      if (val === null) return null;



      return height - padding.bottom - ((val - minVal) / (maxVal - minVal)) * (height - padding.top - padding.bottom);



    };







    // Build SVG elements



    let svgStr = `<svg viewBox="0 0 ${width} ${height}" class="chart-svg">`;







    // Chart Title



    svgStr += `<text x="${width / 2}" y="20" text-anchor="middle" class="chart-title">${title}</text>`;







    // Y Axis Grid lines and labels (4 divisions)



    for (let i = 0; i <= 4; i++) {



      const gridVal = minVal + (maxVal - minVal) * (i / 4);



      const y = getY(gridVal);



      svgStr += `



        <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="chart-grid-line" />



        <text x="${padding.left - 10}" y="${y + 4}" text-anchor="end" class="chart-text">${Math.round(gridVal)}</text>



      `;



    }







    // X Axis Labels



    const maxLabels = 10; // Cap visual density of labels



    const step = Math.ceil(xLabels.length / maxLabels);



    xLabels.forEach((label, idx) => {



      if (idx % step === 0) {



        const x = getX(idx);



        svgStr += `



          <text x="${x}" y="${height - padding.bottom + 18}" text-anchor="middle" class="chart-text">${label}</text>



        `;



      }



    });







    // Axes lines



    svgStr += `



      <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" class="chart-axis-line" />



      <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" class="chart-axis-line" />



    `;







    // Path Line



    let pathPoints = [];



    yData.forEach((val, idx) => {



      const x = getX(idx);



      const y = getY(val);



      if (y !== null) {



        pathPoints.push(`${x},${y}`);



      }



    });







    if (pathPoints.length > 0) {



      svgStr += `<polyline points="${pathPoints.join(' ')}" class="chart-data-line" style="stroke: ${strokeColor};" />`;



    }







    // Circles/Dots



    yData.forEach((val, idx) => {



      const x = getX(idx);



      const y = getY(val);



      if (y !== null) {



        svgStr += `



          <circle cx="${x}" cy="${y}" r="4" class="chart-dot" style="fill: ${strokeColor};" title="Trial: ${xLabels[idx]}, Value: ${val}">



            <title>Trial: ${xLabels[idx]}\nValue: ${Math.round(val)}</title>



          </circle>



        `;



      }



    });







    svgStr += `</svg>`;



    container.innerHTML = svgStr;



  }







  /**



   * Render multi-line chart with legend (e.g. moves vs optimal or congruent vs incongruent)



   */



  function renderSVGLegendLineChart(containerId, title, xLabels, yDataArray, legendLabels, strokeColors) {



    const container = document.getElementById(containerId);



    if (!container) return;







    if (xLabels.length === 0 || yDataArray[0].length === 0) {



      container.innerHTML = `<p style="color:var(--text-muted); text-align:center;">No data to chart.</p>`;



      return;



    }







    const width = 500;



    const height = 220;



    const padding = { top: 45, right: 25, bottom: 35, left: 55 };







    // Find overall Y bounds across all arrays



    let allVals = [];



    yDataArray.forEach(arr => {



      allVals = allVals.concat(arr.filter(v => v !== null));



    });



    const maxVal = Math.max(...allVals) * 1.15 || 10;



    const minVal = 0;







    const getX = (index) => padding.left + (index / (xLabels.length - 1 || 1)) * (width - padding.left - padding.right);



    const getY = (val) => {



      if (val === null) return null;



      return height - padding.bottom - ((val - minVal) / (maxVal - minVal)) * (height - padding.top - padding.bottom);



    };







    let svgStr = `<svg viewBox="0 0 ${width} ${height}" class="chart-svg">`;







    // Chart Title



    svgStr += `<text x="${width / 2}" y="18" text-anchor="middle" class="chart-title">${title}</text>`;







    // Render Legends (anchored top right)



    let legendX = width - padding.right - 10;



    legendLabels.forEach((label, lIdx) => {



      const color = strokeColors[lIdx];



      legendX -= 90;



      svgStr += `



        <line x1="${legendX - 12}" y1="30" x2="${legendX}" y2="30" stroke="${color}" stroke-width="3" />



        <text x="${legendX + 4}" y="33" class="chart-text" style="font-weight:600; fill:var(--text-primary);">${label}</text>



      `;



    });







    // Y Axis Divisions



    for (let i = 0; i <= 4; i++) {



      const gridVal = minVal + (maxVal - minVal) * (i / 4);



      const y = getY(gridVal);



      svgStr += `



        <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="chart-grid-line" />



        <text x="${padding.left - 10}" y="${y + 4}" text-anchor="end" class="chart-text">${Math.round(gridVal)}</text>



      `;



    }







    // X Axis Labels



    const maxLabels = 10;



    const step = Math.ceil(xLabels.length / maxLabels);



    xLabels.forEach((label, idx) => {



      if (idx % step === 0) {



        const x = getX(idx);



        svgStr += `



          <text x="${x}" y="${height - padding.bottom + 18}" text-anchor="middle" class="chart-text">${label}</text>



        `;



      }



    });







    // Axes lines



    svgStr += `



      <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" class="chart-axis-line" />



      <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" class="chart-axis-line" />



    `;







    // Render each data line



    yDataArray.forEach((yData, lIdx) => {



      const color = strokeColors[lIdx];



      let pathPoints = [];







      yData.forEach((val, idx) => {



        const x = getX(idx);



        const y = getY(val);



        if (y !== null) {



          pathPoints.push(`${x},${y}`);



        } else {



          // If null value is encountered, draw polyline segment and reset (handles sparse comparison charts)



          if (pathPoints.length > 0) {



            svgStr += `<polyline points="${pathPoints.join(' ')}" class="chart-data-line" style="stroke: ${color};" />`;



            pathPoints = [];



          }



        }



      });



      if (pathPoints.length > 0) {



        svgStr += `<polyline points="${pathPoints.join(' ')}" class="chart-data-line" style="stroke: ${color};" />`;



      }







      // Circles for this line



      yData.forEach((val, idx) => {



        const x = getX(idx);



        const y = getY(val);



        if (y !== null) {



          svgStr += `



            <circle cx="${x}" cy="${y}" r="4" class="chart-dot" style="fill: ${color};">



              <title>Trial: ${xLabels[idx]}\n${legendLabels[lIdx]}: ${Math.round(val)}</title>



            </circle>



          `;



        }



      });



    });







    svgStr += `</svg>`;



    container.innerHTML = svgStr;



  }







  function populateCardMatchTab(session) {



    const trials = session.trials.cardmatch || [];



    const tbody = document.querySelector('#table-cardmatch tbody');



    tbody.innerHTML = '';







    document.getElementById('btn-csv-cardmatch').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'cardmatch');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="5" class="empty-list-message">No Card Match data logged.</td></tr>';



      document.getElementById('chart-card-match').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Level ${t.level} (${t.gridSize})</td>



        <td>${t.flips}</td>



        <td><span class="badge badge-green">Yes</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const flips = trials.map(t => t.flips);



    renderSVGLineChart(



      'chart-card-match',



      'Total Flips per Level (Lower is Better)',



      xLabels,



      flips,



      '#22c55e'



    );



  }







  function populateOddOneOutTab(session) {



    const trials = session.trials.oddoneout || [];



    const tbody = document.querySelector('#table-oddoneout tbody');



    tbody.innerHTML = '';







    document.getElementById('btn-csv-oddoneout').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'oddoneout');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="6" class="empty-list-message">No Odd One Out data logged.</td></tr>';



      document.getElementById('chart-odd-one-out').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>${t.category}</td>



        <td>${t.options.replace(/;/g, ', ')}</td>



        <td>${t.selection}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Correct' : 'Error'}</span></td>



        <td>${(t.duration / 1000).toFixed(2)}s</td>



      `;



      tbody.appendChild(tr);



    });







    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const rts = trials.map(t => t.duration / 1000);



    renderSVGLineChart(



      'chart-odd-one-out',



      'Reaction Time (seconds)',



      xLabels,



      rts,



      '#a855f7'



    );



  }







  function populateSoundRecallTab(session) {



    const trials = session.trials.soundrecall || [];



    const tbody = document.querySelector('#table-soundrecall tbody');



    tbody.innerHTML = '';







    document.getElementById('btn-csv-soundrecall').onclick = () => {



      Database.exportTaskTrialsToCSV(session.sessionId, 'soundrecall');



    };







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="6" class="empty-list-message">No Sound Recall data logged.</td></tr>';



      document.getElementById('chart-sound-recall').innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Length ${t.length}</td>



        <td>${t.sequence.join(', ')}</td>



        <td>${t.entered.join(', ')}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Correct' : 'Error'}</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const lengths = trials.map(t => t.length);



    renderSVGLineChart(



      'chart-sound-recall',



      'Sound Sequence Length Recalled',



      xLabels,



      lengths,



      '#0f766e'



    );



  }







  function populateCookingGameTab(session) {



    const trials = (session.trials && session.trials.cookinggame) || [];



    const tbody = document.querySelector('#table-cookinggame tbody');



    if (!tbody) return;



    tbody.innerHTML = '';







    const csvBtn = document.getElementById('btn-csv-cookinggame');



    if (csvBtn) {



      csvBtn.onclick = () => {



        Database.exportTaskTrialsToCSV(session.sessionId, 'cookinggame');



      };



    }







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="7" class="empty-list-message">No Cooking Game data logged.</td></tr>';



      const chartEl = document.getElementById('chart-cooking-game');



      if (chartEl) chartEl.innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Level ${t.level}</td>



        <td>${t.recipe}</td>



        <td>${t.steps} steps</td>



        <td>${t.errors}</td>



        <td><span class="badge badge-green">Yes</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const levels = trials.map(t => t.level);



    renderSVGLineChart(



      'chart-cooking-game',



      'Recipe Level Cleared',



      xLabels,



      levels,



      '#e65100'



    );



  }







  function populateShoppingTaskTab(session) {



    const trials = (session.trials && session.trials.shoppingtask) || [];



    const tbody = document.querySelector('#table-shoppingtask tbody');



    if (!tbody) return;



    tbody.innerHTML = '';







    const csvBtn = document.getElementById('btn-csv-shoppingtask');



    if (csvBtn) {



      csvBtn.onclick = () => {



        Database.exportTaskTrialsToCSV(session.sessionId, 'shoppingtask');



      };



    }







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="9" class="empty-list-message">No Shopping Task data logged.</td></tr>';



      const chartEl = document.getElementById('chart-shopping-task');



      if (chartEl) chartEl.innerHTML = '';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      tr.innerHTML = `



        <td>#${i + 1}</td>



        <td>Level ${t.level}</td>



        <td>${t.targetCount} items</td>



        <td>₹${t.expectedCost}</td>



        <td>₹${t.actualCost}</td>



        <td>₹${t.budget}</td>



        <td>${t.errors}</td>



        <td><span class="badge ${t.correct ? 'badge-green' : 'badge-orange'}">${t.correct ? 'Yes' : 'No'}</span></td>



        <td>${(t.duration / 1000).toFixed(1)}s</td>



      `;



      tbody.appendChild(tr);



    });







    const xLabels = trials.map((_, i) => `#${i + 1}`);



    const levels = trials.map(t => t.level);



    renderSVGLineChart(



      'chart-shopping-task',



      'Shopping Level Cleared',



      xLabels,



      levels,



      '#2d6a4f'



    );



  }







  function populateGridPuzzleTab(session) {



    const trials = (session.trials && session.trials.gridpuzzle) || [];



    const tbody = document.querySelector('#table-gridpuzzle tbody');



    if (!tbody) return;



    tbody.innerHTML = '';







    const csvBtn = document.getElementById('btn-csv-gridpuzzle');



    if (csvBtn) {



      csvBtn.onclick = () => {



        Database.exportTaskTrialsToCSV(session.sessionId, 'gridpuzzle');



      };



    }







    if (trials.length === 0) {



      tbody.innerHTML = '<tr><td colspan="7" class="empty-list-message">No Grid Puzzle data logged yet.</td></tr>';



      return;



    }







    trials.forEach((t, i) => {



      const tr = document.createElement('tr');



      const errMoves = t.incorrectMoves !== undefined ? t.incorrectMoves : (t.errors !== undefined ? t.errors : 0);
      const durSecs = t.duration ? (t.duration >= 1000 ? (t.duration / 1000).toFixed(1) : t.duration) : 0;
      tr.innerHTML = `
        <td>#${i + 1}</td>
        <td>Level ${t.level} (${t.gridSize})</td>
        <td>${t.moves}</td>
        <td>${errMoves}</td>
        <td>${t.hintsUsed || 0}</td>
        <td><span class="badge badge-green">Yes</span></td>
        <td>${durSecs}s</td>
      `;



      tbody.appendChild(tr);



    });



  }







  /**



   * Renders Image 2 Post-Game Telemetry Dashboard (media_1789984210523.jpg match)



   */



  function buildImage2PostGameDashboardHTML(subjectName, dateStr, timeStr, gameTitle, levelNum, accuracyPct, scoreVal, timeVal, avgLatencyMs, trialsList, cognitiveStrengths) {



    const accuracy = typeof accuracyPct === 'number' ? Math.max(0, Math.min(100, Math.round(accuracyPct))) : 0;



    const score = scoreVal || '0 pts';



    const time = timeVal || '0s';



    let latency = avgLatencyMs || '0ms';



    const level = levelNum || 1;



    const title = gameTitle || 'COGNITIVE ASSESSMENT';







    // Format avg latency string safely



    if (typeof latency === 'number') {



      latency = latency >= 1000 ? (latency / 1000).toFixed(1) + 's' : Math.round(latency) + 'ms';



    } else if (typeof latency === 'string' && latency.endsWith('ms')) {



      const numMs = parseFloat(latency);



      if (!isNaN(numMs) && numMs >= 1000) {



        latency = (numMs / 1000).toFixed(1) + 's';



      }



    }







    const attPct = (cognitiveStrengths && cognitiveStrengths.attention !== undefined) ? Math.max(0, Math.min(100, Math.round(cognitiveStrengths.attention))) : 0;
    const focPct = (cognitiveStrengths && cognitiveStrengths.focus !== undefined) ? Math.max(0, Math.min(100, Math.round(cognitiveStrengths.focus))) : 0;
    const spdPct = (cognitiveStrengths && cognitiveStrengths.speed !== undefined) ? Math.max(0, Math.min(100, Math.round(cognitiveStrengths.speed))) : 0;







    let trialsTableRows = '';



    let graphPoints = [];



    let graphDots = '';



    let graphLabels = '';







    const activeTrials = (trialsList && trialsList.length > 0) ? trialsList : [];







    if (activeTrials.length > 0) {



      const numLatencies = activeTrials.map(t => {
        const dur = getTrialReactionLatency(t);
        return (typeof dur === 'number' && dur > 0) ? dur : 1000;
      });







      const minL = Math.min(...numLatencies);



      const maxL = Math.max(...numLatencies, minL * 1.5 || 2000);



      const svgWidth = 430;



      const stepX = activeTrials.length > 1 ? svgWidth / (activeTrials.length - 1) : svgWidth / 2;







      activeTrials.forEach((t, i) => {



        const trialNum = i + 1;







        // 1. Precise trial type



        let typeStr = t.type || t.targetType;



        if (!typeStr) {



          if (t.isDistractor || t.itemType === 'distractor') typeStr = 'Distractor';



          else if (t.digit !== undefined) typeStr = 'Sequence';



          else if (t.recipe) typeStr = 'Recipe';



          else if (t.level !== undefined) typeStr = 'Task';



          else typeStr = 'Target';



        }







        // 2. Precise response and accuracy status



        let respStr = t.response;



        let isAcc = t.correct !== undefined ? t.correct : (t.isCorrect !== undefined ? t.isCorrect : true);







        if (t.skipped) {



          respStr = respStr || 'Skipped';



          isAcc = false; // Skipped step is not unassisted hit!



        } else if (typeStr === 'Distractor') {



          if (t.clicked || t.selected) {



            respStr = 'False Positive';



            isAcc = false; // Clicking a distractor is an error!



          } else {



            respStr = 'Avoided';



            isAcc = true;



          }



        } else {



          respStr = respStr || (isAcc ? 'Hit' : 'Miss');



        }







        // Accuracy status icon
        const tGrade = gradeTrial(t);
        if (tGrade !== null) {
          isAcc = tGrade >= 50;
        }
        const accPctStr = tGrade !== null ? `${tGrade}%` : (isAcc ? '100%' : '0%');
        let accIcon = '';
        if (t.skipped) {
          accIcon = '<span style="color:#d97706; font-weight:800; font-size:0.85rem; background:#fef3c7; padding:2px 6px; border-radius:8px;">⏭️ Skip</span>';
        } else if (isAcc) {
          accIcon = `<span style="color:#16a34a; font-weight:800; font-size:0.95rem;">✓ ${accPctStr}</span>`;
        } else {
          accIcon = `<span style="color:#dc2626; font-weight:800; font-size:0.95rem;">✕ ${accPctStr}</span>`;
        }







        // Latency formatting



        const dur = numLatencies[i];



        const latFormatted = dur >= 1000 ? (dur / 1000).toFixed(1) + 's' : Math.round(dur) + 'ms';







        trialsTableRows += `



          <tr>



            <td>#${trialNum}</td>



            <td>${typeStr}</td>



            <td>${respStr}</td>



            <td>${accIcon}</td>



            <td>${latFormatted}</td>



          </tr>



        `;







        // 3. Dynamic graph plotting



        const x = Math.round(45 + (activeTrials.length > 1 ? i * stepX : svgWidth / 2));



        const normY = (dur - minL) / (maxL - minL || 1);



        const y = Math.round(110 - normY * 75); // Y range 35 to 110



        graphPoints.push(`${x},${y}`);







        const dotColor = isAcc ? '#06b6d4' : (t.skipped ? '#f59e0b' : '#ef4444');



        graphDots += `<circle cx="${x}" cy="${y}" r="4" fill="${dotColor}" stroke="#ffffff" stroke-width="2"><title>Trial #${trialNum}: ${latFormatted}</title></circle>`;







        const labelStep = Math.ceil(activeTrials.length / 6);



        if (i % labelStep === 0 || i === activeTrials.length - 1) {



          graphLabels += `<text x="${x}" y="145" text-anchor="middle" fill="#64748b" font-size="9" font-weight="600">Trial ${trialNum}</text>`;



        }



      });







    } else {



      trialsTableRows = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:1rem;">No active trials logged.</td></tr>';



      graphPoints = ["45,100", "200,60", "440,90"];



      graphDots = '<circle cx="200" cy="60" r="4" fill="#06b6d4" stroke="#ffffff" stroke-width="2"></circle>';



      graphLabels = '<text x="200" y="145" text-anchor="middle" fill="#64748b" font-size="9" font-weight="600">Trial 1</text>';



    }







    const hasPlayedGames = activeTrials.length > 0;



    const bannerTitle = hasPlayedGames ? `GAME COMPLETED: ${title.toUpperCase()} - LEVEL ${level}` : `NEW PATIENT RECORD: AWAITING FIRST GAME SESSION`;



    const clearedBadgeHtml = hasPlayedGames ? `<span class="level-cleared-pill-badge">LEVEL CLEARED!</span>` : `<span class="level-cleared-pill-badge" style="background: rgba(255,255,255,0.15); color: #cbd5e1;">SESSION READY</span>`;



    const ribbonBadgeHtml = hasPlayedGames ? `<span class="ribbon-excellent-badge">⭐ EXCELLENT!</span>` : `<span class="ribbon-excellent-badge" style="background: #475569;">📋 PROFILE REGISTERED</span>`;



    const levelSubText = hasPlayedGames ? `Cleared` : `Pending`;



    const trophyBadgeText = hasPlayedGames ? `HIGH SCORE` : `BASELINE`;







    const polylineStr = graphPoints.join(' ');







    const radius = 52;



    const circumference = 2 * Math.PI * radius;



    const strokeDashoffset = hasPlayedGames ? (circumference - (accuracy / 100) * circumference) : circumference;







    return `



      <div class="postgame-dashboard-hero-card animate-fade-in">



        <div class="postgame-header-subbar">



          <div style="font-weight: 800; font-size: 1.1rem; color: #0f172a; display: flex; align-items: center; gap: 6px;">



            <span>🧠</span> <span>MindSpring</span>



          </div>



          <div>



            <span>Post-Game Dashboard</span> | <span>User: <strong>${subjectName || 'Patient'}</strong></span> | <span>Date: ${dateStr}</span> | <span>Time: ${timeStr}</span>



          </div>



        </div>







        <div class="postgame-title-banner">



          <h2>${bannerTitle}</h2>



          ${clearedBadgeHtml}



        </div>







        <div class="postgame-3col-grid">



          



          <div class="postgame-col-stats">



            <div class="accuracy-donut-card">



              ${ribbonBadgeHtml}



              <div class="donut-gauge-box">



                <svg width="130" height="130" viewBox="0 0 120 120" style="transform: rotate(-90deg);">



                  <circle cx="60" cy="60" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="12" />



                  <circle cx="60" cy="60" r="${radius}" fill="none" stroke="url(#donutGrad)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${strokeDashoffset}" style="transition: stroke-dashoffset 1s ease;" />



                  <defs>



                    <linearGradient id="donutGrad" x1="0%" y1="0%" x2="100%" y2="100%">



                      <stop offset="0%" stop-color="#06b6d4" />



                      <stop offset="100%" stop-color="#10b981" />



                    </linearGradient>



                  </defs>



                </svg>



                <div class="donut-center-text">



                  <div class="donut-val-pct">${hasPlayedGames ? accuracy + '%' : '--'}</div>



                  <div class="donut-lbl-text">${hasPlayedGames ? 'ACCURACY' : 'NO DATA'}</div>



                </div>



              </div>



            </div>







            <div class="stat-pill-mint">



              <div style="font-size: 1.3rem; font-weight: 800; color: #0f172a;">${hasPlayedGames ? 'Level ' + level : 'Level 1'}</div>



              <div style="font-size: 0.85rem; color: #0f766e; font-weight: 600;">${levelSubText}</div>



            </div>







            <div class="stat-pill-white">



              <span>Score: </span><strong style="font-size: 1.15rem;">${score}</strong>



            </div>







            <div class="stat-pill-white">



              <span>Time: </span><strong style="font-size: 1.15rem;">${time}</strong>



            </div>







            <div class="stat-pill-mint trophy-latency-box" style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem;">



              <span class="high-score-trophy-badge">${trophyBadgeText}</span>



              <div>



                <div style="font-size: 0.75rem; color: #475569; font-weight: 700;">Avg. Latency:</div>



                <div style="font-size: 1.35rem; font-weight: 900; color: #0f172a;">${latency}</div>



              </div>



              <div style="font-size: 2.2rem;">🏆</div>



            </div>



          </div>







          <div class="postgame-col-charts">



            <div class="latency-chart-card">



              <h4 class="chart-card-title">RESPONSE LATENCY</h4>



              <div id="image2-latency-chart-svg" style="height: 160px; width: 100%;">



                <svg viewBox="0 0 500 150" style="width: 100%; height: 100%; overflow: visible;">



                  <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" stroke-width="1" />



                  <text x="5" y="24" fill="#94a3b8" font-size="10" font-weight="600">Max</text>







                  <line x1="40" y1="65" x2="480" y2="65" stroke="#06b6d4" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="4,4" />



                  <text x="5" y="69" fill="#06b6d4" font-size="10" font-weight="700">Avg</text>







                  <line x1="40" y1="110" x2="480" y2="110" stroke="#f1f5f9" stroke-width="1" />



                  <text x="5" y="114" fill="#94a3b8" font-size="10" font-weight="600">Baseline</text>







                  <polyline points="${polylineStr}" fill="none" stroke="#06b6d4" stroke-width="3.5" filter="drop-shadow(0 4px 6px rgba(6,182,212,0.4))" />



                  ${graphDots}



                  ${graphLabels}



                </svg>



              </div>



            </div>







            <div class="trial-breakdown-card">



              <h4 class="chart-card-title">TRIAL DATA BREAKDOWN</h4>



              <div class="table-scroll-wrapper" style="max-height: 180px; overflow-y: auto;">



                <table class="data-table">



                  <thead>



                    <tr>



                      <th>Trial#</th>



                      <th>Type</th>



                      <th>Response</th>



                      <th>Accuracy</th>



                      <th>Latency</th>



                    </tr>



                  </thead>



                  <tbody>



                    ${trialsTableRows}



                  </tbody>



                </table>



              </div>



            </div>



          </div>







          <div class="cognitive-strengths-card">



            <h4 class="chart-card-title">COGNITIVE STRENGTHS</h4>



            



            <div class="strength-bar-item">



              <div class="strength-label-row">



                <span>Attention</span>



                <span>${attPct}%</span>



              </div>



              <div class="strength-bar-track">



                <div class="strength-bar-fill" style="width: ${attPct}%;"></div>



              </div>



            </div>







            <div class="strength-bar-item">



              <div class="strength-label-row">



                <span>Focus</span>



                <span>${focPct}%</span>



              </div>



              <div class="strength-bar-track">



                <div class="strength-bar-fill" style="width: ${focPct}%;"></div>



              </div>



            </div>







            <div class="strength-bar-item">



              <div class="strength-label-row">



                <span>Speed</span>



                <span>${spdPct}%</span>



              </div>



              <div class="strength-bar-track">



                <div class="strength-bar-fill" style="width: ${spdPct}%;"></div>



              </div>



            </div>



          </div>







        </div>



      </div>



    `;



  }







  /**



   * Initializes event handlers for standalone Voice Assistant page (#view-voice)



   */



  function initVoiceAssistantPage() {



    const tapMicBtn = document.getElementById('btn-tap-to-speak');



    const statusText = document.getElementById('voice-assistant-status-text');



    const chatBubble = document.getElementById('voice-assistant-chat-bubble');







    if (tapMicBtn) {



      tapMicBtn.onclick = () => {



        if (MindSpring.Voice.isListening()) {



          MindSpring.Voice.stopListening();



          tapMicBtn.classList.remove('listening-pulse');



          if (statusText) statusText.textContent = 'Mic paused. Tap mic to talk to MindSpring (English/हिंदी)';



        } else {



          tapMicBtn.classList.add('listening-pulse');



          if (statusText) statusText.textContent = 'Listening... Speak now! (English/हिंदी)';







          MindSpring.Voice.listen(



            (transcript, isFinal) => {



              if (chatBubble) chatBubble.textContent = `"${transcript}"`;



              if (isFinal) {



                tapMicBtn.classList.remove('listening-pulse');



                processVoiceCommand(transcript);



              }



            },



            (errorMsg) => {



              tapMicBtn.classList.remove('listening-pulse');



              if (statusText) statusText.textContent = `Mic error: ${errorMsg}`;



            },



            currentLang === 'hi-IN' ? 'hi-IN' : 'en-US'



          );



        }



      };



    }







    const cancelBtn = document.getElementById('btn-voice-cancel');



    if (cancelBtn) {



      cancelBtn.onclick = () => {



        MindSpring.Voice.stopListening();



        if (tapMicBtn) tapMicBtn.classList.remove('listening-pulse');



        if (statusText) statusText.textContent = 'Tap mic to talk to MindSpring (English/हिंदी)';



      };



    }







    // Bind dual prompt chips



    document.querySelectorAll('.btn-prompt-chip').forEach(btn => {



      btn.onclick = () => {



        const textEn = btn.getAttribute('data-speak-en');



        const textHi = btn.getAttribute('data-speak-hi');



        const action = btn.getAttribute('data-action');



        const speakText = currentLang === 'hi-IN' ? textHi : textEn;







        if (chatBubble) chatBubble.textContent = `"${speakText}"`;



        MindSpring.Voice.speak(speakText, currentLang === 'hi-IN' ? 'hi-IN' : 'en-US');







        if (action === 'start-exercise') {



          setTimeout(() => navigateToView(VIEWS.HOME), 1500);



        } else if (action === 'check-score') {



          setTimeout(() => navigateToView(VIEWS.DASHBOARD), 1500);



        }



      };



    });







    // Star rating selection with voice assistant audio feedback



    const starContainer = document.getElementById('voice-star-rating');



    const ratingLabel = document.getElementById('star-rating-label');



    let selectedRating = 5;







    if (starContainer) {



      const stars = starContainer.querySelectorAll('.star-item');



      stars.forEach(star => {



        star.onclick = () => {



          selectedRating = parseInt(star.getAttribute('data-value'), 10);



          stars.forEach(s => {



            const val = parseInt(s.getAttribute('data-value'), 10);



            if (val <= selectedRating) {



              s.classList.add('active');



            } else {



              s.classList.remove('active');



            }



          });



          const labels = ['Poor (1/5)', 'Fair (2/5)', 'Good (3/5)', 'Very Good (4/5)', 'Excellent (5/5)'];



          if (ratingLabel) ratingLabel.textContent = labels[selectedRating - 1];







          // Voice assistant spoken feedback for star rating



          const isHi = currentLang === 'hi-IN';



          const starSpoken = isHi



            ? `${selectedRating} स्टार रेटिंग चुनी गई। धन्यवाद!`



            : `${selectedRating} stars selected. Thank you!`;



          const feedbackBubble = document.getElementById('feedback-mascot-speech-bubble');



          const feedbackSoundwave = document.getElementById('feedback-mascot-soundwave');



          if (feedbackBubble) feedbackBubble.textContent = `"${starSpoken}"`;



          if (feedbackSoundwave) feedbackSoundwave.classList.remove('hidden');



          MindSpring.Voice.speak(starSpoken, isHi ? 'hi-IN' : 'en-US', () => {



            if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



          });



        };



      });



    }







    // Voice Dictation Assistant for Feedback Comments



    const dictateBtn = document.getElementById('btn-feedback-voice-dictate');



    const dictateStatus = document.getElementById('feedback-voice-dictate-status');



    const dictateStatusText = document.getElementById('feedback-dictate-status-text');



    const dictateLabel = document.getElementById('btn-dictate-label');



    const commentsInput = document.getElementById('txt-voice-feedback-comments');



    let isFeedbackDictating = false;







    if (dictateBtn) {



      dictateBtn.onclick = () => {



        if (isFeedbackDictating) {



          MindSpring.Voice.stopListening();



          isFeedbackDictating = false;



          dictateBtn.classList.remove('listening');



          if (dictateStatus) dictateStatus.classList.add('hidden');



          if (dictateLabel) dictateLabel.textContent = currentLang === 'hi-IN' ? 'बोलकर सुझाव दें (Tap to Speak)' : 'Tap to Speak Feedback';



        } else {



          isFeedbackDictating = true;



          dictateBtn.classList.add('listening');



          if (dictateStatus) dictateStatus.classList.remove('hidden');



          if (dictateLabel) dictateLabel.textContent = currentLang === 'hi-IN' ? 'माइक रोकें (Stop Mic)' : 'Stop Listening';



          if (dictateStatusText) {



            dictateStatusText.textContent = currentLang === 'hi-IN'



              ? 'माइक सुन रहा है... अपना सुझाव बोलें'



              : 'Listening... Please speak your feedback clearly';



          }







          const existingComments = (commentsInput && commentsInput.value.trim()) || '';







          MindSpring.Voice.listen(



            (transcript, isFinal) => {



              if (commentsInput) {



                commentsInput.value = existingComments ? `${existingComments} ${transcript}` : transcript;



              }



              if (isFinal) {



                isFeedbackDictating = false;



                dictateBtn.classList.remove('listening');



                if (dictateStatus) dictateStatus.classList.add('hidden');



                if (dictateLabel) dictateLabel.textContent = currentLang === 'hi-IN' ? 'बोलकर सुझाव दें (Tap to Speak)' : 'Tap to Speak Feedback';







                const feedbackBubble = document.getElementById('feedback-mascot-speech-bubble');



                const feedbackSoundwave = document.getElementById('feedback-mascot-soundwave');



                if (feedbackBubble) {



                  feedbackBubble.textContent = currentLang === 'hi-IN'



                    ? `"सुझाव दर्ज हो गया: '${transcript}'. धन्यवाद!"`



                    : `"Feedback recorded: '${transcript}'. Thank you!"`;



                }



                if (feedbackSoundwave) feedbackSoundwave.classList.remove('hidden');



                MindSpring.Voice.speak(



                  currentLang === 'hi-IN' ? "सुझाव दर्ज हो गया। धन्यवाद!" : "Your spoken feedback has been recorded. Thank you!",



                  currentLang === 'hi-IN' ? 'hi-IN' : 'en-US',



                  () => {



                    if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



                  }



                );



              }



            },



            (errorMsg) => {



              isFeedbackDictating = false;



              dictateBtn.classList.remove('listening');



              if (dictateStatus) dictateStatus.classList.add('hidden');



              if (dictateLabel) dictateLabel.textContent = currentLang === 'hi-IN' ? 'बोलकर सुझाव दें (Tap to Speak)' : 'Tap to Speak Feedback';



              console.warn("Feedback dictation error:", errorMsg);



            },



            currentLang === 'hi-IN' ? 'hi-IN' : 'en-US'



          );



        }



      };



    }







    // Feedback Form Submission



    const feedbackForm = document.getElementById('form-voice-feedback');



    const successMsg = document.getElementById('voice-feedback-success-msg');







    if (feedbackForm) {



      feedbackForm.onsubmit = async (e) => {



        e.preventDefault();



        const comments = document.getElementById('txt-voice-feedback-comments').value.trim();



        const clarity = document.getElementById('chk-voice-clarity').checked;



        const hindiSupp = document.getElementById('chk-voice-hindi').checked;



        const responsive = document.getElementById('chk-voice-responsive').checked;







        const feedbackData = {



          rating: selectedRating,



          clarity,



          hindiSupp,



          responsive,



          comments,



          timestamp: new Date().toISOString(),



          subjectId: (currentSubject && currentSubject.subjectId) || 'Guest'



        };







        try {



          const stored = JSON.parse(localStorage.getItem('mindspring_voice_feedback') || '[]');



          stored.push(feedbackData);



          localStorage.setItem('mindspring_voice_feedback', JSON.stringify(stored));



        } catch (err) { }







        if (successMsg) successMsg.classList.remove('hidden');







        const feedbackBubble = document.getElementById('feedback-mascot-speech-bubble');



        const feedbackSoundwave = document.getElementById('feedback-mascot-soundwave');



        if (feedbackBubble) {



          feedbackBubble.textContent = currentLang === 'hi-IN'



            ? `"आपके बहुमूल्य सुझाव के लिए धन्यवाद! हम माइंडस्प्रिंग को और बेहतर बनाएंगे।"`



            : `"Thank you for your valuable feedback! We will continue improving MindSpring."`;



        }



        if (feedbackSoundwave) feedbackSoundwave.classList.remove('hidden');







        MindSpring.Voice.speak(



          currentLang === 'hi-IN'



            ? "आपके बहुमूल्य सुझाव के लिए धन्यवाद! हम माइंडस्प्रिंग को और बेहतर बनाएंगे।"



            : "Thank you for your valuable feedback! We will continue improving MindSpring.",



          currentLang === 'hi-IN' ? 'hi-IN' : 'en-US',



          () => {



            if (feedbackSoundwave) feedbackSoundwave.classList.add('hidden');



          }



        );







        setTimeout(() => {



          if (successMsg) successMsg.classList.add('hidden');



          document.getElementById('txt-voice-feedback-comments').value = '';



        }, 4000);



      };



    }



  }







  function processVoiceCommand(query) {



    if (!query) return;



    const q = query.toLowerCase();



    const isHindi = currentLang === 'hi-IN';



    const chatBubble = document.getElementById('voice-assistant-chat-bubble');







    if (q.includes('game') || q.includes('play') || q.includes('exercise') || q.includes('खेल') || q.includes('कसरत')) {



      const resp = isHindi ? 'आपको खेल मेनू पर ले जाया जा रहा है।' : 'Navigating you to the games menu!';



      if (chatBubble) chatBubble.textContent = `"${resp}"`;



      MindSpring.Voice.speak(resp, isHindi ? 'hi-IN' : 'en-US');



      setTimeout(() => navigateToView(VIEWS.HOME), 1500);



    } else if (q.includes('score') || q.includes('dashboard') || q.includes('result') || q.includes('स्कोर') || q.includes('डैशबोर्ड')) {



      const resp = isHindi ? 'डैशबोर्ड खोला जा रहा है।' : 'Opening your performance dashboard!';



      if (chatBubble) chatBubble.textContent = `"${resp}"`;



      MindSpring.Voice.speak(resp, isHindi ? 'hi-IN' : 'en-US');



      setTimeout(() => navigateToView(VIEWS.DASHBOARD), 1500);



    } else if (q.includes('meditation') || q.includes('relax') || q.includes('ध्यान') || q.includes('शांति')) {



      const resp = isHindi ? 'एक गहरी साँस लें और मन को शांत रखें।' : 'Take a deep breath and relax your mind.';



      if (chatBubble) chatBubble.textContent = `"${resp}"`;



      MindSpring.Voice.speak(resp, isHindi ? 'hi-IN' : 'en-US');



    } else {



      const resp = isHindi



        ? `आपने कहा: "${query}"। मैं आपकी सहायता करने के लिए तैयार हूँ!`



        : `You said: "${query}". I am here to assist your memory wellness!`;



      if (chatBubble) chatBubble.textContent = `"${resp}"`;



      MindSpring.Voice.speak(resp, isHindi ? 'hi-IN' : 'en-US');



    }



  }







  /**
   * Renders full researcher dashboard analytics directly on post-game completion screen (IMAGE 2 MATCH)
   */
  function renderPostGameDashboard(gameKey, trials, summary) {



    const resultsStatsContainer = document.getElementById('results-stats-container');



    if (!resultsStatsContainer || !currentSubject) return;







    const gameTitles = {



      'shoppingtask': 'SHOPPING TASK',



      'cookinggame': 'COOKING RECIPE MASTER',



      'memoryrecall': 'MEMORY RECALL GAME',



      'spatialspan': 'SPATIAL MEMORY SPAN',



      'digitspan': 'DIGIT SPAN',



      'cardmatch': 'CARD MATCH',



      'oddoneout': 'ODD ONE OUT',



      'soundrecall': 'SOUND RECALL',



      'tablepreptask': 'TABLE PREPARATION TASK',



      'gridpuzzle': 'GRID JIGSAW PUZZLE'



    };







    const now = new Date();



    const dateStr = now.toLocaleDateString();



    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });



    const title = gameTitles[gameKey] || 'COGNITIVE TASK';







    const activeTrials = Array.isArray(trials) ? trials : [];







    // 1. Calculate accuracy and total trial duration



    let accuracyVal = null;

    let gradedCount = 0;

    let validLatencies = [];

    let totalDurationMs = 0;

    let totalScore = 0;

    if (activeTrials.length > 0) {

      let accSum = 0;

      activeTrials.forEach(t => {

        const tAcc = gradeTrial(t);

        if (tAcc !== null) {

          accSum += tAcc;

          gradedCount++;

        }







        const dur = t.duration || t.responseTimeMs || t.latencyMs || t.timeSpentMs || t.rt || 0;



        if (typeof dur === 'number' && dur > 0) {



          const durMs = dur < 100 ? dur * 1000 : dur;
          totalDurationMs += durMs;
          const actionRt = getTrialReactionLatency(t);
          if (actionRt > 0) {
            validLatencies.push(actionRt);
          }
        }

        const tLvl = t.level || t.length || 1;
        totalScore += Math.round(((tAcc || 0) / 100) * 1000) + (tLvl * 250);
      });

      accuracyVal = gradedCount > 0 ? Math.max(0, Math.min(100, Math.round(accSum / gradedCount))) : null;



    }







    // 2. Average Latency string



    let avgLat = '0ms';



    if (validLatencies.length > 0) {



      const avgRt = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;



      avgLat = avgRt >= 1000 ? (avgRt / 1000).toFixed(1) + 's' : Math.round(avgRt) + 'ms';



    }







    // 3. Time formatting string



    const totalSecs = Math.max(1, Math.round(totalDurationMs / 1000));



    const mins = Math.floor(totalSecs / 60);



    const secs = totalSecs % 60;



    const timeStrVal = mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;







    // 4. Score string



    const scoreStrVal = totalScore > 0 ? totalScore.toLocaleString() + ' pts' : ((accuracyVal || 0) * 10).toLocaleString() + ' pts';







    // 5. Max level cleared



    let levelCleared = 1;



    if (summary) {



      levelCleared = summary.memoryRecallMax || summary.gridPuzzleMax || summary.cookingGameMax || summary.shoppingTaskMax || summary.tablePrepTaskMax || summary.spatialSpanMax || summary.digitSpanMaxForward || summary.cardMatchMax || summary.soundRecallMax || summary.level || 1;



    }



    if (levelCleared === 1 && activeTrials.length > 0) {



      const lvls = activeTrials.map(t => t.level || t.length || 1);



      levelCleared = Math.max(...lvls);



    }







    // 6. Cognitive strengths domain calculations
    const isAttGame = ['digitspan', 'digitSpan', 'memoryrecall', 'soundrecall', 'oddoneout'].includes(gameKey);
    let currentAcc = accuracyVal !== null ? accuracyVal : 85;
    let attPct = isAttGame ? currentAcc : Math.max(20, Math.min(100, Math.round(currentAcc * 0.95)));
    let focPct = !isAttGame ? currentAcc : Math.max(20, Math.min(100, Math.round(currentAcc * 0.95)));

    let spdPct = 80;
    if (validLatencies.length > 0) {
      const avgRtMs = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;
      spdPct = Math.max(20, Math.min(99, Math.round(100 - (avgRtMs / 5000) * 50)));
    }

    resultsStatsContainer.innerHTML = buildImage2PostGameDashboardHTML(
      currentSubject.nickname || currentSubject.name || currentSubject.subjectId || 'Patient',
      dateStr,
      timeStr,
      title,
      levelCleared,
      accuracyVal,
      scoreStrVal,
      timeStrVal,
      avgLat,
      activeTrials,
      { attention: attPct, focus: focPct, speed: spdPct }
    );

    try {
      updateGameCardProgress();
    } catch (e) {}
  }







  /**



   * Manages Edit Profile modal for active subject



   */



  function initEditProfileModal() {
    const editBtn = document.getElementById('btn-edit-profile');
    const modal = document.getElementById('dialog-edit-profile');
    const closeBtn = document.getElementById('btn-close-edit-modal');
    const cancelBtn = document.getElementById('btn-cancel-edit-profile');
    const form = document.getElementById('form-edit-profile');

    if (!modal) return;

    const openModal = () => {
      if (!currentSubject) {
        alert('Please log in or select a patient profile first to edit details.');
        return;
      }

      const elSubId = document.getElementById('edit-subject-id');
      const elMobile = document.getElementById('edit-mobile');
      const elAge = document.getElementById('edit-age');
      const elGender = document.getElementById('edit-gender');
      const elLang = document.getElementById('edit-language');
      const elPin = document.getElementById('edit-pin');
      const elCaregiver = document.getElementById('edit-caregiver-name');
      const elCues = document.getElementById('edit-family-cues');
      const elMorn = document.getElementById('edit-morning-med');
      const elAft = document.getElementById('edit-afternoon-routine');
      const elEve = document.getElementById('edit-evening-med');
      const elNotes = document.getElementById('edit-notes');

      if (elSubId) elSubId.value = currentSubject.name || currentSubject.nickname || currentSubject.subjectId || '';
      if (elMobile) elMobile.value = currentSubject.mobile || currentSubject.phone || '';
      if (elAge) elAge.value = currentSubject.age || 70;
      if (elGender) elGender.value = currentSubject.gender || 'Female';
      if (elLang) elLang.value = currentSubject.lang || 'hi-IN';
      if (elPin) elPin.value = '';
      if (elCaregiver) elCaregiver.value = currentSubject.caregiverName || '';
      if (elCues) elCues.value = currentSubject.familyCues || '';
      if (elMorn) elMorn.value = currentSubject.morningMed || '';
      if (elAft) elAft.value = currentSubject.afternoonRoutine || '';
      if (elEve) elEve.value = currentSubject.eveningMed || '';
      if (elNotes) elNotes.value = currentSubject.notes || '';

      modal.classList.remove('hidden');
    };

    const closeModal = () => {
      modal.classList.add('hidden');
    };

    if (editBtn) editBtn.onclick = openModal;
    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;

    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!currentSubject) return;

        const editName = elVal('edit-subject-id').trim();
        const editMobileRaw = elVal('edit-mobile').trim();
        const editCleanMobile = editMobileRaw.replace(/\D/g, '');
        const editPin = elVal('edit-pin').trim();

        if (!editName) {
          alert('Patient Full Name is required.');
          return;
        }
        if (editCleanMobile.length < 10) {
          alert('⚠️ IMPORTANT: Please enter a valid 10-digit Mobile Number.');
          return;
        }
        if (editPin && !/^\d{4}$/.test(editPin)) {
          alert('Quick PIN must be exactly 4 numeric digits (or leave blank to keep current PIN).');
          return;
        }

        const updatedPayload = {
          ...currentSubject,
          name: editName,
          subjectId: editName,
          nickname: editName,
          mobile: editCleanMobile,
          phone: editCleanMobile,
          age: parseInt(document.getElementById('edit-age').value, 10) || 70,
          gender: document.getElementById('edit-gender').value,
          lang: document.getElementById('edit-language').value,
          caregiverName: document.getElementById('edit-caregiver-name').value.trim(),
          familyCues: document.getElementById('edit-family-cues').value.trim(),
          morningMed: document.getElementById('edit-morning-med').value.trim(),
          afternoonRoutine: document.getElementById('edit-afternoon-routine').value.trim(),
          eveningMed: document.getElementById('edit-evening-med').value.trim(),
          notes: document.getElementById('edit-notes').value.trim()
        };
        if (editPin) {
          updatedPayload.pin = editPin;
        } else {
          delete updatedPayload.pin;
        }

        const res = await Database.updatePatientProfile(updatedPayload);
        if (!res || !res.success) {
          alert(`❌ Could not update profile:
${(res && res.error) ? res.error : 'Server error. Please try again.'}`);
          return;
        }

        currentSubject = res.profile || updatedPayload;

        const headerDisplay = document.getElementById('header-subject-display');
        if (headerDisplay) {
          headerDisplay.textContent = `${currentSubject.name} (${currentSubject.age}y/o ${currentSubject.gender ? currentSubject.gender.charAt(0) : ''})`;
        }
        if (currentSubject.lang) {
          updateLanguageGlobal(currentSubject.lang);
        }

        closeModal();
        alert('✅ Patient profile updated successfully!');
        renderDailyOrientationWidget();
        renderDashboardList().catch(err => console.warn('Dashboard refresh error', err));
      };
    }
  }

  // ==========================================================================
  // APP LIFECYCLE INITIALIZER
  // ==========================================================================

  window.onload = async () => {
    initGlobalControls();
    initRegistrationForm();
    initEditProfileModal();
    initGameLauncher();
    initDashboard();
    initVoiceAssistantPage();
    initMascotAssistant();

    // Always start on Registration / Direct Login view when site is opened
    currentSubject = null;
    activeSessionId = null;
    try { localStorage.removeItem('mindspring_active_session'); } catch (e) {}
    Database.logoutPatient().catch(() => {});

    const headerInfoEl = document.getElementById('header-subject-info');
    if (headerInfoEl) headerInfoEl.classList.add('hidden');

    navigateToView(VIEWS.REGISTRATION);

    if (typeof refreshServerHealthRef === 'function') {
      refreshServerHealthRef().catch(() => {});
    }

    adminStatusReadyPromise = (async () => {
      try {
        const admStatus = await Database.getAdminStatus();
        if (admStatus && admStatus.authenticated && admStatus.admin) {
          currentAdmin = admStatus.admin;
          isAdminUnlocked = true;
        }
      } catch (e) {}
    })();
    await adminStatusReadyPromise;
  };

})(window);
