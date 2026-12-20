/**
 * MindSpring Cognitive Platform - Database & Data Export Manager (database.js)
 * Communicates exclusively with same-origin secure server APIs and handles CSV/JSON exports.
 */

(function (window) {
  'use strict';

  // Purge any legacy client-side caches / ngrok overrides from older versions
  (function clearLegacyBrowserCaches() {
    const staleKeys = [
      'mindspring_api_base_url',
      'mindspring_cached_profiles',
      'mindspring_cached_sessions',
      'mindspring_deleted_profiles',
      'mindspring_admin_accounts'
    ];
    try {
      staleKeys.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  })();

  function getApiBaseUrl() {
    try {
      const origin = window.location && window.location.origin ? window.location.origin : '';
      if (origin && (origin.startsWith('http://') || origin.startsWith('https://'))) {
        return origin.replace(/\/+$/, '');
      }
    } catch (e) {}
    return '';
  }

  function buildApiUrl(path) {
    const cleanPath = String(path || '').startsWith('/') ? String(path) : `/${path}`;
    return cleanPath;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
        signal: controller.signal
      });
      clearTimeout(id);
      return response;
    } catch (err) {
      clearTimeout(id);
      throw err;
    }
  }

  async function apiFetchJson(path, options = {}, { timeoutMs = 15000, retrySafe = false } = {}) {
    const url = buildApiUrl(path);
    const headers = {
      'Accept': 'application/json',
      ...(options.headers || {})
    };
    const reqOpts = { ...options, headers };

    const maxAttempts = retrySafe ? 2 : 1;
    let lastErr = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetchWithTimeout(url, reqOpts, timeoutMs);
        const data = await response.json().catch(() => ({}));

        if (retrySafe && attempt < maxAttempts && (response.status === 502 || response.status === 503 || response.status === 504)) {
          await new Promise(r => setTimeout(r, 1200));
          continue;
        }
        return { ok: response.ok, status: response.status, data };
      } catch (err) {
        lastErr = err;
        if (retrySafe && attempt < maxAttempts) {
          await new Promise(r => setTimeout(r, 1200));
          continue;
        }
      }
    }

    return {
      ok: false,
      status: 0,
      data: { error: lastErr && lastErr.name === 'AbortError' ? 'Server request timed out. Please try again.' : 'Unable to reach server. Please check your connection.' }
    };
  }

  const Database = {
    DEFAULT_ADMIN_ACCOUNT: { id: 'admin1', name: 'Master Admin' },

    getApiBaseUrl,
    buildApiUrl,

    async checkServerConnection() {
      const res = await apiFetchJson('/api/server-info', { method: 'GET' }, { timeoutMs: 12000, retrySafe: true });
      if (res.ok && res.data && res.data.status === 'online') {
        return { online: true, info: res.data, url: getApiBaseUrl() };
      }
      return { online: false, info: null, url: getApiBaseUrl() };
    },

    async getServerInfo() {
      const res = await apiFetchJson('/api/server-info', { method: 'GET' }, { timeoutMs: 10000, retrySafe: true });
      return res.ok ? res.data : null;
    },

    // =========================================================================
    // PATIENT AUTHENTICATION & PROFILES
    // =========================================================================
    async getPatientStatus() {
      const res = await apiFetchJson('/api/patient/me', { method: 'GET' }, { timeoutMs: 10000, retrySafe: true });
      if (res.ok && res.data) {
        return res.data;
      }
      return { authenticated: false };
    },

    async loginPatient(name, pin) {
      const res = await apiFetchJson('/api/patient/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: String(name || '').trim(), pin: String(pin || '').trim() })
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, profile: res.data.profile };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Invalid patient name or 4-digit PIN.'
      };
    },

    async registerPatient(profileData) {
      const res = await apiFetchJson('/api/patient/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData || {})
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, profile: res.data.profile };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Failed to register patient profile.'
      };
    },

    async logoutPatient() {
      const res = await apiFetchJson('/api/patient/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      }, { timeoutMs: 8000 });
      return { success: Boolean(res.ok && res.data && res.data.success) };
    },

    async updatePatientProfile(profile) {
      if (!profile || !profile.sessionId) {
        return { success: false, error: 'Active sessionId is required to update profile.' };
      }
      const res = await apiFetchJson('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, serverSynced: true, profile: res.data.profile };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Could not update patient profile on server.'
      };
    },

    async saveProfile(profile) {
      return this.updatePatientProfile(profile);
    },

    async getDeletedProfiles() {
      const res = await apiFetchJson('/api/deleted-profiles', { method: 'GET' }, { retrySafe: true });
      if (res.ok && Array.isArray(res.data)) {
        return res.data;
      }
      return [];
    },

    async getProfiles() {
      const res = await apiFetchJson('/api/profiles', { method: 'GET' }, { retrySafe: true });
      if (res.ok && Array.isArray(res.data)) {
        return res.data.map(p => {
          if (!p) return null;
          const name = (p.name || p.nickname || p.subjectId || '').trim() || 'Patient';
          const mobile = String(p.mobile || p.phone || '').trim();
          return {
            ...p,
            name,
            subjectId: p.subjectId || name,
            nickname: p.nickname || name,
            mobile,
            phone: mobile
          };
        }).filter(Boolean);
      }
      return [];
    },

    async deleteProfile(identifier) {
      if (!identifier) return { success: false, error: 'Profile identifier is required.' };
      const res = await apiFetchJson(`/api/profiles/${encodeURIComponent(identifier)}`, {
        method: 'DELETE'
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Failed to delete patient profile.'
      };
    },

    async deleteSession(sessionId) {
      return this.deleteProfile(sessionId);
    },

    // =========================================================================
    // SERVER-SIDE OTP & FORGOT PIN FLOW
    // =========================================================================
    async sendSmsOtp(name, mobile) {
      const res = await apiFetchJson('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile })
      });
      if (res.data && typeof res.data === 'object') {
        return { ...res.data, status: res.status };
      }
      return { success: false, smsSent: false, smsConfigured: false, error: 'Unable to send OTP request.' };
    },

    async verifyOtp(name, mobile, otp) {
      const res = await apiFetchJson('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile, otp })
      });
      if (res.ok && res.data && res.data.verified) {
        return { success: true, verified: true, resetToken: res.data.resetToken };
      }
      return {
        success: false,
        verified: false,
        status: res.status,
        error: (res.data && res.data.error) || 'OTP verification failed.'
      };
    },

    async resetPassword(name, mobile, newPin, resetToken) {
      if (!name || !newPin) {
        return { success: false, error: 'Patient name and new 4-digit PIN are required.' };
      }
      const validPin = String(newPin).trim();
      if (!/^\d{4}$/.test(validPin)) {
        return { success: false, error: 'PIN must be exactly 4 numeric digits.' };
      }
      const res = await apiFetchJson('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(name).trim(),
          mobile: String(mobile || '').replace(/\D/g, ''),
          newPin: validPin,
          resetToken: String(resetToken || '').trim()
        })
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, message: res.data.message || 'PIN updated successfully.' };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Could not reset PIN. Please verify details and try again.'
      };
    },

    // =========================================================================
    // ADMIN AUTHENTICATION
    // =========================================================================
    async getAdminStatus() {
      const res = await apiFetchJson('/api/admin/me', { method: 'GET' }, { timeoutMs: 10000, retrySafe: true });
      if (res.ok && res.data) {
        return res.data;
      }
      return { authenticated: false };
    },

    async loginAdmin(pinOrId, maybePin) {
      const pin = maybePin !== undefined ? maybePin : pinOrId;
      const res = await apiFetchJson('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: String(pin || '').trim() })
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, admin: res.data.admin };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Incorrect Admin password.'
      };
    },

    async logoutAdmin() {
      const res = await apiFetchJson('/api/admin/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      }, { timeoutMs: 8000 });
      return { success: Boolean(res.ok && res.data && res.data.success) };
    },

    async changeAdminPassword(currentPin, newPin) {
      const res = await apiFetchJson('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPin, newPin })
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, admin: res.data.admin };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Could not change Admin password.'
      };
    },

    async resetPatientPinByAdmin(sessionId, newPin) {
      const res = await apiFetchJson(`/api/admin/patients/${encodeURIComponent(sessionId)}/reset-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPin: String(newPin || '').trim() })
      });
      if (res.ok && res.data && res.data.success) {
        return { success: true, message: res.data.message || 'Patient PIN updated.' };
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Could not reset patient PIN.'
      };
    },

    // =========================================================================
    // SESSIONS, TELEMETRY & IMPORT / EXPORT
    // =========================================================================
    async syncLocalSessionsToServer() {
      return;
    },

    async getAllSessions() {
      const res = await apiFetchJson('/api/sessions', { method: 'GET' }, { retrySafe: true });
      if (res.ok && Array.isArray(res.data)) {
        return res.data;
      }
      return [];
    },

    async getSession(sessionId) {
      if (!sessionId) return null;
      const res = await apiFetchJson(`/api/sessions/${encodeURIComponent(sessionId)}`, { method: 'GET' }, { retrySafe: true });
      if (res.ok && res.data && res.data.sessionId) {
        return res.data;
      }
      return null;
    },

    async saveSession(session) {
      if (!session || !session.sessionId) {
        return { success: false, error: 'Missing sessionId.' };
      }
      const res = await apiFetchJson('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session)
      });
      if (res.ok && res.data) {
        return res.data;
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Failed to save session to server.'
      };
    },

    async importSessionsFromJSON(jsonText) {
      try {
        const parsed = JSON.parse(jsonText);
        let sessionsToImport = [];
        if (Array.isArray(parsed)) {
          sessionsToImport = parsed;
        } else if (parsed && Array.isArray(parsed.sessions)) {
          sessionsToImport = parsed.sessions;
        } else if (parsed && typeof parsed === 'object' && parsed.sessionId) {
          sessionsToImport = [parsed];
        }

        if (sessionsToImport.length === 0) {
          alert('No valid patient profiles found in JSON file.');
          return false;
        }

        for (const s of sessionsToImport) {
          if (s && s.sessionId) {
            await this.saveSession(s).catch(() => {});
          }
        }

        return await this.getAllSessions();
      } catch (err) {
        console.error('JSON import error', err);
        alert('Failed to parse JSON backup file: ' + err.message);
        return false;
      }
    },

    async clearAll() {
      const res = await apiFetchJson('/api/sessions', { method: 'DELETE' });
      if (res.ok && res.data && res.data.success) {
        return res.data;
      }
      return {
        success: false,
        status: res.status,
        error: (res.data && res.data.error) || 'Failed to clear database on server.'
      };
    },

    async exportAllToJSON() {
      const sessions = await this.getAllSessions();
      const data = { sessions };
      const jsonString = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `mindspring_cognitive_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    async exportSessionsToCSV() {
      const sessions = await this.getAllSessions();
      if (sessions.length === 0) {
        alert('No session data available to export.');
        return;
      }

      const headers = [
        'Session ID', 'Patient Name', 'Mobile Number', 'Age', 'Gender', 'Caregiver Name', 'Family Cues', 'Date',
        'Digit Span Max Forward', 'Digit Span Max Backward',
        'Memory Recall Max Level',
        'Spatial Span Max Length',
        'Card Match Max Level', 'Odd One Out Accuracy (%)', 'Sound Recall Max Span', 'Cooking Game Max Level',
        'Shopping Task Max Level', 'Table Prep Task Max Level', 'Grid Puzzle Max Level',
        'Morning Med', 'Afternoon Routine', 'Evening Med',
        'Clinical Notes'
      ];

      const rows = sessions.map(s => {
        const sum = s.summary || {};
        const pName = s.name || s.nickname || s.subjectId || 'Patient';
        const pPhone = s.mobile || s.phone || '';
        return [
          s.sessionId,
          `"${pName.replace(/"/g, '""')}"`,
          `"${pPhone.replace(/"/g, '""')}"`,
          s.age,
          s.gender,
          `"${(s.caregiverName || '').replace(/"/g, '""')}"`,
          `"${(s.familyCues || '').replace(/"/g, '""')}"`,
          new Date(s.timestamp).toLocaleString(),
          sum.digitSpanMaxForward || 0,
          sum.digitSpanMaxBackward || 0,
          sum.memoryRecallMax || 0,
          sum.spatialSpanMax || 0,
          sum.cardMatchMax || 0,
          sum.oddoneoutAccuracy !== undefined ? sum.oddoneoutAccuracy.toFixed(1) : 'N/A',
          sum.soundRecallMax || 0,
          sum.cookingGameMax || 0,
          sum.shoppingTaskMax || 0,
          sum.tablePrepTaskMax || 0,
          sum.gridPuzzleMax || 0,
          `"${(s.morningMed || '').replace(/"/g, '""')}"`,
          `"${(s.afternoonRoutine || '').replace(/"/g, '""')}"`,
          `"${(s.eveningMed || '').replace(/"/g, '""')}"`,
          `"${(s.notes || '').replace(/"/g, '""')}"`
        ];
      });

      this._downloadCSV('sessions_summary', headers, rows);
    },

    async exportTaskTrialsToCSV(sessionId, taskName) {
      const session = await this.getSession(sessionId);
      if (!session || !session.trials || !session.trials[taskName]) {
        alert('No trial data available for this task in this session.');
        return;
      }

      const trials = session.trials[taskName];
      if (trials.length === 0) {
        alert('No trials logged for this task.');
        return;
      }

      let headers = [];
      let rows = [];

      const baseInfo = [
        session.sessionId,
        `"${(session.name || session.nickname || session.subjectId || 'Patient').replace(/"/g, '""')}"`,
        session.age,
        session.gender
      ];
      const baseHeaders = ['Session ID', 'Patient Name', 'Age', 'Gender'];

      switch (taskName) {
        case 'digitSpan':
          headers = [...baseHeaders, 'Trial Number', 'Direction', 'Sequence Length', 'Sequence Presented', 'Sequence Inputted', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.direction,
            t.length,
            `"${t.sequence.join('-')}"`,
            `"${t.entered.join('-')}"`,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'memoryrecall':
          headers = [...baseHeaders, 'Trial Number', 'Sequence Length', 'Items Presented', 'Items Recalled', 'Correct Count', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.length,
            `"${t.sequence.join(';')}"`,
            `"${t.entered.join(';')}"`,
            t.score,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'spatialspan':
          headers = [...baseHeaders, 'Trial Number', 'Sequence Length', 'Target Path Coordinates', 'Recall Path Coordinates', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.length,
            `"${t.sequence.join(';')}"`,
            `"${t.entered.join(';')}"`,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'cardmatch':
          headers = [...baseHeaders, 'Round Number', 'Grid Size', 'Flips Made', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.gridSize,
            t.flips,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'oddoneout':
          headers = [...baseHeaders, 'Round Number', 'Category', 'Options Shown', 'Selected Option', 'Correct', 'Reaction Time (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            `"${t.category.replace(/"/g, '""')}"`,
            `"${t.options.replace(/"/g, '""')}"`,
            `"${t.selection.replace(/"/g, '""')}"`,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(2)
          ]);
          break;

        case 'soundrecall':
          headers = [...baseHeaders, 'Trial Number', 'Sequence Length', 'Sequence Played', 'Sequence Entered', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.length,
            `"${t.sequence.join('-')}"`,
            `"${t.entered.join('-')}"`,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'cookinggame':
          headers = [...baseHeaders, 'Round Number', 'Recipe Level', 'Recipe Name', 'Steps Count', 'Errors Made', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.level,
            `"${t.recipe.replace(/"/g, '""')}"`,
            t.steps,
            t.errors,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'shoppingtask':
          headers = [...baseHeaders, 'Round Number', 'Shopping Level', 'Target Items Count', 'Expected Total Cost (₹)', 'Actual Cart Cost (₹)', 'Budget Allocated (₹)', 'Errors Made', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.level,
            t.targetCount,
            t.expectedCost,
            t.actualCost,
            t.budget,
            t.errors,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'tablepreptask':
          headers = [...baseHeaders, 'Round Number', 'Table Prep Level', 'Guests Count', 'Items Per Seat', 'Errors Made', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.level,
            t.peopleCount,
            t.itemsPerSeat,
            t.errors,
            t.correct ? 'Correct' : 'Error',
            (t.duration / 1000).toFixed(1)
          ]);
          break;

        case 'gridpuzzle':
          headers = [...baseHeaders, 'Round Number', 'Grid Size', 'Moves Taken', 'Incorrect Moves', 'Hints Used', 'Correct', 'Duration (s)'];
          rows = trials.map((t, idx) => [
            ...baseInfo,
            idx + 1,
            t.gridSize,
            t.moves,
            t.incorrectMoves !== undefined ? t.incorrectMoves : (t.errors !== undefined ? t.errors : 0),
            t.hintsUsed || 0,
            t.correct ? 'Correct' : 'Error',
            (t.duration ? (t.duration >= 1000 ? (t.duration / 1000).toFixed(1) : t.duration) : 0)
          ]);
          break;

        default:
          alert('Unknown task category.');
          return;
      }

      this._downloadCSV(`${taskName}_trials_subject_${session.subjectId}`, headers, rows);
    },

    _downloadCSV(filenamePrefix, headers, rows) {
      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindspring_${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  /* ── Daily variety: seeded by the calendar date, so content changes every day ── */
  const Daily = (function () {
    const memo = {};
    function dayNumber(date) {
      return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
    }
    function hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    }
    function rngFor(key, salt) {
      let a = hash(key + '|' + salt);
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    // Random generator for today (same all day, different every day)
    function rng(salt) { return rngFor(String(dayNumber(new Date())), salt); }
    function shuffle(arr, salt) {
      const r = rng(salt), a = [...arr];
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    function pick(arr, n, salt) { return shuffle(arr, salt).slice(0, n); }
    function uniqueBy(arr, keyFn) {
      const seen = new Set(); const out = [];
      arr.forEach(x => { const k = keyFn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
      return out;
    }
    // Index into a small list for today, guaranteed to differ from yesterday's index
    function index(n, salt) {
      if (n <= 1) return 0;
      const today = dayNumber(new Date());
      const k = salt + '#' + n;
      let st = memo[k];
      if (!st || st.day > today) st = { day: -1, idx: -1 };
      for (let day = st.day + 1; day <= today; day++) {
        const raw = Math.floor(rngFor('d' + day, salt)() * n);
        st = { day: day, idx: raw === st.idx ? (raw + 1) % n : raw };
      }
      memo[k] = st;
      return st.idx;
    }
    // Titles in the data carry a weekday name; daily content is not tied to weekdays, so drop it
    function noDay(text) {
      return String(text || '').replace(/(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार)\s*/g, '').replace(/^[\s:·-]+/, '').trim();
    }
    return { rng, shuffle, pick, uniqueBy, index, noDay };
  })();

  // Bind to global context
  window.MindSpring = window.MindSpring || {};
  window.MindSpring.Database = Database;
  window.MindSpring.Daily = Daily;

})(window);
