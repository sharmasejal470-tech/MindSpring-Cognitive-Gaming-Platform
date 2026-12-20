/**
 * MindSpring Cognitive Platform - Soothing Ambient Music Synthesizer (music.js)
 * Programmatically synthesizes relaxing ambient background music and wind chimes for dementia patients.
 */
(function (window) {
  'use strict';

  let audioCtx = null;
  let isPlaying = false;
  let masterGain = null;
  let chimesTimeout = null;

  const Music = {
    init() {
      if (audioCtx) return;
      
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.25, audioCtx.currentTime); // Gentle ambient volume
      masterGain.connect(audioCtx.destination);
    },

    async play() {
      this.init();
      if (!audioCtx) return;

      if (audioCtx.state === 'suspended') {
        try {
          await audioCtx.resume();
        } catch (e) {
          console.warn("AudioContext resume error:", e);
        }
      }

      if (isPlaying) return;
      isPlaying = true;

      // Start Soothing Ambient Pad (warm C-Major 7th drone chord: C3 + E3 + G3 + B3)
      const frequencies = [130.81, 164.81, 196.00, 246.94];
      const oscillators = [];

      const now = audioCtx.currentTime;

      frequencies.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        
        // Gentle lowpass filter for warm, relaxing texture
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450 + (idx * 50), now);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterGain);

        // Smooth fade-in
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.15, now + 1.5);

        osc.start(now);
        oscillators.push({ osc, gainNode });
      });

      this.oscillators = oscillators;

      // Start Pentatonic Wind Chimes Sequencer (random gentle chimes)
      const chimeNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 659.25];

      const playChime = () => {
        if (!isPlaying || !audioCtx) return;

        const freq = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
        
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.detune.setValueAtTime((Math.random() * 8) - 4, audioCtx.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, audioCtx.currentTime);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterGain);

        // Bell/Chime envelope with soft decay
        const chimeNow = audioCtx.currentTime;
        gainNode.gain.setValueAtTime(0, chimeNow);
        gainNode.gain.linearRampToValueAtTime(0.18, chimeNow + 0.08);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, chimeNow + 2.8);

        osc.start(chimeNow);
        osc.stop(chimeNow + 3.0);

        // Schedule next chime randomly between 2.5 to 5 seconds
        const delay = 2500 + (Math.random() * 2500);
        chimesTimeout = setTimeout(playChime, delay);
      };

      chimesTimeout = setTimeout(playChime, 800);
    },

    stop() {
      isPlaying = false;
      if (chimesTimeout) {
        clearTimeout(chimesTimeout);
        chimesTimeout = null;
      }

      if (this.oscillators && audioCtx) {
        const now = audioCtx.currentTime;
        this.oscillators.forEach(item => {
          try {
            item.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.5);
            item.osc.stop(now + 0.6);
          } catch (e) {}
        });
        this.oscillators = null;
      }
    },

    async toggle() {
      if (isPlaying) {
        this.stop();
        return false;
      } else {
        await this.play();
        return true;
      }
    },

    getState() {
      return isPlaying;
    }
  };

  window.MindSpring = window.MindSpring || {};
  window.MindSpring.Music = Music;
})(window);
