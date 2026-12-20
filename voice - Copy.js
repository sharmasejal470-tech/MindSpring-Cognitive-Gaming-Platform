/**
 * MindSpring Cognitive Platform - Voice Assistant Utility (voice.js)
 * Manages Speech-to-Text (SpeechRecognition) and Text-to-Speech (speechSynthesis)
 * with support for English and Hindi.
 */

(function (window) {
  'use strict';

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let activeUtterance = null; // Prevent Chrome garbage collection bug
  let recognitionInstance = null; // Track active speech recognition instance
  let speakTimeout = null; // Track pending speak delay

  const HINDI_TRANSLITERATION_MAP = {
    // Digit Span
    "नमस्ते! चलिए नंबरों को याद रखने का अभ्यास करते हैं। स्क्रीन पर कुछ नंबर एक-एक करके चमकेंगे। उन्हें ध्यान से देखें, जैसे पहले आया पाँच।":
    "Namaste! Chaliye numbero ko yaad rakhne ka abhyas karte hain. Screen par kuch number ek-ek karke chamkenge. Unhe dhyaan se dekhein, jaise pehle aaya paanch.",
    "और अब आया दो। इन दोनों को याद रखें।":
    "Aur ab aaya do. In dono ko yaad rakhein.",
    "अब नंबर गायब हो गए हैं और सवालिया निशान आया है। अब आपकी बारी है!":
    "Ab number gaayab ho gaye hain aur sawaliya nishaan aaya hai. Ab aapki baari hai!",
    "माइक बटन दबाएं और बोलें: पाँच, दो। या आप स्क्रीन के बटनों को भी छू सकते हैं।":
    "Mic button dabaye aur bole: paanch, do. Ya aap screen ke button-o ko bhi choo sakte hain.",
    "बहुत बढ़िया! आपका जवाब सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।":
    "Bahut badhiya! Aapka jawaab sahi hai. Ab khel shuru karne ke liye taiyaar ho jaiye.",
    
    // Spatial Span
    "नमस्ते! चलिए चमकते घेरों का खेल सीखते हैं। यहाँ कुछ घेरे हैं। इनमें से कुछ घेरे एक क्रम में चमकेंगे। देखिए, घेरा नंबर तीन चमका।":
    "Namaste! Chaliye chamakte ghero ka khel seekhte hain. Yahaan kuch ghere hain. Inme se kuch ghere ek kram mein chamkenge. Dekhiye, ghera number teen chamka.",
    "चamakna band hone par, aapko usi kram mein unhe choona hai.":
    "Chamakna band hone par, aapko usi kram mein unhe choona hai.",
    "चमकना बंद होने पर, आपको उसी क्रम में उन्हें छूना है।":
    "Chamakna band hone par, aapko usi kram mein unhe choona hai.",
    "या फिर माइक बटन दबाकर बोलिए: तीन। चलिए कोशिश करते हैं।":
    "Ya phir mic button dabakar boliye: teen. Chaliye koshish karte hain.",
    "बहुत बढ़िया! आपका जवाब बिल्कुल सही है। अब खेल शुरू करने के लिए तैयार हो जाइए।":
    "Bahut badhiya! Aapka jawaab bilkul sahi hai. Ab khel shuru karne ke liye taiyaar ho jaiye.",
    
    // Memory Recall
    "नमस्ते! चलिए अपनी याददाश्त का परीक्षण करते हैं। मैं आपको कुछ चीज़ें दिखाऊँगी। इन्हें ध्यान से देखें और याद रखें: सेब, चाबी, गाड़ी।":
    "Namaste! Chaliye apni yaaddasht ka pareekshan karte hain. Main aapko kuch cheezein dikhaungi. Inhein dhyaan se dekhein aur yaad rakhein: seb, chaabi, gaadi.",
    "अब ये चीज़ें गायब होकर सवालिया निशान के पीछे छिप गई हैं।":
    "Ab ye cheezein gaayab hokar sawaliya nishaan ke peeche chhip gayi hain.",
    "अब माइक बटन दबाइए और मुझे उन चीज़ों के नाम बताइए, जैसे: सेब, चाबी, गाड़ी।":
    "Ab mic button dabaiye aur mujhe un cheezon ke naam bataiye, jaise: seb, chaabi, gaadi.",
    "बहुत शानदार! आपने बिल्कुल सही याद रखा। अब खेलने के लिए तैयार हो जाइए।":
    "Bahut shaandar! Aapne bilkul sahi yaad rakha. Ab khelne ke liye taiyaar ho jaiye.",

    // Game cues / prompts
    "कृपया नंबर उसी क्रम में बोलें या टाइप करें।": "Kripya number usi kram mein bolein ya type karein.",
    "कृपया नंबरों को उल्टे क्रम में बोलें या टाइप करें।": "Kripya numbero ko ulte kram mein bolein ya type karein.",
    "फॉरवर्ड ब्लॉक समाप्त हुआ। अब बैकवर्ड ब्लॉक शुरू होगा। इसमें आपको उल्टे क्रम में नंबर बताने होंगे। जैसे चार, सात, दो के लिए दो, सात, चार कहें।":
    "Forward block smaapt hua. Ab backward block shuru hoga. Isme aapko ulte kram mein number batane honge. Jaise chaar, saat, do ke liye do, saat, chaar kahein.",
    "अब आपकी बारी है। गोल घेरों को छुएं या उनके नंबर बोलें।":
    "Ab aapki baari hai. Gol ghero ko chooein ya unke number bolein.",
    "माइक बटन दबाएं और याद की हुई चीज़ों के नाम बताएं।":
    "Mic button dabaye aur yaad ki hui cheezon ke naam batayein.",
    "बिल्कुल सही! बहुत बढ़िया।": "Bilkul sahi! Bahut badhiya.",
    "बधाई हो! आपने अधिकतम स्तर छह पार कर लिया है।": "Badhaai ho! Aapne adhitam star chhah paar kar liya hai.",
    "गलत जवाब।": "Galat jawaab.",
    " कृपया इसी लंबाई का एक और प्रयास करें।": " Kripya isi lambai ka ek aur prayaas karein.",
    " टास्क समाप्त हुआ।": " Task smaapt hua.",

    // Card Match
    "नमस्ते! चलिए कार्ड मिलाने का खेल सीखते हैं। स्क्रीन पर कुछ उल्टे कार्ड दिखेंगे।":
    "Namaste! Chaliye card milaane ka khel seekhte hain. Screen par kuch ulte card dikhenge.",
    "पहले कार्ड को पलटने पर सेब दिखा। याद रखें कि सेब यहाँ है।":
    "Pehle card ko palatne par seb dikha. Yaad rakhein ki seb yahaan hai.",
    "अब दूसरा कार्ड पलटते हैं। अरे वाह! यह भी सेब है।":
    "Ab doosra card palatte hain. Are waah! Yeh bhi seb hai.",
    "दोनों का मिलान हो गया! अब वे खुले ही रहेंगे। आपका खेल शुरू करने के लिए तैयार है।":
    "Dono ka milan ho gaya! Ab ve khule hi rahenge. Aapka khel shuru karne ke liye taiyaar hai.",
    "गाइड समाप्त! ऊपर दिए बटन से खेल शुरू करें।":
    "Guide smaapt! Upar diye button se khel shuru karein.",
    "जोड़ी मिल गई।": "Jodi mil gayi.",
    "वाह! जोड़ी मिल गई।": "Waah! Jodi mil gayi.",
    "ओह! अलग कार्ड हैं।": "Oh! Alag card hain.",
    "जोड़ियाँ ढूंढे!": "Jodiyaan dhoondhein!",
    "शानदार प्रदर्शन!": "Shaandar pradarshan!",
    "स्तर 1। ताश मिलाना शुरू करें!": "Level ek. Taash milaana shuru karein!",
    "स्तर 2। ताश मिलाना शुरू करें!": "Level do. Taash milaana shuru karein!",
    "स्तर 3। ताश मिलाना शुरू करें!": "Level teen. Taash milaana shuru karein!",
    "स्तर 4। ताश मिलाना शुरू करें!": "Level chaar. Taash milaana shuru karein!",
    "चलिए अगले स्तर 2 पर चलते हैं।": "Chaliye agle level do par chalte hain.",
    "चलिए अगले स्तर 3 पर चलते हैं।": "Chaliye agle level teen par chalte hain.",
    "चलिए अगले स्तर 4 पर चलते हैं।": "Chaliye agle level chaar par chalte hain.",
    "बधाई हो! आपने सभी स्तर सफलतापूर्वक पार कर लिए हैं।": "Badhaai ho! Aapne sabhi level safaltaapoorvak paar kar liye hain.",

    // Odd One Out
    "नमस्ते! यहाँ चार शब्द हैं: सेब, केला, संतरा और हथौड़ा।":
    "Namaste! Yahaan chaar shabd hain: seb, kela, santra aur hathoda.",
    "सेब, केला और संतरा तो फल हैं। हथौड़ा एक औजार है, इसलिए यह अलग है।":
    "Seb, kela aur santra to phal hain. Hathoda ek aujaar hai, isliye yeh alag hai.",
    "हम हथौड़े पर क्लिक करते हैं या माइक दबाकर बोलते हैं हथौड़ा। बिल्कुल सही! अब खेल शुरू करें।":
    "Hum hathode par click karte hain ya mic dabakar bolte hain hathoda. Bilkul sahi! Ab khel shuru karein.",
    "डेमो समाप्त! ऊपर दिए बटन से खेल शुरू करें।":
    "Demo smaapt! Upar diye button se khel shuru karein.",
    "इनमें से कौन सा अलग है?": "Inme se kaun sa alag hai?",
    "समूह से अलग विकल्प चुनें:": "Samooh se alag vikalp chunein:",
    "बिल्कुल सही!": "Bilkul sahi!",

    // Sound Recall
    "नमस्ते! चलिए आवाज़ों को याद रखने का अभ्यास करते हैं। आपको एक आवाज़ सुनाई देगी।":
    "Namaste! Chaliye aawazon ko yaad rakhne ka abhyas karte hain. Aapko ek aawaz sunai degi.",
    "ध्यान से सुनिए।": "Dhyaan se suniye.",
    "अब सवालिया निशान आने पर, माइक दबाकर बोलें घंटी या नीचे दिए गए घंटी के बटन को छुएं। बिल्कुल सही!":
    "Ab sawaliya nishaan aane par, mic dabakar bolein ghanti ya neeche diye gaye ghanti ke button ko chooein. Bilkul sahi!",
    "तैयार हो जाइए...": "Taiyaar ho jaiye...",
    "आवाज़ों को उसी क्रम में दर्ज करें:": "Aawazon ko usi kram mein darj karein:",
    "आवाज़ों को उसी क्रम में छूकर या बोलकर चुनें।": "Aawazon ko usi kram mein chookar ya bolkar chunein.",
    "सही जवाब।": "Sahi jawaab.",
    "एक और प्रयास करें।": "Ek aur prayaas karein.",
    "गेम समाप्त।": "Game smaapt."
  };

  /**
   * Fallback Devanagari to Romanized Hindi transliterated phonetics
   */
  function transliterateDevanagari(text) {
    if (!text) return text;
    const map = {
      'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'an', 'अः': 'ah',
      'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', '्': '',
      'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
      'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
      'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
      'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
      'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
      'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
      'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
      'ड़': 'd', 'ढ़': 'dh', '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
    };
    let result = '';
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      result += map[char] || char;
    }
    return result;
  }

  let isListeningActive = false;

  const Voice = {
    /**
     * Check if speech recognition is supported in this browser
     */
    isSpeechSupported() {
      return !!SpeechRecognition;
    },

    /**
     * Cancel any active speech and clear pending speak timeouts
     */
    cancel() {
      if (speakTimeout !== null) {
        clearTimeout(speakTimeout);
        speakTimeout = null;
      }
      if (activeUtterance) {
        activeUtterance.onend = null;
        activeUtterance.onerror = null;
      }
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch (e) {
          console.warn("Error calling speechSynthesis.cancel", e);
        }
      }
      activeUtterance = null;
      window.activeUtteranceRef = null;
    },

    /**
     * Speak text using Web Speech Synthesis
     * @param {string} text - The text to speak
     * @param {string} lang - Language code ('hi-IN' or 'en-US')
     * @param {function} onEndCallback - Callback when speaking finishes
     * @param {number} rateMultiplier - Multiplier for speaking rate (default 1.0)
     */
    speak(text, lang = 'en-US', onEndCallback = null, rateMultiplier = 1.0) {
      if (!window.speechSynthesis) {
        if (onEndCallback) onEndCallback();
        return;
      }

      try {
        // Clear any pending speak timeouts and stop current speech
        this.cancel();

        // Delay starting the new speak to let the browser process cancel()
        speakTimeout = setTimeout(() => {
          try {
            speakTimeout = null;
            let speakText = text;
            let speakLang = lang;
            
            // Attempt to find a suitable voice for the selected language case-insensitively
            const voices = window.speechSynthesis.getVoices();
            const targetLang = lang.toLowerCase().replace('_', '-');
            const targetShort = targetLang.slice(0, 2);
            
            let voice = voices.find(v => {
              const vLang = v.lang.toLowerCase().replace('_', '-');
              return vLang === targetLang;
            });
            if (!voice) {
              voice = voices.find(v => {
                const vLang = v.lang.toLowerCase().replace('_', '-');
                return vLang.startsWith(targetShort);
              });
            }

            // Fallback for Hindi when no native Hindi voice is installed on client system
            if (!voice && targetShort === 'hi') {
              let romanized = HINDI_TRANSLITERATION_MAP[text];
              if (!romanized && /[\u0900-\u097F]/.test(text)) {
                romanized = transliterateDevanagari(text);
              }
              if (romanized) {
                speakText = romanized;
                speakLang = 'en-IN';
                // Prioritize Indian English (en-IN) voice for phonetic Indian accent
                voice = voices.find(v => {
                  const vLang = v.lang.toLowerCase().replace('_', '-');
                  return vLang === 'en-in' || vLang.startsWith('en-in');
                });
                if (!voice) {
                  // Fallback to any generic English voice if en-IN is not available
                  voice = voices.find(v => {
                    const vLang = v.lang.toLowerCase().replace('_', '-');
                    return vLang.startsWith('en');
                  });
                }
              }
            }

            activeUtterance = new SpeechSynthesisUtterance(speakText);
            activeUtterance.lang = speakLang;
            if (voice) {
              activeUtterance.voice = voice;
            }

            // Slower speaking rate for elderly clarity (0.65 for Hindi, 0.70 for English)
            const baseRate = speakLang.startsWith('hi') ? 0.65 : 0.70;
            activeUtterance.rate = baseRate * rateMultiplier;
            activeUtterance.pitch = 1.0;

            activeUtterance.onend = () => {
              activeUtterance = null;
              window.activeUtteranceRef = null;
              if (onEndCallback) onEndCallback();
            };

            activeUtterance.onerror = (e) => {
              const errCode = (e && e.error) ? String(e.error).toLowerCase() : '';
              activeUtterance = null;
              window.activeUtteranceRef = null;
              if (errCode !== 'interrupted' && errCode !== 'canceled' && errCode !== 'cancelled') {
                console.warn("SpeechSynthesis unavailable:", errCode || e);
                if (onEndCallback) onEndCallback();
              }
            };

            // Keep reference globally to prevent garbage collection cut-offs
            window.activeUtteranceRef = activeUtterance;

            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
            try {
              window.speechSynthesis.resume();
            } catch (rErr) {}

            window.speechSynthesis.speak(activeUtterance);
          } catch (speakErr) {
            console.error("Delayed speak failed:", speakErr);
            activeUtterance = null;
            window.activeUtteranceRef = null;
            if (onEndCallback) onEndCallback();
          }
        }, 150); // 150ms delay resets the browser's speech engine queues
      } catch (err) {
        console.error("Speech Synthesis failed:", err);
        activeUtterance = null;
        window.activeUtteranceRef = null;
        if (onEndCallback) onEndCallback();
      }
    },

    /**
     * Listen for voice input continuously (capturing all words/numbers spoken across pauses)
     * Supports both signature patterns: listen(lang, onResult, onStatusChange) and listen(onResult, onError, lang)
     */
    listen(arg1, arg2, arg3) {
      let lang = 'en-US';
      let onResult = null;
      let onStatusChange = null;

      if (typeof arg1 === 'string') {
        lang = arg1;
        onResult = arg2;
        onStatusChange = arg3;
      } else if (typeof arg1 === 'function') {
        onResult = arg1;
        onStatusChange = arg2;
        if (typeof arg3 === 'string') lang = arg3;
      }

      if (!this.isSpeechSupported()) {
        if (typeof onStatusChange === 'function') {
          onStatusChange('error', 'Speech recognition not supported in this browser. Please use Google Chrome.');
        }
        return null;
      }

      // Stop any active recognition and cancel ongoing TTS speaking
      this.stopListening();
      this.cancel();
      isListeningActive = true;

      const startRecognition = () => {
        if (!isListeningActive) return;

        try {
          recognitionInstance = new SpeechRecognition();
          recognitionInstance.continuous = true;
          recognitionInstance.interimResults = true;
          recognitionInstance.maxAlternatives = 1;
          recognitionInstance.lang = lang;

          recognitionInstance.onstart = () => {
            if (typeof onStatusChange === 'function') {
              onStatusChange('listening', lang === 'hi-IN' ? 'सुन रहे हैं... बोलिए' : 'Listening... Speak now');
            }
          };

          recognitionInstance.onresult = (event) => {
            if (typeof onStatusChange === 'function') {
              onStatusChange('processing', 'Processing...');
            }
            
            let fullTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const res = event.results[i];
              const text = res[0].transcript;
              if (res.isFinal || text.trim().length > 0) {
                fullTranscript += text + ' ';
              }
            }

            if (fullTranscript.trim().length > 0) {
              if (typeof onResult === 'function') {
                onResult(fullTranscript.trim(), true);
              }
            }
          };

          recognitionInstance.onerror = (event) => {
            if (event.error === 'no-speech' || event.error === 'aborted') {
              return; // Ignore silence pauses during continuous listening
            }
            console.error("Speech recognition error:", event);
            let errorMsg = 'Voice error: ' + event.error;
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
              errorMsg = lang === 'hi-IN' ? 'माइक एक्सेस की अनुमति नहीं है' : 'Microphone access denied';
              isListeningActive = false;
            } else if (event.error === 'audio-capture' || event.error === 'network' || event.error === 'bad-grammar') {
              isListeningActive = false;
            }
            if (typeof onStatusChange === 'function') {
              onStatusChange('error', errorMsg);
            }
          };

          recognitionInstance.onend = () => {
            if (isListeningActive) {
              // Seamlessly restart recognition while mic is active with small safety delay
              setTimeout(() => {
                if (isListeningActive && recognitionInstance) {
                  try {
                    recognitionInstance.start();
                  } catch (e) {
                    if (typeof onStatusChange === 'function') {
                      onStatusChange('done', 'Done');
                    }
                    isListeningActive = false;
                    recognitionInstance = null;
                  }
                }
              }, 250);
            } else {
              if (typeof onStatusChange === 'function') {
                onStatusChange('done', 'Done');
              }
              recognitionInstance = null;
            }
          };

          recognitionInstance.start();
        } catch (err) {
          console.error("Failed to start SpeechRecognition:", err);
          if (typeof onStatusChange === 'function') {
            onStatusChange('error', 'Failed to start mic');
          }
          isListeningActive = false;
        }
      };

      startRecognition();
      return recognitionInstance;
    },

    /**
     * Stop active voice listening
     */
    stopListening() {
      isListeningActive = false;
      if (recognitionInstance) {
        try {
          recognitionInstance.abort();
          recognitionInstance.stop();
        } catch (e) {
          console.warn("Error stopping speech recognition", e);
        }
        recognitionInstance = null;
      }
    },

    /**
     * Helper to load voices (some browsers fetch voices asynchronously)
     */
    initVoices() {
      if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          // Warm up voices load
          window.speechSynthesis.getVoices();
        };
      }
    },

    /**
     * Speaks dynamic contextual daily orientation prompt for patient
     */
    speakOrientation(profile, lang = 'hi-IN', onEndCallback = null) {
      if (!profile) return;
      const nickname = profile.nickname || profile.subjectId || 'Friend';
      const now = new Date();
      const optionsDate = { weekday: 'long', month: 'long', day: 'numeric' };
      const dateStr = now.toLocaleDateString(lang === 'hi-IN' ? 'hi-IN' : 'en-US', optionsDate);
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      const hour = now.getHours();
      let greeting = lang === 'hi-IN' ? 'नमस्ते' : 'Good day';
      if (hour < 12) {
        greeting = lang === 'hi-IN' ? 'शुभ प्रभात (Good Morning)' : 'Good morning';
      } else if (hour < 17) {
        greeting = lang === 'hi-IN' ? 'शुभ दोपहर (Good Afternoon)' : 'Good afternoon';
      } else {
        greeting = lang === 'hi-IN' ? 'शुभ संध्या (Good Evening)' : 'Good evening';
      }

      let routineText = '';
      if (hour < 11 && profile.morningMed) {
        routineText = lang === 'hi-IN' 
          ? `आपकी सुबह की दवा का समय है: ${profile.morningMed}।`
          : `Your morning medicine is scheduled: ${profile.morningMed}.`;
      } else if (hour < 16 && profile.afternoonRoutine) {
        routineText = lang === 'hi-IN' 
          ? `आपकी दोपहर की गतिविधि है: ${profile.afternoonRoutine}।`
          : `Your afternoon routine is: ${profile.afternoonRoutine}.`;
      } else if (profile.eveningMed) {
        routineText = lang === 'hi-IN' 
          ? `आपकी शाम की दवा का समय है: ${profile.eveningMed}।`
          : `Your evening medicine is scheduled: ${profile.eveningMed}.`;
      }

      let caregiverNote = '';
      if (profile.caregiverName) {
        const relation = profile.familyCues || (lang === 'hi-IN' ? 'आपके देखभालकर्ता' : 'your caregiver');
        caregiverNote = lang === 'hi-IN'
          ? `${profile.caregiverName} (${relation}) आपके साथ हैं।`
          : `${profile.caregiverName} (${relation}) is looking out for you today.`;
      }

      const promptText = lang === 'hi-IN'
        ? `${greeting} ${nickname} जी! आज ${dateStr} है। समय हुआ है ${timeStr}। ${routineText} ${caregiverNote}`
        : `${greeting}, ${nickname}! Today is ${dateStr}. The time is ${timeStr}. ${routineText} ${caregiverNote}`;

      this.speak(promptText, lang, onEndCallback);
    },

    /**
     * Check active listening status
     */
    isListening() {
      return isListeningActive;
    }
  };

  // Warm up speech voices on load
  Voice.initVoices();

  // Export to namespace
  window.MindSpring = window.MindSpring || {};
  window.MindSpring.Voice = Voice;

})(window);
