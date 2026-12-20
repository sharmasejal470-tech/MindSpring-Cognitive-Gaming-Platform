/**

 * MindSpring Cognitive Platform - Sound Recall Engine (soundrecall.js)

 * Tests auditory sequential memory span using Web Audio API synthesized sounds.

 * Supports manual touch controls and Voice Assistant speech matching.

 */



(function (window) {

  'use strict';



  const Voice = window.MindSpring.Voice;



  // 7 Daily Themed Sound Ensembles (4 distinct sounds everyday)

  const DAILY_SOUND_SETS = [

    // 0: Sunday - Temple & Meditation

    {

      titleEn: 'Sunday Temple & Harmony Chimes',

      titleHi: 'रविवार मंदिर और ध्यान की ध्वनियां',

      sounds: [

        { id: 'temple_bell', en: 'Temple Bell', hi: 'मंदिर घंटी', emoji: '🔔', englishMatch: ['bell', 'ghanti'], hindiMatch: ['घंटी', 'घण्टी'] },

        { id: 'om_drone', en: 'Om Drone', hi: 'ॐ ध्वनि', emoji: '🕉️', englishMatch: ['om', 'drone'], hindiMatch: ['ॐ', 'ओम'] },

        { id: 'conch', en: 'Shankh Horn', hi: 'शंख', emoji: '🐚', englishMatch: ['shankh', 'conch'], hindiMatch: ['शंख'] },

        { id: 'chime', en: 'Crystal Chime', hi: 'मधुर झंकार', emoji: '🎐', englishMatch: ['chime', 'jhankar'], hindiMatch: ['झंकार', 'घंटी'] }

      ]

    },

    // 1: Monday - Morning Awakening

    {

      titleEn: 'Monday Morning Awakening',

      titleHi: 'सोमवार सुबह की ताज़गी',

      sounds: [

        { id: 'morning_bell', en: 'Morning Chime', hi: 'सुबह की घंटी', emoji: '🔔', englishMatch: ['bell', 'chime', 'ghanti'], hindiMatch: ['घंटी'] },

        { id: 'bird', en: 'Bird Chirp', hi: 'चिड़िया की चहक', emoji: '🐦', englishMatch: ['bird', 'chirp', 'chidiya'], hindiMatch: ['चिड़िया', 'पक्षी'] },

        { id: 'clock', en: 'Tick-Tock Clock', hi: 'घड़ी की टिक-टिक', emoji: '⏱️', englishMatch: ['clock', 'ghadi'], hindiMatch: ['घड़ी'] },

        { id: 'whistle', en: 'Kettle Whistle', hi: 'चाय की सीटी', emoji: '🫖', englishMatch: ['whistle', 'seeti'], hindiMatch: ['सीटी'] }

      ]

    },

    // 2: Tuesday - City & Transport

    {

      titleEn: 'Tuesday City & Transport',

      titleHi: 'मंगलवार शहर और वाहन',

      sounds: [

        { id: 'car_horn', en: 'Car Horn', hi: 'कार का हॉर्न', emoji: '🚗', englishMatch: ['horn', 'car horn'], hindiMatch: ['हॉर्न', 'हार्न'] },

        { id: 'bicycle', en: 'Bicycle Bell', hi: 'साइकिल घंटी', emoji: '🚲', englishMatch: ['bicycle', 'cycle bell'], hindiMatch: ['साइकिल'] },

        { id: 'train', en: 'Train Whistle', hi: 'ट्रेन की सीटी', emoji: '🚂', englishMatch: ['train', 'rail'], hindiMatch: ['ट्रेन', 'रेल'] },

        { id: 'siren', en: 'Emergency Siren', hi: 'सायरन', emoji: '🚨', englishMatch: ['siren', 'sairan'], hindiMatch: ['सायरन', 'साइरन'] }

      ]

    },

    // 3: Wednesday - Indian Melodic Music

    {

      titleEn: 'Wednesday Indian Classical Music',

      titleHi: 'बुधवार भारतीय शास्त्रीय संगीत',

      sounds: [

        { id: 'flute', en: 'Bansuri (Flute)', hi: 'बांसुरी', emoji: '🪈', englishMatch: ['flute', 'bansuri'], hindiMatch: ['बांसुरी', 'मुरली'] },

        { id: 'sitar', en: 'Sitar Pluck', hi: 'सितार', emoji: '🪕', englishMatch: ['sitar'], hindiMatch: ['सितार'] },

        { id: 'tabla', en: 'Tabla Beats', hi: 'तबला', emoji: '🪘', englishMatch: ['tabla'], hindiMatch: ['तबला', 'ढोलक'] },

        { id: 'triangle', en: 'Triangle Ping', hi: 'त्रिकोण झंकार', emoji: '📐', englishMatch: ['triangle', 'ping'], hindiMatch: ['झंकार', 'घंटी'] }

      ]

    },

    // 4: Thursday - Nature & Rain

    {

      titleEn: 'Thursday Nature & Rainfall',

      titleHi: 'गुरुवार प्रकृति और बारिश',

      sounds: [

        { id: 'thunder', en: 'Thunder Rumble', hi: 'बिजली गर्जन', emoji: '⚡', englishMatch: ['thunder', 'bijli'], hindiMatch: ['बिजली', 'गर्जन'] },

        { id: 'water', en: 'Water Droplets', hi: 'पानी की बूंदें', emoji: '💧', englishMatch: ['water', 'rain', 'paani'], hindiMatch: ['पानी', 'बूंद'] },

        { id: 'wind', en: 'Wind Gust', hi: 'हवा की सरसराहट', emoji: '🍃', englishMatch: ['wind', 'hawa'], hindiMatch: ['हवा'] },

        { id: 'cricket', en: 'Cricket Chirp', hi: 'झींगुर की आवाज', emoji: '🦗', englishMatch: ['cricket', 'jheengur'], hindiMatch: ['झींगुर'] }

      ]

    },

    // 5: Friday - Home & Everyday Chimes

    {

      titleEn: 'Friday Household Chimes',

      titleHi: 'शुक्रवार घर की परिचित ध्वनियां',

      sounds: [

        { id: 'doorbell', en: 'Doorbell', hi: 'डोरबेल (दरवाजा)', emoji: '🚪', englishMatch: ['doorbell', 'door'], hindiMatch: ['डोरबेल', 'घंटी'] },

        { id: 'telephone', en: 'Telephone Ring', hi: 'टेलीफोन की घंटी', emoji: '☎️', englishMatch: ['telephone', 'phone'], hindiMatch: ['फोन', 'टेलीफोन'] },

        { id: 'microwave', en: 'Microwave Beep', hi: 'बीप की आवाज', emoji: '📟', englishMatch: ['beep'], hindiMatch: ['बीप'] },

        { id: 'cuckoo', en: 'Cuckoo Clock', hi: 'कोयल घड़ी', emoji: '🕰️', englishMatch: ['cuckoo', 'koyal'], hindiMatch: ['कोयल', 'घड़ी'] }

      ]

    },

    // 6: Saturday - Festive Brass Celebration

    {

      titleEn: 'Saturday Festive Brass Band',

      titleHi: 'शनिवार उत्सव और बाजा',

      sounds: [

        { id: 'trumpet', en: 'Brass Trumpet', hi: 'तुरही (ट्रम्पेट)', emoji: '🎺', englishMatch: ['trumpet', 'turhi'], hindiMatch: ['तुरही', 'बाजा'] },

        { id: 'dhol', en: 'Festival Dhol', hi: 'ढोल की थाप', emoji: '🥁', englishMatch: ['dhol', 'drum'], hindiMatch: ['ढोल', 'नगाड़ा'] },

        { id: 'cymbal', en: 'Cymbal Clash', hi: 'झांझ/मंजीरा', emoji: '🪙', englishMatch: ['cymbal', 'manjira'], hindiMatch: ['मंजीरा', 'झांझ'] },

        { id: 'bugle', en: 'Celebration Bugle', hi: 'बिगुल', emoji: '📯', englishMatch: ['bugle', 'bigul'], hindiMatch: ['बिगुल'] }

      ]

    }

  ];



  function getTodaySoundSet() {
    const D = window.MindSpring.Daily;
    const base = DAILY_SOUND_SETS[D.index(DAILY_SOUND_SETS.length, 'sound-set')];
    const pool = D.uniqueBy(DAILY_SOUND_SETS.flatMap(s => s.sounds), x => x.id);
    return { ...base, titleEn: D.noDay(base.titleEn), titleHi: D.noDay(base.titleHi), sounds: D.pick(pool, base.sounds.length, 'sound-types') };
  }



  function getTodaySoundTypes() {

    return getTodaySoundSet().sounds;

  }



  function getAllSoundTypes() {

    const list = [];

    DAILY_SOUND_SETS.forEach(set => {

      set.sounds.forEach(s => {

        if (!list.some(existing => existing.id === s.id)) list.push(s);

      });

    });

    return list;

  }





  // Browser Web Audio API synthesizer

  const Synth = {

    ctx: null,

    init() {

      if (!this.ctx) {

        this.ctx = new (window.AudioContext || window.webkitAudioContext)();

      }

      if (this.ctx.state === 'suspended') {

        this.ctx.resume();

      }

    },

    playBell() {

      this.init();

      const ctx = this.ctx;

      const now = ctx.currentTime;

      

      const osc1 = ctx.createOscillator();

      const osc2 = ctx.createOscillator();

      const gainNode = ctx.createGain();

      

      osc1.type = 'sine';

      osc1.frequency.setValueAtTime(320, now);

      

      osc2.type = 'sine';

      osc2.frequency.setValueAtTime(480, now); // Harmonic chime

      

      gainNode.gain.setValueAtTime(0.4, now);

      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

      

      osc1.connect(gainNode);

      osc2.connect(gainNode);

      gainNode.connect(ctx.destination);

      

      osc1.start(now);

      osc2.start(now);

      osc1.stop(now + 1.8);

      osc2.stop(now + 1.8);

    },

    playSiren() {

      this.init();

      const ctx = this.ctx;

      const now = ctx.currentTime;

      

      const osc = ctx.createOscillator();

      const gainNode = ctx.createGain();

      

      osc.type = 'sawtooth';

      osc.frequency.setValueAtTime(450, now);

      

      // Sweep pitch up and down

      osc.frequency.linearRampToValueAtTime(850, now + 0.4);

      osc.frequency.linearRampToValueAtTime(450, now + 0.8);

      osc.frequency.linearRampToValueAtTime(850, now + 1.2);

      osc.frequency.linearRampToValueAtTime(450, now + 1.6);

      

      gainNode.gain.setValueAtTime(0.12, now);

      gainNode.gain.setValueAtTime(0.12, now + 1.4);

      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      

      osc.connect(gainNode);

      gainNode.connect(ctx.destination);

      

      osc.start(now);

      osc.stop(now + 1.6);

    },

    playTelephone() {

      this.init();

      const ctx = this.ctx;

      const now = ctx.currentTime;

      

      const osc1 = ctx.createOscillator();

      const osc2 = ctx.createOscillator();

      const gainNode = ctx.createGain();

      

      osc1.type = 'sine';

      osc1.frequency.setValueAtTime(853, now);

      osc2.type = 'sine';

      osc2.frequency.setValueAtTime(960, now); // Dual-tone multi-frequency ring

      

      gainNode.gain.setValueAtTime(0.001, now);

      

      // Ring Pulse 1

      gainNode.gain.setValueAtTime(0.2, now + 0.05);

      gainNode.gain.setValueAtTime(0.001, now + 0.25);

      

      // Ring Pulse 2

      gainNode.gain.setValueAtTime(0.2, now + 0.4);

      gainNode.gain.setValueAtTime(0.001, now + 0.6);

      

      // Ring Pulse 3

      gainNode.gain.setValueAtTime(0.2, now + 0.75);

      gainNode.gain.setValueAtTime(0.001, now + 0.95);

      

      osc1.connect(gainNode);

      osc2.connect(gainNode);

      gainNode.connect(ctx.destination);

      

      osc1.start(now);

      osc2.start(now);

      osc1.stop(now + 1.1);

      osc2.stop(now + 1.1);

    },

    playClock() {

      this.init();

      const ctx = this.ctx;

      const now = ctx.currentTime;

      

      const playTick = (time) => {

        const osc = ctx.createOscillator();

        const gainNode = ctx.createGain();

        

        osc.type = 'sine';

        osc.frequency.setValueAtTime(1500, time);

        osc.frequency.exponentialRampToValueAtTime(100, time + 0.025);

        

        gainNode.gain.setValueAtTime(0.12, time);

        gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

        

        osc.connect(gainNode);

        gainNode.connect(ctx.destination);

        

        osc.start(time);

        osc.stop(time + 0.03);

      };

      

      playTick(now + 0.1);

      playTick(now + 0.6);

      playTick(now + 1.1);

    },

    playSound(type) {

      this.init();

      const ctx = this.ctx;

      const now = ctx.currentTime;

      

      const playTone = (freq, duration, wave = 'sine', gainVal = 0.25) => {

        const osc = ctx.createOscillator();

        const g = ctx.createGain();

        osc.type = wave;

        osc.frequency.setValueAtTime(freq, now);

        g.gain.setValueAtTime(gainVal, now);

        g.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(g); g.connect(ctx.destination);

        osc.start(now); osc.stop(now + duration);

      };



      if (type === 'bell' || type === 'temple_bell' || type === 'morning_bell') {

        this.playBell();

      } else if (type === 'siren') {

        this.playSiren();

      } else if (type === 'telephone') {

        this.playTelephone();

      } else if (type === 'clock') {

        this.playClock();

      } else if (type === 'om_drone') {

        playTone(136.1, 2.0, 'sine', 0.35);

        playTone(272.2, 1.8, 'sine', 0.15);

      } else if (type === 'conch') {

        const osc = ctx.createOscillator(), g = ctx.createGain();

        osc.type = 'sawtooth';

        osc.frequency.setValueAtTime(260, now);

        osc.frequency.exponentialRampToValueAtTime(390, now + 0.4);

        osc.frequency.linearRampToValueAtTime(320, now + 1.6);

        g.gain.setValueAtTime(0.18, now);

        g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

        osc.connect(g); g.connect(ctx.destination);

        osc.start(now); osc.stop(now + 1.8);

      } else if (type === 'chime' || type === 'triangle') {

        playTone(1200, 1.2, 'sine', 0.25);

        playTone(2400, 0.8, 'sine', 0.12);

      } else if (type === 'bird') {

        [1800, 2400, 2100, 2600].forEach((f, i) => {

          const t = now + i * 0.12;

          const o = ctx.createOscillator(), g = ctx.createGain();

          o.type = 'sine'; o.frequency.setValueAtTime(f, t);

          g.gain.setValueAtTime(0.2, t);

          g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

          o.connect(g); g.connect(ctx.destination);

          o.start(t); o.stop(t + 0.1);

        });

      } else if (type === 'whistle' || type === 'bugle') {

        playTone(880, 0.6, 'sine', 0.25);

        playTone(1108, 0.7, 'sine', 0.2);

      } else if (type === 'car_horn') {

        playTone(415, 0.5, 'sawtooth', 0.15);

        playTone(330, 0.5, 'sawtooth', 0.15);

      } else if (type === 'bicycle') {

        playTone(987, 0.15, 'triangle', 0.3);

        scheduleTimeout(() => playTone(987, 0.25, 'triangle', 0.3), 160);

      } else if (type === 'train') {

        playTone(392, 0.7, 'sawtooth', 0.14);

        playTone(330, 0.7, 'sawtooth', 0.14);

      } else if (type === 'flute') {

        const o = ctx.createOscillator(), g = ctx.createGain();

        o.type = 'sine'; o.frequency.setValueAtTime(659, now);

        o.frequency.linearRampToValueAtTime(784, now + 0.5);

        g.gain.setValueAtTime(0.25, now);

        g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

        o.connect(g); g.connect(ctx.destination);

        o.start(now); o.stop(now + 1.4);

      } else if (type === 'sitar') {

        const o = ctx.createOscillator(), g = ctx.createGain();

        o.type = 'sawtooth'; o.frequency.setValueAtTime(293, now);

        o.frequency.linearRampToValueAtTime(311, now + 0.2);

        o.frequency.exponentialRampToValueAtTime(293, now + 0.9);

        g.gain.setValueAtTime(0.22, now);

        g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        o.connect(g); g.connect(ctx.destination);

        o.start(now); o.stop(now + 1.2);

      } else if (type === 'tabla' || type === 'dhol') {

        const o = ctx.createOscillator(), g = ctx.createGain();

        o.type = 'sine'; o.frequency.setValueAtTime(160, now);

        o.frequency.exponentialRampToValueAtTime(60, now + 0.35);

        g.gain.setValueAtTime(0.45, now);

        g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        o.connect(g); g.connect(ctx.destination);

        o.start(now); o.stop(now + 0.4);

      } else if (type === 'thunder') {

        playTone(70, 1.2, 'sawtooth', 0.3);

      } else if (type === 'water') {

        playTone(800, 0.08, 'sine', 0.3);

      } else if (type === 'wind') {

        playTone(180, 1.2, 'triangle', 0.25);

      } else if (type === 'cricket') {

        playTone(3200, 0.06, 'sawtooth', 0.1);

      } else if (type === 'doorbell' || type === 'cuckoo') {

        playTone(659, 0.4, 'sine', 0.25);

        scheduleTimeout(() => playTone(523, 0.6, 'sine', 0.25), 350);

      } else if (type === 'microwave') {

        playTone(1000, 0.15, 'sine', 0.25);

      } else if (type === 'trumpet') {

        playTone(587, 0.5, 'sawtooth', 0.2);

      } else if (type === 'cymbal') {

        playTone(1400, 0.8, 'sawtooth', 0.1);

      } else {

        playTone(550, 0.4, 'sine', 0.25);

      }

    }

  };



  let gameState = {

    currentLength: 1,      // Starts with 1 sound sequence

    trialInLength: 1,      // 1 or 2 trials per level

    sequence: [],          // Target sound IDs sequence

    enteredSequence: [],   // Reconstructed sound sequence

    trials: [],            // Logged trials history

    maxLevel: 0,           // Max sequence recalled successfully

    startTime: null,

    isPlayingSequence: false,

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



  const SoundRecall = {

    /**

     * Set up Sound Recall instructions

     */

    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {

      clearTrackedTimers();

      isSessionActive = true;

      sessionToken++;



      onSessionCompleteCallback = onComplete;



      gameState.currentLength = 1;

      gameState.trialInLength = 1;

      gameState.trials = [];

      gameState.maxLevel = 0;

      gameState.isPlayingSequence = false;

      gameState.recognitionActive = false;

      gameState.tutorialPlaying = false;

      gameState.tutorialTimeout = null;



      voiceLangToggle = 'hi-IN';

      gameState.speechLang = voiceLangToggle;



      // Render Instructions

      const instrTitle = document.getElementById('instr-title');

      const instrIcon = document.getElementById('instr-icon');

      const instrDesc = document.getElementById('instr-description');



      instrTitle.textContent = "Sound Recall (आवाज़ स्मरण)";

      instrIcon.textContent = "🎵";

      instrDesc.innerHTML = `

        <div class="instr-lang-section">

          <strong>🇬🇧 English Instructions:</strong>

          <p><strong>Goal:</strong> Listen to the sequence of sounds, then recall them in the same order.</p>

          <ul>

            <li>Close your eyes or listen carefully. You will hear sounds (Bell, Siren, Phone, or Clock).</li>

            <li>When the question mark <strong>?</strong> appears:

              <ul>

                <li>Tap the sound buttons in the <strong>same order</strong> they were played.</li>

                <li>Or click the microphone and speak them in sequence.</li>

              </ul>

            </li>

          </ul>

        </div>

        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">

        <div class="instr-lang-section">

          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>

          <p><strong>लक्ष्य:</strong> आवाज़ों के अनुक्रम को ध्यान से सुनें, फिर उन्हें उसी क्रम में दोहराएं।</p>

          <ul>

            <li>आवाज़ों को ध्यान से सुनें (घंटी, साइरन, फोन या घड़ी)।</li>

            <li>चमकना बंद होने और सवालिया निशान <strong>?</strong> आने पर:

              <ul>

                <li>बटन को उसी क्रम में छुएं जिस क्रम में वे बज रहे थे।</li>

                <li>या माइक दबाकर बोलें।</li>

              </ul>

            </li>

          </ul>

        </div>



        <div class="tutorial-player-container" style="margin-top: 1.5rem;">

          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">

            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>

            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">

              <button id="btn-sr-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>

              <button id="btn-sr-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>

            </div>

          </div>

        </div>

      `;



      // Warm up Web Audio

      document.body.addEventListener('click', () => { Synth.init(); }, { once: true });



      document.getElementById('btn-sr-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playTutorial('hi-IN'); };

      document.getElementById('btn-sr-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playTutorial('en-US'); };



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

            <h4>🎥 Auditory Sequence Guide (आवाज़ पहचानें)</h4>

            <span class="tutorial-badge" id="sr-tut-badge">Step 1/3</span>

          </div>

          <div class="tutorial-main-area">

            <div class="assistant-column">

              <div class="assistant-avatar-wrapper" id="sr-avatar-wrapper">

                <div class="speaking-pulse-ring"></div>

                <div class="assistant-avatar-circle">👩‍⚕️</div>

              </div>

              <div class="assistant-speech-bubble">

                <div class="assistant-speech-text" id="sr-tut-status">Loading tutorial...</div>

              </div>

            </div>

            <div class="demo-screen-column">

              <div id="sr-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction:column; align-items: center; justify-content: center; width:100%; max-width:280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm); padding:10px; gap: 8px;">

                <div id="sr-tut-speaker" style="font-size:2.8rem;">🔈</div>

                <div id="sr-tut-feedback" style="font-size:0.9rem; font-weight:bold; color:var(--secondary);">Listen closely...</div>

              </div>

            </div>

          </div>

          <div class="tutorial-player-controls">

            <div class="player-progress-bar" id="sr-tut-progress-bar">

              <div class="player-progress-fill" id="sr-tut-progress-fill"></div>

            </div>

            <div class="player-controls-row">

              <div class="player-action-buttons">

                <button id="btn-sr-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>

                <button id="btn-sr-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>

              </div>

              <button id="btn-sr-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>

            </div>

          </div>

        </div>

      `;



      const steps = {

        'hi-IN': [

          { text: "नमस्ते! चलिए आवाज़ों को याद रखने का अभ्यास करते हैं। आपको एक आवाज़ सुनाई देगी।", act: () => { document.getElementById('sr-tut-speaker').textContent = '🔈'; }, speak: "नमस्ते! चलिए आवाज़ों को याद रखने का अभ्यास करते हैं। आपको एक आवाज़ सुनाई देगी।" },

          { text: "ध्यान से सुनिए... (चाइम घंटी की आवाज़)", act: () => { document.getElementById('sr-tut-speaker').textContent = '🔊 🔔'; Synth.playSound('bell'); }, speak: "ध्यान से सुनिए।" },

          { text: "अब सवालिया निशान आने पर, माइक दबाकर बोलें: 'घंटी' या नीचे घंटी बटन को छुएं। बिल्कुल सही!", act: () => { document.getElementById('sr-tut-speaker').textContent = '❓'; document.getElementById('sr-tut-feedback').textContent = 'Matched: घंटी'; }, speak: "अब सवालिया निशान आने पर, माइक दबाकर बोलें घंटी या नीचे दिए गए घंटी के बटन को छुएं। बिल्कुल सही!" }

        ],

        'en-US': [

          { text: "Hello! Let's practice remembering sounds. You will hear an auditory sequence.", act: () => { document.getElementById('sr-tut-speaker').textContent = '🔈'; }, speak: "Hello! Let's practice remembering sounds. You will hear an auditory sequence." },

          { text: "Listen carefully... (playing Bell chime sound)", act: () => { document.getElementById('sr-tut-speaker').textContent = '🔊 🔔'; Synth.playSound('bell'); }, speak: "Listen carefully." },

          { text: "When the ? appears, tap the 'Bell' button or speak 'Bell'. Great job!", act: () => { document.getElementById('sr-tut-speaker').textContent = '❓'; document.getElementById('sr-tut-feedback').textContent = 'Matched: Bell'; }, speak: "When the question mark appears, tap the Bell button or speak Bell. Great job!" }

        ]

      };



      const runStep = () => {

        if (!isSessionActive || stepRunToken !== sessionToken) return;

        const activeSteps = steps[tState.lang];

        if (tState.currentStep >= activeSteps.length) {

          tState.isPlaying = false;

          const playBtnEl = document.getElementById('btn-sr-tut-play');

          const avatarEl = document.getElementById('sr-avatar-wrapper');

          const statusEl = document.getElementById('sr-tut-status');

          if (playBtnEl) playBtnEl.textContent = "▶️ Play";

          if (avatarEl) avatarEl.classList.remove('speaking');

          if (statusEl) statusEl.textContent = tState.lang === 'hi-IN' 

            ? "गाइड समाप्त! ऊपर दिए बटन से खेल शुरू करें।" 

            : "Guide finished! Tap Start Activity above to begin.";

          if (startBtn) startBtn.disabled = false;

          return;

        }



        const step = activeSteps[tState.currentStep];

        const badgeEl = document.getElementById('sr-tut-badge');

        const fillEl = document.getElementById('sr-tut-progress-fill');

        const statusEl = document.getElementById('sr-tut-status');

        if (!badgeEl || !fillEl || !statusEl) return;

        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;

        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';

        statusEl.textContent = step.text;

        step.act();



        const avatar = document.getElementById('sr-avatar-wrapper');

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



      document.getElementById('btn-sr-tut-play').onclick = (e) => {

        e.stopPropagation();

        if (tState.isPlaying) {

          tState.isPlaying = false;

          document.getElementById('btn-sr-tut-play').textContent = "▶️ Play";

          clearTrackedTimers();

          Voice.cancel();

        } else {

          tState.isPlaying = true;

          document.getElementById('btn-sr-tut-play').textContent = "⏸️ Pause";

          runStep();

        }

      };



      document.getElementById('btn-sr-tut-restart').onclick = (e) => {

        e.stopPropagation();

        clearTrackedTimers();

        Voice.cancel();

        tState.currentStep = 0;

        tState.isPlaying = true;

        document.getElementById('btn-sr-tut-play').textContent = "⏸️ Pause";

        runStep();

      };



      const langBtn = document.getElementById('btn-sr-tut-lang');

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

     * Generate sound sequence

     */

    generateSequence(length) {

      const seq = [];

      for (let i = 0; i < length; i++) {

        const todayList = getTodaySoundTypes();
      const randSound = todayList[Math.floor(Math.random() * todayList.length)].id;

        seq.push(randSound);

      }

      return seq;

    },



    /**

     * Start a trial sequence

     */

    startTrial() {

      if (!isSessionActive) return;

      clearTrackedTimers();

      gameState.sequence = this.generateSequence(gameState.currentLength);

      gameState.enteredSequence = [];

      gameState.isPlayingSequence = true;



      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      const activeScreen = document.getElementById('game-active-screen');

      activeScreen.innerHTML = `

        <div class="soundrecall-arena">

          <!-- Daily Theme Banner -->

          <div style="background: linear-gradient(135deg, rgba(14,165,233,0.12), rgba(16,185,129,0.12)); border: 1px solid var(--secondary); border-radius: 12px; padding: 6px 16px; margin-bottom: 0.8rem; font-weight: 700; color: var(--secondary); display: flex; align-items: center; justify-content: center; gap: 8px;">

            <span>🎵</span>

            <span>${isHindi ? getTodaySoundSet().titleHi : getTodaySoundSet().titleEn} · ${isHindi ? 'दैनिक स्तर ' + gameState.currentLength : 'Daily Level ' + gameState.currentLength}</span>

          </div>



          <div class="hanoi-stats-bar" style="max-width: 600px; margin-bottom: 1.5rem;">

            <span>${isHindi ? 'ध्वनि अनुक्रम लंबाई' : 'Sequence Length'}: ${gameState.currentLength}</span>

            <span>${isHindi ? 'प्रयास' : 'Trial'}: ${gameState.trialInLength} ${isHindi ? '2 में से' : 'of 2'}</span>

          </div>



          <div class="digitspan-feedback-text" id="sr-feedback">${isHindi ? 'तैयार हो जाइए...' : 'Get ready...'}</div>



          <!-- Central audio speaker illustration -->

          <div id="sr-speaker-visual" style="font-size: 5rem; text-align: center; margin: 2rem 0; animation: pulse 1s infinite alternate; opacity: 0.5;">🔈</div>



          <!-- Sub-action trigger buttons -->

          <div class="sr-grid" style="display: grid; grid-template-columns: repeat(2, 2fr); gap: 15px; margin: 1.5rem auto; width:100%; max-width: 440px; padding: 10px;">

            ${getTodaySoundTypes().map(s => `

              <button class="btn btn-outline sr-sound-btn" data-val="${s.id}" disabled style="height: 80px; display:flex; flex-direction:column; align-items:center; justify-content:center; opacity:0.5; cursor:default; border:2px solid var(--border-color); font-size:1.1rem;">

                <span style="font-size:1.8rem; display:block; margin-bottom:2px;">${s.emoji}</span>

                <strong>${isHindi ? s.hi : s.en}</strong>

              </button>

            `).join('')}

          </div>



          <div style="margin-bottom: 1.5rem; display: flex; align-items: center; gap: 8px; justify-content: center; font-size:0.95rem;">

            <span>${isHindi ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>

            <button id="btn-sr-toggle-lang" class="btn btn-outline btn-sm" disabled style="min-height:32px; padding: 0.2rem 0.6rem; opacity:0.5;">

              ${voiceLangToggle === 'hi-IN' ? '🇮🇳 Hindi (हिन्दी)' : '🇬🇧 English'}

            </button>

          </div>



          <div class="mr-voice-section card" style="width: 100%; max-width: 320px; padding: 1rem; text-align: center; margin: 0 auto 1.5rem auto; border: 2px solid var(--border-color); display: flex; flex-direction:column; align-items:center; gap: 10px; opacity:0.5;">

            <button id="btn-sr-mic" class="mic-pulse-btn" disabled style="width: 60px; height: 60px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.8rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm);">

              🎙️

            </button>

            <div id="sr-speech-status" style="font-size:0.9rem; font-weight: 600; color: var(--text-secondary);">${isHindi ? 'आवाज़ इनपुट तैयार' : 'Voice input ready'}</div>

          </div>

        </div>

      `;



      // Begin sequence playback after 1s delay

      scheduleTimeout(() => {

        this.playSequence(0);

      }, 1000);

    },



    /**

     * Loop play sounds in target sequence

     */

    playSequence(idx) {

      if (!isSessionActive || !gameState.isPlayingSequence) return;

      const feedbackEl = document.getElementById('sr-feedback');

      const visualEl = document.getElementById('sr-speaker-visual');

      if (!feedbackEl || !visualEl) return;



      if (idx >= gameState.sequence.length) {

        // Playback finished, enable input modes

        gameState.isPlayingSequence = false;

        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



        feedbackEl.textContent = isHindi ? "आवाज़ों को उसी क्रम में दर्ज करें:" : "Enter sounds in the same order:";

        feedbackEl.style.color = "var(--secondary)";

        visualEl.textContent = "❓";

        visualEl.style.animation = "none";

        visualEl.style.opacity = "1";



        this.enableInputs();

        gameState.startTime = new Date();

        return;

      }



      const soundId = gameState.sequence[idx];

      const soundData = getAllSoundTypes().find(s => s.id === soundId);

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



      feedbackEl.textContent = isHindi ? `सुन रहे हैं... (${idx + 1}/${gameState.sequence.length})` : `Listening... (${idx + 1}/${gameState.sequence.length})`;

      visualEl.textContent = soundData ? soundData.emoji : '🔊';

      visualEl.style.opacity = "1";



      Synth.playSound(soundId);



      // Schedule next sound (1800ms spacing to let sounds decay properly)

      scheduleTimeout(() => {

        const visNow = document.getElementById('sr-speaker-visual');

        if (visNow) {

          visNow.style.opacity = "0.5";

          visNow.textContent = "🔈";

        }

        scheduleTimeout(() => {

          this.playSequence(idx + 1);

        }, 300);

      }, 1800);

    },



    /**

     * Activates input controls

     */

    enableInputs() {

      // Buttons

      document.querySelectorAll('.sr-sound-btn').forEach(btn => {

        btn.disabled = false;

        btn.style.opacity = '1';

        btn.style.cursor = 'pointer';

        

        btn.onclick = () => {

          const val = btn.getAttribute('data-val');

          this.handleInputSound(val);

        };

      });



      // Mic

      const micBtn = document.getElementById('btn-sr-mic');

      const micStatus = document.getElementById('sr-speech-status');

      const langBtn = document.getElementById('btn-sr-toggle-lang');

      const voiceCard = document.querySelector('.mr-voice-section');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';



      langBtn.disabled = false;

      langBtn.style.opacity = '1';

      micBtn.disabled = false;

      voiceCard.style.opacity = '1';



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

              this.parseSpeechSound(result);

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



      // Voice prompt to start recall

      const speakPrompt = voiceLangToggle.startsWith('hi') 

        ? "आवाज़ों को उसी क्रम में छूकर या बोलकर चुनें।" 

        : "Tap or say the sounds in the same order.";

      Voice.speak(speakPrompt, voiceLangToggle);

    },



    /**

     * Speech processing mapping

     */

    parseSpeechSound(transcript) {

      const phrase = transcript.toLowerCase();

      const tempIds = [];



      // Split words and match sounds

      const words = phrase.split(/\s+/);

      words.forEach(word => {

        getAllSoundTypes().forEach(s => {

          const matchers = [...s.englishMatch, ...s.hindiMatch, s.en.toLowerCase(), s.hi.toLowerCase()];

          if (matchers.some(m => word.includes(m))) {

            tempIds.push(s.id);

          }

        });

      });



      if (tempIds.length > 0) {

        tempIds.forEach(id => {

          this.handleInputSound(id);

        });

        const micStatus = document.getElementById('sr-speech-status');

        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

        micStatus.textContent = isHindi ? `सुनाई दिया: ${tempIds.map(id => getAllSoundTypes().find(s => s.id === id).hi).join(', ')}` : `Heard: ${tempIds.map(id => getAllSoundTypes().find(s => s.id === id).en).join(', ')}`;

        micStatus.style.color = 'var(--accent-green)';

      } else {

        const micStatus = document.getElementById('sr-speech-status');

        const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

        micStatus.textContent = isHindi ? `सुनाई दिया: "${transcript}" (कोई मिलान नहीं)` : `Heard: "${transcript}" (No match)`;

        micStatus.style.color = 'var(--accent-orange)';

      }

    },



    /**

     * Logic when a sound is entered

     */

    handleInputSound(soundId) {

      if (!isSessionActive || gameState.isPlayingSequence) return;



      gameState.enteredSequence.push(soundId);

      Synth.playSound(soundId);



      // Visual brief flash of button

      const btn = document.querySelector(`.sr-sound-btn[data-val="${soundId}"]`);

      if (btn) {

        const originalBg = btn.style.background;

        btn.style.background = 'var(--primary-light)';

        scheduleTimeout(() => {

          btn.style.background = originalBg;

        }, 300);

      }



      // Check if full length is input

      if (gameState.enteredSequence.length === gameState.sequence.length) {

        this.evaluateResponse();

      }

    },



    /**

     * Evaluation logic

     */

    evaluateResponse() {

      if (!isSessionActive) return;

      // Disable inputs

      document.querySelectorAll('.sr-sound-btn').forEach(btn => btn.disabled = true);

      const micBtn = document.getElementById('btn-sr-mic');

      if (micBtn) micBtn.disabled = true;



      const duration = new Date() - gameState.startTime;

      const correct = (gameState.enteredSequence.length === gameState.sequence.length) &&

                      gameState.enteredSequence.every((val, i) => val === gameState.sequence[i]);



      const trialLog = {

        level: gameState.currentLength,

        length: gameState.currentLength,

        sequence: [...gameState.sequence],

        entered: [...gameState.enteredSequence],

        correct: correct,

        duration: duration

      };

      gameState.trials.push(trialLog);



      const feedbackEl = document.getElementById('sr-feedback');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      let voicePrompt = "";



      if (correct) {

        gameState.maxLevel = Math.max(gameState.maxLevel, gameState.currentLength);

        // Auto-save sound recall progress immediately
        if (onSessionCompleteCallback) {
          onSessionCompleteCallback(gameState.trials, { soundRecallMax: gameState.maxLevel });
        }

        if (feedbackEl) {

          feedbackEl.textContent = isHindi ? "बिल्कुल सही! बहुत बढ़िया।" : "Correct! Well done.";

          feedbackEl.style.color = "var(--accent-green)";

        }

        voicePrompt = isHindi ? "सही जवाब।" : "Correct!";



        if (gameState.currentLength < 6) {

          gameState.currentLength++;

          gameState.trialInLength = 1;

          Voice.speak(voicePrompt, voiceLangToggle);

          scheduleTimeout(() => this.startTrial(), 1500);

        } else {

          // Reached Max Length 6

          const maxLevelMsg = isHindi 

            ? "बधाई हो! आपने अधिकतम स्तर छह पार कर लिया है।" 

            : "Congratulations! You have completed the maximum level six.";

          if (feedbackEl) feedbackEl.textContent = maxLevelMsg;

          Voice.speak(maxLevelMsg, voiceLangToggle);

          scheduleTimeout(() => this.finishSession(), 2500);

        }

      } else {

        if (feedbackEl) {

          feedbackEl.textContent = isHindi ? "गलत जवाब।" : "Incorrect sequence.";

          feedbackEl.style.color = "var(--accent-red)";

        }

        voicePrompt = isHindi ? "गलत जवाब।" : "Incorrect.";



        if (gameState.trialInLength === 1) {

          gameState.trialInLength = 2;

          if (feedbackEl) feedbackEl.textContent += isHindi ? " कृपया इसी लंबाई का एक और प्रयास करें।" : " Try another sequence of the same length.";

          Voice.speak(voicePrompt + (isHindi ? " एक और प्रयास करें।" : " Try another sequence."), voiceLangToggle);

          scheduleTimeout(() => this.startTrial(), 2200);

        } else {

          // Clinical endpoint failure

          if (feedbackEl) feedbackEl.textContent += isHindi ? " गेम समाप्त।" : " Task sequence finished.";

          Voice.speak(voicePrompt + (isHindi ? " गेम समाप्त।" : " Game completed."), voiceLangToggle);

          scheduleTimeout(() => this.finishSession(), 2200);

        }

      }

    },



    /**

     * Finish game and save details

     */

    finishSession() {

      this.cleanup();

      const summary = {

        soundRecallMax: gameState.maxLevel

      };



      document.getElementById('game-active-screen').classList.add('hidden');

      const resultsScreen = document.getElementById('game-results-screen');

      resultsScreen.classList.remove('hidden');



      const statsContainer = document.getElementById('results-stats-container');

      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      statsContainer.innerHTML = `

        <div class="result-metric">

          <div class="metric-val">${gameState.maxLevel}</div>

          <div class="metric-lbl">${isHindi ? 'अधिकतम ध्वनि क्षमता' : 'Max Sound Span'}</div>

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



    cleanup() {

      isSessionActive = false;

      sessionToken++;

      Voice.stopListening();

      Voice.cancel();

      clearTrackedTimers();

      gameState.isPlayingSequence = false;

      gameState.recognitionActive = false;

    },

    exitAndSave() {

      this.cleanup();

      const summary = {

        soundRecallMax: gameState.maxLevel || 0

      };

      if (onSessionCompleteCallback && gameState.trials.length > 0) {

        onSessionCompleteCallback(gameState.trials, summary);

      }

      return { trials: gameState.trials, summary };

    }

  };



  window.MindSpring = window.MindSpring || {};

  window.MindSpring.SoundRecall = SoundRecall;



})(window);

