import { SUPABASE_CONFIG, isSupabaseConfigured } from '../config/supabaseConfig.js';

/**
 * Manages the online Top-10 leaderboard via Supabase REST API.
 * Never simulates or fakes an online leaderboard when credentials are missing.
 */
export class LeaderboardManager {
  constructor() {
    this.entries = [];
    this.status = isSupabaseConfigured() ? 'idle' : 'unconfigured';
    this.errorMessage = '';
    this.submittedRunId = null;
  }

  isConfigured() {
    return isSupabaseConfigured();
  }

  validateUsername(rawName) {
    const trimmed = String(rawName || '').trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      return { valid: false, message: 'Username must be between 2 and 20 characters.' };
    }
    if (!/^[A-Za-z0-9 _-]+$/.test(trimmed)) {
      return { valid: false, message: 'Use only letters, numbers, spaces, underscores, or hyphens.' };
    }
    return { valid: true, username: trimmed };
  }

  validateScore(rawScore) {
    const score = Number(rawScore);
    if (!Number.isFinite(score) || !Number.isInteger(score) || score <= 0 || score > 10000000) {
      return { valid: false, message: 'Only positive integer scores greater than 0 can be submitted.' };
    }
    return { valid: true, score };
  }

  async fetchTopScores(limit = 10) {
    if (!this.isConfigured()) {
      this.status = 'unconfigured';
      this.entries = [];
      this.errorMessage = 'Supabase credentials are not configured yet.';
      return { status: this.status, entries: [], error: this.errorMessage };
    }

    this.status = 'loading';
    this.errorMessage = '';

    try {
      const endpoint = `${this._baseTableUrl()}?select=id,username,score,created_at&order=score.desc,created_at.asc&limit=${limit}`;
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: this._headers()
      });

      if (!response.ok) {
        const detail = await this._readError(response);
        throw new Error(`Supabase error (${response.status}): ${detail}`);
      }

      const data = await response.json();
      this.entries = Array.isArray(data) ? data : [];
      this.status = this.entries.length > 0 ? 'ready' : 'empty';
      return { status: this.status, entries: this.entries, error: '' };
    } catch (err) {
      this.status = 'error';
      this.errorMessage = err?.message || 'Unable to reach online leaderboard.';
      return { status: this.status, entries: [], error: this.errorMessage };
    }
  }

  async submitScore(rawUsername, rawScore, runId) {
    if (!this.isConfigured()) {
      return {
        ok: false,
        status: 'unconfigured',
        message: 'Supabase is not configured. Add your URL and anon key in src/config/supabaseConfig.js.'
      };
    }

    if (runId && this.submittedRunId === runId) {
      return {
        ok: false,
        status: 'duplicate',
        message: 'This run score has already been submitted.'
      };
    }

    const nameCheck = this.validateUsername(rawUsername);
    if (!nameCheck.valid) {
      return { ok: false, status: 'validation', message: nameCheck.message };
    }

    const scoreCheck = this.validateScore(rawScore);
    if (!scoreCheck.valid) {
      return { ok: false, status: 'validation', message: scoreCheck.message };
    }

    try {
      const response = await fetch(this._baseTableUrl(), {
        method: 'POST',
        headers: {
          ...this._headers(),
          Prefer: 'return=representation'
        },
        body: JSON.stringify({
          username: nameCheck.username,
          score: scoreCheck.score
        })
      });

      if (!response.ok) {
        const detail = await this._readError(response);
        throw new Error(`Submission failed (${response.status}): ${detail}`);
      }

      this.submittedRunId = runId;
      await this.fetchTopScores(10);

      return {
        ok: true,
        status: 'submitted',
        username: nameCheck.username,
        score: scoreCheck.score,
        message: 'Score saved to the online leaderboard!'
      };
    } catch (err) {
      return {
        ok: false,
        status: 'error',
        message: err?.message || 'Failed to submit score to Supabase.'
      };
    }
  }

  _baseTableUrl() {
    const base = SUPABASE_CONFIG.url.trim().replace(/\/+$/, '');
    return `${base}/rest/v1/${encodeURIComponent(SUPABASE_CONFIG.table)}`;
  }

  _headers() {
    const key = SUPABASE_CONFIG.anonKey.trim();
    return {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    };
  }

  async _readError(response) {
    try {
      const body = await response.json();
      return body?.message || body?.hint || response.statusText || 'Request failed';
    } catch {
      return response.statusText || 'Request failed';
    }
  }
}
