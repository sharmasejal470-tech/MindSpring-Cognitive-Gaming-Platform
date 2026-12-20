/**
 * MindSpring Cognitive Platform - Culinary Memory Engine (cookinggame.js)
 * Cooking & Recipe Master game designed for elderly dementia memory assistance,
 * procedural sequencing, executive planning, and cognitive tracking.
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

  // Days of the week names for localized banners
  const DAY_NAMES = {
    'en-US': ['Sunday Special ☀️', 'Monday Special 🌅', 'Tuesday Special 🍵', 'Wednesday Special 🍲', 'Thursday Special 🍮', 'Friday Special 🥞', 'Saturday Special ☕'],
    'hi-IN': ['रविवार स्पेशल ☀️', 'सोमवार स्पेशल 🌅', 'मंगलवार स्पेशल 🍵', 'बुधवार स्पेशल 🍲', 'गुरुवार स्पेशल 🍮', 'शुक्रवार स्पेशल 🥞', 'शनिवार स्पेशल ☕']
  };

  const RECIPES = [
    // --- SUNDAY RECIPES (day 0) ---
    {
      id: 'puri_bhaji',
      day: 0,
      level: 1,
      nameEn: 'Sunday Special: Puri Bhaji',
      nameHi: 'रविवार स्पेशल: पूरी भाजी',
      icon: '🫓',
      sequence: [
        { id: 'flour', nameEn: 'Wheat Dough', nameHi: 'आटा', icon: '🌾' },
        { id: 'oil', nameEn: 'Cooking Oil', nameHi: 'तेल', icon: '🛢️' },
        { id: 'potato', nameEn: 'Boiled Potato', nameHi: 'आलू', icon: '🥔' }
      ],
      distractors: [
        { id: 'watermelon', nameEn: 'Watermelon', nameHi: 'तरबूज', icon: '🍉' },
        { id: 'chocolate', nameEn: 'Chocolate', nameHi: 'चॉकलेट', icon: '🍫' }
      ]
    },
    {
      id: 'mango_smoothie',
      day: 0,
      level: 2,
      nameEn: 'Sunday Special: Mango Smoothie',
      nameHi: 'रविवार स्पेशल: आम की स्मूदी',
      icon: '🥤',
      sequence: [
        { id: 'mango', nameEn: 'Sweet Mango', nameHi: 'आम', icon: '🥭' },
        { id: 'milk', nameEn: 'Chilled Milk', nameHi: 'दूध', icon: '🥛' },
        { id: 'honey', nameEn: 'Pure Honey', nameHi: 'शहद', icon: '🍯' },
        { id: 'ice', nameEn: 'Ice Cubes', nameHi: 'बर्फ', icon: '🧊' }
      ],
      distractors: [
        { id: 'salt', nameEn: 'Salt', nameHi: 'नमक', icon: '🧂' },
        { id: 'garlic', nameEn: 'Garlic', nameHi: 'लहसुन', icon: '🧄' }
      ]
    },
    {
      id: 'shahi_paneer',
      day: 0,
      level: 3,
      nameEn: 'Sunday Feast: Royal Shahi Paneer',
      nameHi: 'रविवार स्पेशल: शाही पनीर',
      icon: '🍲',
      sequence: [
        { id: 'paneer', nameEn: 'Fresh Paneer', nameHi: 'पनीर', icon: '🧀' },
        { id: 'tomato_gravy', nameEn: 'Tomato Puree', nameHi: 'टमाटर ग्रेवी', icon: '🍅' },
        { id: 'butter', nameEn: 'Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'cream', nameEn: 'Fresh Cream', nameHi: 'मलाई', icon: '🥛' },
        { id: 'garam_masala', nameEn: 'Spices', nameHi: 'गरम मसाला', icon: '🫚' }
      ],
      distractors: [
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'banana', nameEn: 'Banana', nameHi: 'केला', icon: '🍌' }
      ]
    },

    // --- MONDAY RECIPES (day 1) ---
    {
      id: 'chai',
      day: 1,
      level: 1,
      nameEn: 'Monday Special: Masala Chai',
      nameHi: 'सोमवार स्पेशल: स्वादिष्ट मसाला चाय',
      icon: '☕',
      sequence: [
        { id: 'water', nameEn: 'Water', nameHi: 'पानी', icon: '💧' },
        { id: 'tealeaves', nameEn: 'Tea Leaves', nameHi: 'चाय पत्ती', icon: '🍃' },
        { id: 'milk', nameEn: 'Fresh Milk', nameHi: 'दूध', icon: '🥛' }
      ],
      distractors: [
        { id: 'watermelon', nameEn: 'Watermelon', nameHi: 'तरबूज', icon: '🍉' },
        { id: 'salt', nameEn: 'Salt', nameHi: 'नमक', icon: '🧂' }
      ]
    },
    {
      id: 'sandwich',
      day: 1,
      level: 2,
      nameEn: 'Monday Special: Veggie Sandwich',
      nameHi: 'सोमवार स्पेशल: वेजिटेबल सैंडविच',
      icon: '🥪',
      sequence: [
        { id: 'bread', nameEn: 'Bread Slices', nameHi: 'ब्रेड', icon: '🍞' },
        { id: 'butter', nameEn: 'Creamy Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'cucumber', nameEn: 'Cucumber', nameHi: 'खीरा', icon: '🥒' },
        { id: 'tomato', nameEn: 'Tomato Slices', nameHi: 'टमाटर', icon: '🍅' }
      ],
      distractors: [
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'apple', nameEn: 'Apple', nameHi: 'सेब', icon: '🍎' }
      ]
    },
    {
      id: 'dal_tadka',
      day: 1,
      level: 3,
      nameEn: 'Monday Feast: Dal Tadka & Jeera Rice',
      nameHi: 'सोमवार स्पेशल: दाल तड़का और जीरा राइस',
      icon: '🍲',
      sequence: [
        { id: 'dal', nameEn: 'Yellow Lentils', nameHi: 'दाल', icon: '🥣' },
        { id: 'rice', nameEn: 'Basmati Rice', nameHi: 'चावल', icon: '🍚' },
        { id: 'ghee', nameEn: 'Pure Ghee', nameHi: 'घी', icon: '🧈' },
        { id: 'cumin', nameEn: 'Cumin Seeds', nameHi: 'जीरा', icon: '🫚' },
        { id: 'chilli', nameEn: 'Green Chilli', nameHi: 'हरी मिर्च', icon: '🌶️' }
      ],
      distractors: [
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'apple', nameEn: 'Apple', nameHi: 'सेब', icon: '🍎' }
      ]
    },

    // --- TUESDAY RECIPES (day 2) ---
    {
      id: 'poha',
      day: 2,
      level: 1,
      nameEn: 'Tuesday Special: Kanda Poha',
      nameHi: 'मंगलवार स्पेशल: कांदा पोहा',
      icon: '🥣',
      sequence: [
        { id: 'poha_rice', nameEn: 'Flattened Rice', nameHi: 'पोहा', icon: '🍚' },
        { id: 'onion', nameEn: 'Onion', nameHi: 'प्याज', icon: '🧅' },
        { id: 'lemon', nameEn: 'Lemon Juice', nameHi: 'नींबू', icon: '🍋' }
      ],
      distractors: [
        { id: 'milk', nameEn: 'Milk', nameHi: 'दूध', icon: '🥛' },
        { id: 'grapes', nameEn: 'Grapes', nameHi: 'अंगूर', icon: '🍇' }
      ]
    },
    {
      id: 'tomato_soup',
      day: 2,
      level: 2,
      nameEn: 'Tuesday Special: Creamy Tomato Soup',
      nameHi: 'मंगलवार स्पेशल: टोमैटो सूप',
      icon: '🍅',
      sequence: [
        { id: 'water', nameEn: 'Water', nameHi: 'पानी', icon: '💧' },
        { id: 'tomato', nameEn: 'Red Tomatoes', nameHi: 'टमाटर', icon: '🍅' },
        { id: 'butter', nameEn: 'Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'salt', nameEn: 'Black Salt', nameHi: 'काला नमक', icon: '🧂' }
      ],
      distractors: [
        { id: 'banana', nameEn: 'Banana', nameHi: 'केला', icon: '🍌' },
        { id: 'chocolate', nameEn: 'Chocolate', nameHi: 'चॉकलेट', icon: '🍫' }
      ]
    },
    {
      id: 'khichdi',
      day: 2,
      level: 3,
      nameEn: 'Tuesday Feast: Moong Dal Khichdi',
      nameHi: 'मंगलवार स्पेशल: मूंग दाल खिचड़ी',
      icon: '🍲',
      sequence: [
        { id: 'rice', nameEn: 'Rice', nameHi: 'चावल', icon: '🍚' },
        { id: 'moong_dal', nameEn: 'Moong Dal', nameHi: 'मूंग दाल', icon: '🥣' },
        { id: 'ghee', nameEn: 'Desi Ghee', nameHi: 'देसी घी', icon: '🧈' },
        { id: 'turmeric', nameEn: 'Turmeric Powder', nameHi: 'हल्दी', icon: '🫚' },
        { id: 'cumin', nameEn: 'Jeera (Cumin)', nameHi: 'जीरा', icon: '🧂' }
      ],
      distractors: [
        { id: 'chocolate', nameEn: 'Chocolate', nameHi: 'चॉकलेट', icon: '🍫' },
        { id: 'banana', nameEn: 'Banana', nameHi: 'केला', icon: '🍌' }
      ]
    },

    // --- WEDNESDAY RECIPES (day 3) ---
    {
      id: 'idli_sambar',
      day: 3,
      level: 1,
      nameEn: 'Wednesday Special: Steamed Idli',
      nameHi: 'बुधवार स्पेशल: स्टीम्ड इडली',
      icon: '🍛',
      sequence: [
        { id: 'rice_batter', nameEn: 'Rice Batter', nameHi: 'चावल बैटर', icon: '🥣' },
        { id: 'steam', nameEn: 'Water Steam', nameHi: 'भाप', icon: '♨️' },
        { id: 'chutney', nameEn: 'Coconut Chutney', nameHi: 'नारियल चटनी', icon: '🥥' }
      ],
      distractors: [
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'bread', nameEn: 'Bread', nameHi: 'ब्रेड', icon: '🍞' }
      ]
    },
    {
      id: 'aloo_paratha',
      day: 3,
      level: 2,
      nameEn: 'Wednesday Special: Aloo Paratha',
      nameHi: 'बुधवार स्पेशल: आलू पराठा',
      icon: '🫓',
      sequence: [
        { id: 'flour', nameEn: 'Wheat Dough', nameHi: 'आटा', icon: '🌾' },
        { id: 'spiced_potato', nameEn: 'Mashed Potato', nameHi: 'आलू मसाला', icon: '🥔' },
        { id: 'ghee', nameEn: 'Pure Ghee', nameHi: 'घी', icon: '🧈' },
        { id: 'curd', nameEn: 'Fresh Curd', nameHi: 'दही', icon: '🥛' }
      ],
      distractors: [
        { id: 'icecream', nameEn: 'Ice Cream', nameHi: 'आइसक्रीम', icon: '🍦' },
        { id: 'apple', nameEn: 'Apple', nameHi: 'सेब', icon: '🍎' }
      ]
    },
    {
      id: 'veg_pulao',
      day: 3,
      level: 3,
      nameEn: 'Wednesday Feast: Vegetable Pulao',
      nameHi: 'बुधवार स्पेशल: खुशबूदार वेज पुलाव',
      icon: '🍛',
      sequence: [
        { id: 'basmati', nameEn: 'Basmati Rice', nameHi: 'बासमती चावल', icon: '🍚' },
        { id: 'peas', nameEn: 'Green Peas', nameHi: 'मटर', icon: '🫛' },
        { id: 'carrot', nameEn: 'Diced Carrots', nameHi: 'गाजर', icon: '🥕' },
        { id: 'spices', nameEn: 'Whole Spices', nameHi: 'खड़े मसाले', icon: '🫚' },
        { id: 'ghee', nameEn: 'Pure Ghee', nameHi: 'शुद्ध घी', icon: '🧈' }
      ],
      distractors: [
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'apple', nameEn: 'Apple', nameHi: 'सेब', icon: '🍎' }
      ]
    },

    // --- THURSDAY RECIPES (day 4) ---
    {
      id: 'upma',
      day: 4,
      level: 1,
      nameEn: 'Thursday Special: Veggie Upma',
      nameHi: 'गुरुवार स्पेशल: वेजिटेबल उपमा',
      icon: '🍲',
      sequence: [
        { id: 'suji', nameEn: 'Semolina (Suji)', nameHi: 'सूजी', icon: '🌾' },
        { id: 'water', nameEn: 'Warm Water', nameHi: 'पानी', icon: '💧' },
        { id: 'peas', nameEn: 'Green Peas', nameHi: 'मटर', icon: '🫛' }
      ],
      distractors: [
        { id: 'mango', nameEn: 'Mango', nameHi: 'आम', icon: '🥭' },
        { id: 'tea', nameEn: 'Tea Leaves', nameHi: 'चाय पत्ती', icon: '🍃' }
      ]
    },
    {
      id: 'suji_halwa',
      day: 4,
      level: 2,
      nameEn: 'Thursday Special: Suji Halwa',
      nameHi: 'गुरुवार स्पेशल: सूजी का हलवा',
      icon: '🍮',
      sequence: [
        { id: 'suji', nameEn: 'Roasted Suji', nameHi: 'सूजी', icon: '🌾' },
        { id: 'ghee', nameEn: 'Pure Ghee', nameHi: 'घी', icon: '🧈' },
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' },
        { id: 'cashew', nameEn: 'Dry Cashews', nameHi: 'काजू', icon: '🥜' }
      ],
      distractors: [
        { id: 'chili', nameEn: 'Green Chili', nameHi: 'मिर्च', icon: '🌶️' },
        { id: 'onion', nameEn: 'Onion', nameHi: 'प्याज', icon: '🧅' }
      ]
    },
    {
      id: 'rajma_chawal',
      day: 4,
      level: 3,
      nameEn: 'Thursday Feast: Punjabi Rajma Chawal',
      nameHi: 'गुरुवार स्पेशल: पंजाबी राजमा चावल',
      icon: '🍲',
      sequence: [
        { id: 'rajma', nameEn: 'Red Kidney Beans', nameHi: 'राजमा', icon: '🫘' },
        { id: 'tomato_onion', nameEn: 'Spiced Gravy', nameHi: 'टमाटर प्याज ग्रेवी', icon: '🍅' },
        { id: 'steamed_rice', nameEn: 'Steamed Rice', nameHi: 'चावल', icon: '🍚' },
        { id: 'coriander', nameEn: 'Fresh Coriander', nameHi: 'धनिया पत्ती', icon: '🌿' },
        { id: 'butter', nameEn: 'Desi Butter', nameHi: 'मक्खन', icon: '🧈' }
      ],
      distractors: [
        { id: 'mango', nameEn: 'Mango', nameHi: 'आम', icon: '🥭' },
        { id: 'milk', nameEn: 'Milk', nameHi: 'दूध', icon: '🥛' }
      ]
    },

    // --- FRIDAY RECIPES (day 5) ---
    {
      id: 'lemon_tea',
      day: 5,
      level: 1,
      nameEn: 'Friday Special: Lemon Honey Tea',
      nameHi: 'शुक्रवार स्पेशल: लेमन हनी टी',
      icon: '🍋',
      sequence: [
        { id: 'water', nameEn: 'Hot Water', nameHi: 'पानी', icon: '💧' },
        { id: 'lemon', nameEn: 'Lemon Juice', nameHi: 'नींबू', icon: '🍋' },
        { id: 'honey', nameEn: 'Pure Honey', nameHi: 'शहद', icon: '🍯' }
      ],
      distractors: [
        { id: 'butter', nameEn: 'Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'egg', nameEn: 'Egg', nameHi: 'अंडा', icon: '🥚' }
      ]
    },
    {
      id: 'pancakes',
      day: 5,
      level: 2,
      nameEn: 'Friday Special: Fluffy Pancakes',
      nameHi: 'शुक्रवार स्पेशल: पैनकेक',
      icon: '🥞',
      sequence: [
        { id: 'flour', nameEn: 'Flour', nameHi: 'मैदा', icon: '🌾' },
        { id: 'milk', nameEn: 'Milk', nameHi: 'दूध', icon: '🥛' },
        { id: 'butter', nameEn: 'Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'syrup', nameEn: 'Maple Syrup', nameHi: 'सिरप', icon: '🍯' }
      ],
      distractors: [
        { id: 'salt', nameEn: 'Salt', nameHi: 'नमक', icon: '🧂' },
        { id: 'chili', nameEn: 'Chili', nameHi: 'मिर्च', icon: '🌶️' }
      ]
    },
    {
      id: 'paneer_bhurji',
      day: 5,
      level: 3,
      nameEn: 'Friday Feast: Paneer Bhurji & Roti',
      nameHi: 'शुक्रवार स्पेशल: पनीर भुर्जी और रोटी',
      icon: '🫓',
      sequence: [
        { id: 'crumbled_paneer', nameEn: 'Crumbled Paneer', nameHi: 'पनीर', icon: '🧀' },
        { id: 'onion_tomato', nameEn: 'Finely Chopped Veggies', nameHi: 'प्याज टमाटर', icon: '🧅' },
        { id: 'green_peas', nameEn: 'Green Peas', nameHi: 'मटर', icon: '🫛' },
        { id: 'butter', nameEn: 'Golden Butter', nameHi: 'मक्खन', icon: '🧈' },
        { id: 'hot_roti', nameEn: 'Fresh Roti', nameHi: 'गरम रोटी', icon: '🫓' }
      ],
      distractors: [
        { id: 'syrup', nameEn: 'Sweet Syrup', nameHi: 'सिरप', icon: '🍯' },
        { id: 'icecream', nameEn: 'Ice Cream', nameHi: 'आइसक्रीम', icon: '🍦' }
      ]
    },

    // --- SATURDAY RECIPES (day 6) ---
    {
      id: 'cold_coffee',
      day: 6,
      level: 1,
      nameEn: 'Saturday Special: Chilled Cold Coffee',
      nameHi: 'शनिवार स्पेशल: कोल्ड कॉफी',
      icon: '🧋',
      sequence: [
        { id: 'milk', nameEn: 'Chilled Milk', nameHi: 'दूध', icon: '🥛' },
        { id: 'coffee', nameEn: 'Coffee Powder', nameHi: 'कॉफी', icon: '☕' },
        { id: 'sugar', nameEn: 'Sugar', nameHi: 'चीनी', icon: '🍬' }
      ],
      distractors: [
        { id: 'onion', nameEn: 'Onion', nameHi: 'प्याज', icon: '🧅' },
        { id: 'salt', nameEn: 'Salt', nameHi: 'नमक', icon: '🧂' }
      ]
    },
    {
      id: 'veg_biryani',
      day: 6,
      level: 2,
      nameEn: 'Saturday Special: Veggie Biryani',
      nameHi: 'शनिवार स्पेशल: वेज बिरयानी',
      icon: '🍚',
      sequence: [
        { id: 'rice', nameEn: 'Basmati Rice', nameHi: 'चावल', icon: '🍚' },
        { id: 'veggies', nameEn: 'Mixed Veggies', nameHi: 'सब्जियां', icon: '🥕' },
        { id: 'spices', nameEn: 'Aromatic Spices', nameHi: 'मसाले', icon: '🫚' },
        { id: 'ghee', nameEn: 'Pure Ghee', nameHi: 'घी', icon: '🧈' }
      ],
      distractors: [
        { id: 'icecream', nameEn: 'Ice Cream', nameHi: 'आइसक्रीम', icon: '🍦' },
        { id: 'chocolate', nameEn: 'Chocolate', nameHi: 'चॉकलेट', icon: '🍫' }
      ]
    },
    {
      id: 'dum_biryani',
      day: 6,
      level: 3,
      nameEn: 'Saturday Feast: Royal Dum Biryani',
      nameHi: 'शनिवार स्पेशल: शाही दम बिरयानी',
      icon: '🍲',
      sequence: [
        { id: 'rice', nameEn: 'Basmati Rice', nameHi: 'चावल', icon: '🍚' },
        { id: 'saffron', nameEn: 'Saffron Milk', nameHi: 'केसर दूध', icon: '🥛' },
        { id: 'fried_onions', nameEn: 'Crispy Onions', nameHi: 'तले प्याज', icon: '🧅' },
        { id: 'mint', nameEn: 'Mint Leaves', nameHi: 'पुदीना', icon: '🌿' },
        { id: 'biryani_masala', nameEn: 'Royal Spices', nameHi: 'शाही मसाले', icon: '🫚' }
      ],
      distractors: [
        { id: 'chocolate', nameEn: 'Chocolate', nameHi: 'चॉकलेट', icon: '🍫' },
        { id: 'banana', nameEn: 'Banana', nameHi: 'केला', icon: '🍌' }
      ]
    },
  ];

  let gameState = {
    level: 1,
    currentRecipe: null,
    stepIndex: 0,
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

  const CookingGame = {
    /**
     * Initialize engine
     */
    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      isSessionActive = true;
      sessionToken++;

      onSessionCompleteCallback = onComplete;

      gameState.level = 1;
      gameState.stepIndex = 0;
      gameState.errorsInRound = 0;
      gameState.skippedCount = 0;
      gameState.trials = [];
      gameState.maxLevel = 1;
      gameState.isProcessing = false;
      gameState.recognitionActive = false;
      gameState.tutorialPlaying = false;

      // Render Instructions
      const instrTitle = document.getElementById('instr-title');
      const instrIcon = document.getElementById('instr-icon');
      const instrDesc = document.getElementById('instr-description');

      instrTitle.textContent = "Cooking Recipe Master (रसोई घर - रेसिपी मास्टर)";
      instrIcon.textContent = "🍳";
      instrDesc.innerHTML = `
        <div class="instr-lang-section">
          <strong>🇬🇧 English Instructions:</strong>
          <p><strong>Goal:</strong> Remember the recipe and cook the dish step by step!</p>
          <ul>
            <li>First, study the recipe ingredients shown on screen carefully.</li>
            <li>When cooking starts, select the ingredients in the exact step-by-step order.</li>
            <li>Get immediate feedback: <strong>"Sahi Jawab" (Correct)</strong> or <strong>"Galat Jawab" (Wrong)</strong>!</li>
            <li>Master all 4 cooking difficulty levels!</li>
          </ul>
        </div>
        <hr class="instr-divider" style="margin: 1.2rem 0; border: 0; border-top: 1px dashed var(--border-color);">
        <div class="instr-lang-section">
          <strong>🇮🇳 हिंदी निर्देश (Hindi):</strong>
          <p><strong>लक्ष्य:</strong> रेसिपी याद रखें और कदम-दर-कदम पकवान बनाएं!</p>
          <ul>
            <li>सबसे पहले, स्क्रीन पर दिखाए गए रेसिपी की सामग्री को ध्यान से देखें।</li>
            <li>जब खाना बनाना शुरू हो, तो सही क्रम में सामग्री चुनें।</li>
            <li>तुरंत प्रतिक्रिया पाएं: <strong>"सही जवाब" (Sahi Jawab)</strong> या <strong>"गलत जवाब" (Galat Jawab)</strong>!</li>
            <li>खाना पकाने के सभी 4 स्तरों में महारत हासिल करें!</li>
          </ul>
        </div>

        <div class="tutorial-player-container" style="margin-top: 1.5rem;">
          <div style="text-align: center; padding: 1.25rem; border: 2px dashed var(--primary); border-radius: 12px; background: rgba(14,165,233,0.04);">
            <h4 style="margin-bottom: 0.5rem; color: var(--primary);">🎥 Video Tutorial &amp; Interactive Demonstration (वीडियो गाइड)</h4>
            <div style="display: flex; justify-content: center; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
              <button id="btn-cg-play-tutorial-hi" class="btn btn-primary" type="button">▶️ Play Video Tutorial (हिंदी)</button>
              <button id="btn-cg-play-tutorial-en" class="btn btn-outline" type="button">▶️ Play Video Tutorial (English)</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-cg-play-tutorial-hi').onclick = (e) => { e.stopPropagation(); this.playTutorial('hi-IN'); };
      document.getElementById('btn-cg-play-tutorial-en').onclick = (e) => { e.stopPropagation(); this.playTutorial('en-US'); };

      const startBtn = document.getElementById('btn-start-playing');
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
     * Interactive guide video
     */
    playTutorial(lang) {
      clearTrackedTimers();
      Voice.cancel();

      let tState = {
        lang: lang,
        isPlaying: true,
        currentStep: 0,
        speed: 0.9
      };
      const stepRunToken = sessionToken;

      const startBtn = document.getElementById('btn-start-playing');
      startBtn.disabled = false; // Always enabled to allow starting activity anytime

      const container = document.querySelector('.tutorial-player-container');
      if (!container) return;

      container.innerHTML = `
        <div class="tutorial-video-player">
          <div class="tutorial-player-header">
            <h4>🍳 Cooking Memory Explainer Guide (रेसिपी गाइड)</h4>
            <span class="tutorial-badge" id="cg-tut-badge">Step 1/4</span>
          </div>
          <div class="tutorial-main-area">
            <div class="assistant-column">
              <div class="assistant-avatar-wrapper" id="cg-avatar-wrapper">
                <div class="speaking-pulse-ring"></div>
                <div class="assistant-avatar-circle">👩‍🍳</div>
              </div>
              <div class="assistant-speech-bubble">
                <div class="assistant-speech-text" id="cg-tut-status">Loading guide...</div>
              </div>
            </div>
            <div class="demo-screen-column">
              <div id="cg-tutorial-screen-area" style="height: 150px; background: white; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; width: 100%; max-width: 280px; border: 2px solid var(--border-color); box-shadow: var(--shadow-sm);">
                <div style="font-size: 2rem;" id="cg-tut-dish">☕</div>
                <div style="font-weight: bold; margin-top: 5px; color: var(--primary);" id="cg-tut-dish-name">Masala Chai</div>
                <div style="display: flex; gap: 5px; margin-top: 10px;" id="cg-tut-ingredients">
                  <span style="background: var(--primary-light); padding: 4px 8px; border-radius: 4px; font-size: 0.9rem;">💧 Water</span>
                  <span style="background: var(--primary-light); padding: 4px 8px; border-radius: 4px; font-size: 0.9rem;">🍃 Tea</span>
                  <span style="background: var(--primary-light); padding: 4px 8px; border-radius: 4px; font-size: 0.9rem;">🥛 Milk</span>
                </div>
              </div>
            </div>
          </div>
          <div class="tutorial-player-controls">
            <div class="player-progress-bar" id="cg-tut-progress-bar">
              <div class="player-progress-fill" id="cg-tut-progress-fill"></div>
            </div>
            <div class="player-controls-row">
              <div class="player-action-buttons">
                <button id="btn-cg-tut-play" class="btn btn-primary btn-sm btn-player-control">⏸️ Pause</button>
                <button id="btn-cg-tut-restart" class="btn btn-outline btn-sm btn-player-control">🔄 Restart</button>
              </div>
              <button id="btn-cg-tut-lang" class="btn btn-outline btn-sm">🌐 Switch</button>
            </div>
          </div>
        </div>
      `;

      const steps = {
        'hi-IN': [
          { text: "नमस्ते! आज हम रसोई घर में चाय और स्वादिष्ट व्यंजन बनाना सीखेंगे। सबसे पहले हम रेसिपी देखेंगे।", speak: "नमस्ते! आज हम रसोई घर में चाय और स्वादिष्ट व्यंजन बनाना सीखेंगे। सबसे पहले हम रेसिपी देखेंगे।" },
          { text: "जैसे चाय बनाने के लिए: पहले पानी, फिर चाय पत्ती, और फिर दूध डालेंगे। सामग्री का क्रम याद रखें!", speak: "जैसे चाय बनाने के लिए: पहले पानी, फिर चाय पत्ती, और फिर दूध डालेंगे। सामग्री का क्रम याद रखें!" },
          { text: "जब खाना बनाना शुरू हो, तो नीचे से पहले 'पानी' पर क्लिक करें। सही चुने जाने पर आपको 'सही जवाब' का संदेश मिलेगा!", speak: "जब खाना बनाना शुरू हो, तो नीचे से पहले पानी पर क्लिक करें। सही चुने जाने पर आपको सही जवाब का संदेश मिलेगा!" },
          { text: "बहुत बढ़िया! अब खेल शुरू करने के लिए नीचे 'Start Activity' बटन दबाएं।", speak: "बहुत बढ़िया! अब खेल शुरू करने के लिए नीचे स्टार्ट बटन दबाएं।" }
        ],
        'en-US': [
          { text: "Hello! Let's practice cooking recipes. First, study the recipe steps shown on screen.", speak: "Hello! Let's practice cooking recipes. First, study the recipe steps shown on screen." },
          { text: "For Tea: 1st Water, 2nd Tea leaves, 3rd Milk. Memorize this sequence!", speak: "For Tea: 1st Water, 2nd Tea leaves, 3rd Milk. Memorize this sequence!" },
          { text: "When cooking, select Water first. Correct selections give instant 'Sahi Jawab' feedback!", speak: "When cooking, select Water first. Correct selections give instant Sahi Jawab feedback!" },
          { text: "Great! Now tap 'Start Activity' below to begin cooking.", speak: "Great! Now tap Start Activity below to begin cooking." }
        ]
      };

      const runStep = () => {
        if (!isSessionActive || stepRunToken !== sessionToken) return;
        const activeSteps = steps[tState.lang];
        if (tState.currentStep >= activeSteps.length) {
          tState.isPlaying = false;
          const playBtnEl = document.getElementById('btn-cg-tut-play');
          const avatarEl = document.getElementById('cg-avatar-wrapper');
          const statusEl = document.getElementById('cg-tut-status');
          if (playBtnEl) playBtnEl.textContent = "▶️ Play";
          if (avatarEl) avatarEl.classList.remove('speaking');
          if (statusEl) statusEl.textContent = tState.lang === 'hi-IN' 
            ? "गाइड समाप्त! ऊपर दिए बटन से खेल शुरू करें।" 
            : "Guide finished! Tap Start Activity above to begin.";
          if (startBtn) startBtn.disabled = false;
          return;
        }

        const step = activeSteps[tState.currentStep];
        const badgeEl = document.getElementById('cg-tut-badge');
        const fillEl = document.getElementById('cg-tut-progress-fill');
        const statusEl = document.getElementById('cg-tut-status');
        if (!badgeEl || !fillEl || !statusEl) return;
        badgeEl.textContent = `Step ${tState.currentStep + 1} / ${activeSteps.length}`;
        fillEl.style.width = (tState.currentStep / activeSteps.length) * 100 + '%';
        statusEl.textContent = step.text;

        const avatar = document.getElementById('cg-avatar-wrapper');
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

      document.getElementById('btn-cg-tut-play').onclick = (e) => {
        e.stopPropagation();
        if (tState.isPlaying) {
          tState.isPlaying = false;
          document.getElementById('btn-cg-tut-play').textContent = "▶️ Play";
          clearTrackedTimers();
          Voice.cancel();
          startBtn.disabled = false; // Enable Start Activity when paused
        } else {
          tState.isPlaying = true;
          document.getElementById('btn-cg-tut-play').textContent = "⏸️ Pause";
          runStep();
        }
      };

      document.getElementById('btn-cg-tut-restart').onclick = (e) => {
        e.stopPropagation();
        clearTrackedTimers();
        Voice.cancel();
        tState.currentStep = 0;
        tState.isPlaying = true;
        document.getElementById('btn-cg-tut-play').textContent = "⏸️ Pause";
        runStep();
      };

      const langBtn = document.getElementById('btn-cg-tut-lang');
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
     * Start active game level with Day-of-Week Dynamic Recipe Rotation
     */
    startLevel() {
      if (!isSessionActive) return;
      clearTrackedTimers();

      gameState.levelStartTime = new Date();
      gameState.stepIndex = 0;
      gameState.errorsInRound = 0;
      gameState.skippedCount = 0;
      gameState.isProcessing = false;

      const levelRecipes = RECIPES.filter(r => r.level === gameState.level);
      const todayRecipe = levelRecipes[window.MindSpring.Daily.index(levelRecipes.length, 'cook-' + gameState.level)] || RECIPES[0];
      gameState.currentRecipe = { ...todayRecipe, nameEn: window.MindSpring.Daily.noDay(todayRecipe.nameEn), nameHi: window.MindSpring.Daily.noDay(todayRecipe.nameHi) };

      // Phase 1: Recipe Study Screen
      this.renderStudyScreen();
    },

    /**
     * Phase 1: Recipe Study Phase
     */
    renderStudyScreen() {
      const activeScreen = document.getElementById('game-active-screen');
      const recipe = gameState.currentRecipe;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      activeScreen.innerHTML = `
        <div class="cooking-arena-3d" style="max-width: 680px; margin: 0 auto; text-align: center;">
          <div class="hanoi-stats-bar" style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <button id="btn-cg-leave-study" class="btn-game-exit-top">
              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>
            </button>
            <div style="display: flex; gap: 12px; font-weight: bold;">
              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>
              <span>${isHindi ? 'पकवान' : 'Recipe'}: ${isHindi ? recipe.nameHi : recipe.nameEn}</span>
            </div>
          </div>

          <div class="cooking-pot-3d">
            <div class="cooking-stove-flame">🔥 🍳 🔥</div>
            <h2 style="color: var(--primary); margin-bottom: 0.5rem; font-size: 2rem;">${recipe.icon} ${isHindi ? recipe.nameHi : recipe.nameEn}</h2>
            <p style="font-weight: 600; color: var(--text-secondary); margin-bottom: 1.2rem;">
              📖 ${isHindi ? 'रेसिपी की सामग्री और क्रम याद रखें:' : 'Remember the ingredients in exact order:'}
            </p>

            <!-- Sequence Display -->
            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-bottom: 1.5rem;">
              ${recipe.sequence.map((item, idx) => `
                <div style="background: var(--bg-card); border: 2px solid var(--primary); border-radius: 12px; padding: 10px 16px; display: flex; align-items: center; gap: 8px; box-shadow: var(--shadow-sm); transform: perspective(400px) rotateX(4deg);">
                  <span style="background: var(--primary); color: white; border-radius: 50%; width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; font-size: 0.9rem; font-weight: bold;">${idx + 1}</span>
                  <span style="font-size: 1.8rem;">${item.icon}</span>
                  <span style="font-weight: 700; color: var(--text-primary); font-size: 1.05rem;">${isHindi ? item.nameHi : item.nameEn}</span>
                </div>
              `).join('')}
            </div>

            <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
              <button id="btn-cg-start-cooking" class="btn btn-primary btn-lg" style="font-size: 1.2rem; padding: 0.8rem 2rem;">
                👨‍🍳 ${isHindi ? 'याद रख लिया! खाना बनाना शुरू करें' : 'I Memorized It! Start Cooking'} ➔
              </button>
            </div>
          </div>
        </div>
      `;

      const spokenPrompt = isHindi 
        ? `${recipe.nameHi} बनाने की सामग्री देखें। याद होने पर नीले बटन को दबाएं।` 
        : `Memorize the ingredients for ${recipe.nameEn}. Tap the button to start cooking.`;
      Voice.speak(spokenPrompt, isHindi ? 'hi-IN' : 'en-US');

      document.getElementById('btn-cg-leave-study').onclick = () => {
        if (window.MindSpring && window.MindSpring.navigateToView) {
          window.MindSpring.navigateToView('view-home');
        } else {
          this.exitAndSave();
        }
      };

      document.getElementById('btn-cg-start-cooking').onclick = () => {
        Voice.cancel();
        this.renderCookingScreen();
      };
    },

    /**
     * Phase 2: Active Cooking Interaction Screen
     */
    renderCookingScreen() {
      const activeScreen = document.getElementById('game-active-screen');
      const recipe = gameState.currentRecipe;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      // Create pantry items pool (sequence items + distractors shuffled)
      const allPantryItems = [...recipe.sequence, ...recipe.distractors]
        .sort(() => 0.5 - Math.random());

      activeScreen.innerHTML = `
        <div class="cooking-arena-3d" style="max-width: 720px; margin: 0 auto;">
          <div class="hanoi-stats-bar" style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
            <button id="btn-cg-leave-active" class="btn-game-exit-top">
              <span>👈</span> <span>${isHindi ? 'खेल छोड़ें (Exit)' : 'Exit Game'}</span>
            </button>
            <div style="display: flex; gap: 14px; font-weight: bold; font-size: 0.95rem;">
              <span>${isHindi ? 'स्तर' : 'Level'}: ${gameState.level}</span>
              <span>${isHindi ? 'पकवान' : 'Dish'}: ${recipe.icon} ${isHindi ? recipe.nameHi : recipe.nameEn}</span>
              <span>${isHindi ? 'कदम' : 'Step'}: <strong id="cg-step-lbl">${gameState.stepIndex + 1} / ${recipe.sequence.length}</strong></span>
            </div>
          </div>

          <!-- Sahi / Galat Banner Alert -->
          <div id="cg-siren-banner" class="sart-siren-banner hidden"></div>

          <!-- Voice Assistant Mode Box -->
          <div class="card" style="margin-bottom: 1.2rem; padding: 0.85rem 1.2rem; text-align: center; border: 2px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--bg-card);">
            <div style="text-align: left;">
              <h4 style="margin: 0; color: var(--primary); display: flex; align-items: center; gap: 6px; font-size: 1.05rem;">
                <span>🎙️</span> <span>${isHindi ? 'आवाज़ सहायक (Speak Ingredients):' : 'Voice Input (Speak Ingredients):'}</span>
              </h4>
              <div id="cg-mic-status" style="font-weight: 600; font-size: 0.85rem; margin-top: 3px; color: var(--text-secondary);">
                ${isHindi ? 'माइक दबाकर सामग्री का नाम बोलें' : 'Tap mic and speak ingredient name'}
              </div>
            </div>

            <button id="btn-cg-mic" class="mic-pulse-btn" style="width: 54px; height: 54px; border-radius: 50%; border: none; background: var(--secondary); color: white; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); flex-shrink: 0;">
              🎙️
            </button>
          </div>

          <!-- Cooking Pot 3D Arena / Dish Target Slot -->
          <div class="cooking-pot-3d">
            <div class="cooking-stove-flame">🔥 🍳 🔥</div>
            <h4 style="margin: 0 0 1rem 0; color: var(--primary); font-size: 1.2rem;">
              ${isHindi ? 'कढ़ाई / बर्तन (सामग्री जोड़ें):' : 'Cooking Pot (Add ingredients in order):'}
            </h4>

            <!-- Dish Target Slots -->
            <div id="cg-target-slots" style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
              ${recipe.sequence.map((_, idx) => `
                <div id="cg-slot-${idx}" style="border: 2.5px dashed var(--border-color); background: var(--bg-card); border-radius: 10px; width: 80px; height: 80px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: bold; color: var(--text-muted); transition: all 0.3s ease; box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);">
                  <span>Step ${idx + 1}</span>
                  <span class="slot-icon" style="font-size: 1.6rem;">${idx < gameState.stepIndex ? recipe.sequence[idx].icon : '❓'}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Pantry Ingredient Choices (3D Shelves) -->
          <div style="text-align: center;">
            <h4 style="margin-bottom: 0.8rem; color: var(--text-secondary);">
              🛒 ${isHindi ? 'रसोई की अलमारी (सही सामग्री चुनें या बोलें):' : 'Pantry Shelves (Select or speak next ingredient):'}
            </h4>

            <div id="cg-pantry-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(115px, 1fr)); gap: 14px; justify-items: center;">
              ${allPantryItems.map((item) => `
                <button class="cg-pantry-btn-3d" data-id="${item.id}">
                  <span style="font-size: 2.4rem;">${item.icon}</span>
                  <span style="font-size: 0.9rem; font-weight: 700; color: var(--text-primary);">${isHindi ? item.nameHi : item.nameEn}</span>
                </button>
              `).join('')}
            </div>

            <!-- In-Game Assistance Controls -->
            <div style="display: flex; gap: 12px; justify-content: center; margin-top: 1.5rem; flex-wrap: wrap;">
              <button id="btn-cg-peek" class="btn btn-outline" style="font-size: 0.95rem; padding: 6px 14px;">
                💡 <span>${isHindi ? 'रेसिपी देखें (Peek Recipe)' : 'Peek Recipe'}</span>
              </button>
              <button id="btn-cg-skip-step" class="btn btn-outline" style="font-size: 0.95rem; padding: 6px 14px;">
                ⏭️ <span>${isHindi ? 'कदम छोड़ें (Skip Step)' : 'Skip Step'}</span>
              </button>
            </div>
          </div>
        </div>
      `;

      // Bind Exit Game Button
      document.getElementById('btn-cg-leave-active').onclick = () => {
        if (window.MindSpring && window.MindSpring.navigateToView) {
          window.MindSpring.navigateToView('view-home');
        } else {
          this.exitAndSave();
        }
      };

      // Bind Peek Recipe Button
      document.getElementById('btn-cg-peek').onclick = () => {
        this.renderStudyScreen();
      };

      // Bind Skip Step Button
      document.getElementById('btn-cg-skip-step').onclick = () => {
        this.handleSkipStep();
      };

      // Bind ingredient clicks
      document.querySelectorAll('.cg-pantry-btn-3d').forEach(btn => {
        btn.onclick = () => {
          const id = btn.getAttribute('data-id');
          this.handleIngredientClick(id, btn);
        };
      });

      // Bind Mic Button
      const micBtn = document.getElementById('btn-cg-mic');
      const micStatus = document.getElementById('cg-mic-status');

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
                this.parseSpeechIngredient(result);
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

      const promptMsg = isHindi ? `पहले क्या डालेंगे? आप बोल भी सकते हैं।` : `What ingredient goes in first? You can also speak it.`;
      Voice.speak(promptMsg, isHindi ? 'hi-IN' : 'en-US');
    },

    /**
     * Parse vocalized speech to match ingredient ID
     */
    parseSpeechIngredient(transcript) {
      const phrase = transcript.toLowerCase();
      const recipe = gameState.currentRecipe;
      const allPantryItems = [...recipe.sequence, ...recipe.distractors];

      const SYNONYMS = {
        water: ['water', 'pani', 'paani', 'पानी', 'जल'],
        tealeaves: ['tea', 'tea leaves', 'chai', 'patti', 'चाय', 'पत्ती'],
        milk: ['milk', 'doodh', 'dudh', 'दूध'],
        bread: ['bread', 'breads', 'slice', 'ब्रेड', 'रोटी'],
        butter: ['butter', 'makhan', 'makkhan', 'मक्खन'],
        cucumber: ['cucumber', 'kheera', 'khira', 'खीरा'],
        banana: ['banana', 'bananas', 'kela', 'केला'],
        apple: ['apple', 'apples', 'seb', 'seeb', 'सेब'],
        grapes: ['grapes', 'grape', 'angoor', 'अंगूर'],
        honey: ['honey', 'shahad', 'शहद'],
        carrot: ['carrot', 'carrots', 'gajar', 'गाजर'],
        corn: ['corn', 'makka', 'कॉर्न', 'मक्का'],
        salt: ['salt', 'namak', 'नमक'],
        rice: ['rice', 'chawal', 'चावल'],
        sugar: ['sugar', 'chini', 'चीनी', 'शक्कर'],
        cardamom: ['cardamom', 'elaichi', 'इलायची'],
        cashew: ['cashew', 'cashews', 'kaju', 'काजू'],
        flour: ['flour', 'aata', 'atta', 'आटा'],
        egg: ['egg', 'eggs', 'anda', 'ande', 'अंडा', 'अंडे'],
        strawberry: ['strawberry', 'strawberries', 'स्ट्रॉबेरी'],
        watermelon: ['watermelon', 'tarbooj', 'तरबूज'],
        onion: ['onion', 'pyaj', 'pyaaj', 'प्याज'],
        chili: ['chili', 'chilli', 'mirch', 'मिर्च'],
        chocolate: ['chocolate', 'चॉकलेट'],
        icecream: ['ice cream', 'icecream', 'आइसक्रीम'],
        garlic: ['garlic', 'lahsun', 'लहसुन'],
        lemon: ['lemon', 'nimbu', 'नींबू']
      };

      let matchedId = null;
      allPantryItems.forEach(item => {
        const syns = SYNONYMS[item.id] || [item.nameEn.toLowerCase(), item.nameHi.toLowerCase(), item.id];
        if (syns.some(word => phrase.includes(word.toLowerCase()))) {
          matchedId = item.id;
        }
      });

      if (matchedId) {
        const btn = document.querySelector(`.cg-pantry-btn-3d[data-id="${matchedId}"], .cg-pantry-btn[data-id="${matchedId}"]`);
        if (btn && !btn.disabled) {
          this.handleIngredientClick(matchedId, btn);
        } else {
          // Fallback if button is detached
          const dummyBtn = document.createElement('button');
          this.handleIngredientClick(matchedId, dummyBtn);
        }
      }
    },

    /**
     * Handle ingredient selection
     */
    handleIngredientClick(selectedId, btnElement) {
      if (!isSessionActive || gameState.isProcessing) return;

      const recipe = gameState.currentRecipe;
      const expectedItem = recipe.sequence[gameState.stepIndex];
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const sirenBanner = document.getElementById('cg-siren-banner');

      if (selectedId === expectedItem.id) {
        // SAHI JAWAB (CORRECT)
        gameState.isProcessing = true;
        playSynthAudio('sahi');

        btnElement.style.borderColor = 'var(--accent-green)';
        btnElement.style.background = '#e8f5e9';
        btnElement.disabled = true;

        // Update Slot
        const slot = document.getElementById(`cg-slot-${gameState.stepIndex}`);
        if (slot) {
          slot.style.border = '2px solid var(--accent-green)';
          slot.style.background = '#e8f5e9';
          slot.innerHTML = `
            <span style="font-size: 1.8rem; animation: animate-pop-in 0.3s ease;">${expectedItem.icon}</span>
            <span style="font-size: 0.75rem; font-weight: bold; color: var(--accent-green);">${isHindi ? expectedItem.nameHi : expectedItem.nameEn}</span>
          `;
        }

        // Display Sahi Jawab Banner
        sirenBanner.className = 'sart-siren-banner sahi-jawabs-banner';
        sirenBanner.innerHTML = `
          <span style="font-size: 1.5rem;">✅</span>
          <span>${isHindi ? 'सही जवाब! (Sahi Jawab!)' : 'CORRECT ANSWER!'} - ${isHindi ? expectedItem.nameHi : expectedItem.nameEn} ${isHindi ? 'जोड़ा गया' : 'added!'}</span>
        `;
        sirenBanner.classList.remove('hidden');

        gameState.stepIndex++;
        const stepLbl = document.getElementById('cg-step-lbl');
        if (stepLbl) stepLbl.textContent = `${gameState.stepIndex} / ${recipe.sequence.length}`;

        Voice.speak(isHindi ? `सही जवाब! ${expectedItem.nameHi} मिलाया।` : `Correct! Added ${expectedItem.nameEn}.`, isHindi ? 'hi-IN' : 'en-US');

        if (gameState.stepIndex === recipe.sequence.length) {
          // Recipe Completed!
          gameState.maxLevel = Math.max(gameState.maxLevel, gameState.level);
          const duration = new Date() - gameState.levelStartTime;
          const totalSteps = recipe.sequence.length;
          const errs = gameState.errorsInRound || 0;
          const skips = gameState.skippedCount || 0;
          const accuracyPct = Math.max(0, Math.round(((totalSteps - errs - skips) / totalSteps) * 100));

          gameState.trials.push({
            level: gameState.level,
            recipe: isHindi ? recipe.nameHi : recipe.nameEn,
            steps: recipe.sequence.length,
            errors: errs,
            skippedCount: skips,
            accuracyPct: accuracyPct,
            correct: (errs === 0 && skips === 0),
            duration: duration
          });

          // Auto-save recipe progress immediately so exiting midway preserves completed recipes
          if (onSessionCompleteCallback) {
            onSessionCompleteCallback(gameState.trials, { cookingGameMax: gameState.maxLevel });
          }

          scheduleTimeout(() => {
            if (sirenBanner) sirenBanner.classList.add('hidden');
            this.handleLevelCompleted();
          }, 1200);
        } else {
          scheduleTimeout(() => {
            if (sirenBanner) sirenBanner.classList.add('hidden');
            gameState.isProcessing = false;
          }, 1000);
        }

      } else {
        // GALAT JAWAB (WRONG SIREN ALERT)
        gameState.errorsInRound++;
        playSynthAudio('galat');

        btnElement.style.borderColor = 'var(--accent-red)';
        btnElement.style.animation = 'shake 0.4s ease';

        // Flash Siren Banner
        sirenBanner.className = 'sart-siren-banner galat-jawabs-banner siren-pulse';
        sirenBanner.innerHTML = `
          <span style="font-size: 1.5rem;">🚨</span>
          <span>${isHindi ? 'गलत जवाब! (Galat Jawab!)' : 'WRONG ANSWER!'} - ${isHindi ? 'यह सही सामग्री नहीं है, पुनः प्रयास करें!' : 'That is not the next ingredient, try again!'}</span>
        `;
        sirenBanner.classList.remove('hidden');

        Voice.speak(isHindi ? `गलत जवाब! ध्यान से सोचें।` : `Wrong answer! Think carefully.`, isHindi ? 'hi-IN' : 'en-US');

        scheduleTimeout(() => {
          btnElement.style.borderColor = 'var(--border-color)';
          btnElement.style.animation = 'none';
          if (sirenBanner) sirenBanner.classList.add('hidden');
        }, 1500);
      }
    },

    /**
     * Handle Skip Step button action cleanly
     */
    handleSkipStep() {
      if (!isSessionActive || gameState.isProcessing) return;

      const recipe = gameState.currentRecipe;
      const expectedItem = recipe.sequence[gameState.stepIndex];
      if (!expectedItem) return;

      gameState.isProcessing = true;
      gameState.skippedCount = (gameState.skippedCount || 0) + 1;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';

      // Update Slot DOM to display SKIPPED badge
      const slot = document.getElementById(`cg-slot-${gameState.stepIndex}`);
      if (slot) {
        slot.style.border = '2.5px dashed #d97706';
        slot.style.background = '#fef3c7';
        slot.innerHTML = `
          <span style="font-size: 1.5rem;">⏭️</span>
          <span style="font-size: 0.75rem; font-weight: bold; color: #b45309;">${isHindi ? 'कदम छोड़ा' : 'Skipped'}</span>
        `;
      }

      // Disable pantry button for skipped item
      const btn = document.querySelector(`.cg-pantry-btn-3d[data-id="${expectedItem.id}"]`);
      if (btn) {
        btn.style.borderColor = '#f59e0b';
        btn.disabled = true;
      }

      gameState.stepIndex++;
      const stepLbl = document.getElementById('cg-step-lbl');
      if (stepLbl) stepLbl.textContent = `${gameState.stepIndex} / ${recipe.sequence.length}`;

      Voice.speak(isHindi ? `यह कदम छोड़ दिया गया।` : `Step skipped.`, isHindi ? 'hi-IN' : 'en-US');

      if (gameState.stepIndex === recipe.sequence.length) {
        gameState.maxLevel = Math.max(gameState.maxLevel, gameState.level);
        const duration = new Date() - gameState.levelStartTime;

        const totalSteps = recipe.sequence.length;
        const unassisted = Math.max(0, totalSteps - gameState.skippedCount - gameState.errorsInRound);
        const accuracyPct = Math.round((unassisted / totalSteps) * 100);

        gameState.trials.push({
          level: gameState.level,
          recipe: isHindi ? recipe.nameHi : recipe.nameEn,
          steps: totalSteps,
          errors: gameState.errorsInRound,
          skipped: gameState.skippedCount,
          accuracyPct: accuracyPct,
          correct: accuracyPct >= 80 && gameState.skippedCount === 0,
          duration: duration
        });

        scheduleTimeout(() => {
          this.handleLevelCompleted();
        }, 1200);
      } else {
        scheduleTimeout(() => {
          gameState.isProcessing = false;
        }, 800);
      }
    },

    /**
     * Level finished
     */
    handleLevelCompleted() {
      if (!isSessionActive) return;
      const isHindi = localStorage.getItem('mindspring-lang') === 'hi-IN';
      const recipe = gameState.currentRecipe;

      let promptTitle = isHindi ? "स्वादिष्ट पकवान तैयार है! 🍲" : "Recipe Completed! 🍲";
      let promptBody = isHindi 
        ? `आपने ${recipe.nameHi} सफलतापूर्वक बना लिया!`
        : `You successfully prepared ${recipe.nameEn}!`;

      if (gameState.level < 4) {
        gameState.level++;
        promptBody += isHindi 
          ? ` चलिए अगले स्तर ${gameState.level} की रेसिपी बनाते हैं।`
          : ` Moving on to level ${gameState.level} recipe!`;

        const activeScreen = document.getElementById('game-active-screen');
        activeScreen.innerHTML = `
          <div class="game-sub-screen">
            <div class="results-celebration">${recipe.icon}</div>
            <h2>${promptTitle}</h2>
            <p style="font-size: 1.25rem; margin: 1rem 0 2rem 0; max-width: 600px;">${promptBody}</p>
            <div class="results-actions">
              <button id="btn-cg-finish" class="btn btn-outline">${isHindi ? 'सहेजें और बाहर निकलें' : 'Save & Exit'}</button>
              <button id="btn-cg-next" class="btn btn-primary">${isHindi ? 'अगला स्तर ➔' : 'Next Level ➔'}</button>
            </div>
          </div>
        `;

        Voice.speak(promptBody, isHindi ? 'hi-IN' : 'en-US');

        document.getElementById('btn-cg-next').onclick = () => {
          this.startLevel();
        };
        document.getElementById('btn-cg-finish').onclick = () => {
          this.finishSession();
        };
      } else {
        promptBody += isHindi 
          ? ` बधाई हो! आप रसोईघर रेसिपी मास्टर बन गए हैं!`
          : ` Congratulations! You mastered all the cooking levels!`;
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
        cookingGameMax: gameState.maxLevel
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
          <div class="metric-lbl">${isHindi ? 'कुल व्यंजन बनाए' : 'Recipes Completed'}</div>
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
        cookingGameMax: maxLvl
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
  window.MindSpring.CookingGame = CookingGame;

})(window);
