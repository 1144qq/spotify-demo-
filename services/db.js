import * as SQLite from 'expo-sqlite';

let db = null;

export const initDB = async () => {
  try {
    db = await SQLite.openDatabaseAsync('spotify_v2.db');
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS liked_songs (
        id TEXT PRIMARY KEY,
        title TEXT,
        artist TEXT,
        url TEXT,
        artwork TEXT,
        duration INTEGER,
        is_podcast INTEGER DEFAULT 0,
        liked_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS play_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        track_id TEXT,
        title TEXT,
        artist TEXT,
        url TEXT,
        artwork TEXT,
        duration INTEGER,
        is_podcast INTEGER DEFAULT 0,
        played_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS playlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS playlist_tracks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        playlist_id INTEGER,
        track_id TEXT,
        title TEXT,
        artist TEXT,
        url TEXT,
        artwork TEXT,
        duration INTEGER,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS listen_stats (
        track_id TEXT PRIMARY KEY,
        title TEXT,
        artist TEXT,
        artwork TEXT,
        play_count INTEGER DEFAULT 0,
        total_ms INTEGER DEFAULT 0,
        last_played DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS high_scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        score INTEGER,
        played_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('SQLite Database initialized successfully.');
  } catch (error) {
    console.log('SQLite Init Error:', error);
  }
};

// ── Liked Songs ───────────────────────────────────────────────────────────────

export const likeTrack = async (track) => {
  if (!db) return;
  try {
    await db.runAsync(
      'INSERT OR REPLACE INTO liked_songs (id, title, artist, url, artwork, duration, is_podcast) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [track.id, track.title, track.artist, track.url || '', track.artwork || '', track.duration || 0, track.isPodcast ? 1 : 0]
    );
  } catch (e) { console.log('likeTrack error:', e); }
};

export const unlikeTrack = async (trackId) => {
  if (!db) return;
  try { await db.runAsync('DELETE FROM liked_songs WHERE id = ?', [trackId]); } catch (e) {}
};

export const isTrackLiked = async (trackId) => {
  if (!db) return false;
  try {
    const row = await db.getFirstAsync('SELECT id FROM liked_songs WHERE id = ?', [trackId]);
    return !!row;
  } catch (e) { return false; }
};

export const getLikedTracks = async () => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync('SELECT * FROM liked_songs ORDER BY liked_at DESC');
    return rows.map(r => ({
      id: r.id, title: r.title, artist: r.artist,
      url: r.url, artwork: r.artwork, duration: r.duration,
      isPodcast: r.is_podcast === 1,
    }));
  } catch (e) { return []; }
};

// ── Play History ──────────────────────────────────────────────────────────────

export const addPlayHistory = async (track) => {
  if (!db) return;
  try {
    await db.runAsync('DELETE FROM play_history WHERE track_id = ?', [track.id]);
    await db.runAsync(
      'INSERT INTO play_history (track_id, title, artist, url, artwork, duration, is_podcast) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [track.id, track.title, track.artist, track.url || '', track.artwork || '', track.duration || 0, track.isPodcast ? 1 : 0]
    );
    // İstatistikleri güncelle
    await db.runAsync(
      `INSERT INTO listen_stats (track_id, title, artist, artwork, play_count, total_ms)
       VALUES (?, ?, ?, ?, 1, 0)
       ON CONFLICT(track_id) DO UPDATE SET
         play_count = play_count + 1,
         last_played = CURRENT_TIMESTAMP`,
      [track.id, track.title, track.artist, track.artwork || '']
    );
    console.log('Added to history:', track.title);
  } catch (e) { console.log('addPlayHistory error:', e); }
};

export const getPlayHistory = async () => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync('SELECT * FROM play_history ORDER BY played_at DESC LIMIT 20');
    return rows.map(r => ({
      id: r.track_id, title: r.title, artist: r.artist,
      url: r.url, artwork: r.artwork, duration: r.duration,
      isPodcast: r.is_podcast === 1,
    }));
  } catch (e) { return []; }
};

// ── Dinleme İstatistikleri ────────────────────────────────────────────────────

export const getTopTracks = async (limit = 5) => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync(
      'SELECT * FROM listen_stats ORDER BY play_count DESC LIMIT ?', [limit]
    );
    return rows;
  } catch (e) { return []; }
};

export const getTopArtists = async (limit = 5) => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync(
      `SELECT artist, SUM(play_count) as total_plays, MAX(artwork) as artwork
       FROM listen_stats GROUP BY artist ORDER BY total_plays DESC LIMIT ?`, [limit]
    );
    return rows;
  } catch (e) { return []; }
};

export const getTotalListenTime = async () => {
  if (!db) return 0;
  try {
    const row = await db.getFirstAsync('SELECT SUM(total_ms) as total FROM listen_stats');
    return row?.total || 0;
  } catch (e) { return 0; }
};

export const updateListenTime = async (trackId, ms) => {
  if (!db || !ms) return;
  try {
    await db.runAsync(
      'UPDATE listen_stats SET total_ms = total_ms + ? WHERE track_id = ?', [ms, trackId]
    );
  } catch (e) {}
};

// ── Playlists ─────────────────────────────────────────────────────────────────

export const createPlaylist = async (name) => {
  if (!db) return null;
  try {
    const result = await db.runAsync('INSERT INTO playlists (name) VALUES (?)', [name]);
    return result.lastInsertRowId;
  } catch (e) { console.log('createPlaylist error:', e); return null; }
};

export const deletePlaylist = async (playlistId) => {
  if (!db) return;
  try {
    await db.runAsync('DELETE FROM playlist_tracks WHERE playlist_id = ?', [playlistId]);
    await db.runAsync('DELETE FROM playlists WHERE id = ?', [playlistId]);
  } catch (e) {}
};

export const getPlaylists = async () => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync('SELECT * FROM playlists ORDER BY created_at DESC');
    const result = [];
    for (const pl of rows) {
      const tracks = await db.getAllAsync(
        'SELECT * FROM playlist_tracks WHERE playlist_id = ? ORDER BY added_at ASC', [pl.id]
      );
      const cover = tracks[0]?.artwork || '';
      result.push({ id: pl.id, name: pl.name, tracks, cover, createdAt: pl.created_at });
    }
    return result;
  } catch (e) { return []; }
};

export const addTrackToPlaylist = async (playlistId, track) => {
  if (!db) return;
  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, title, artist, url, artwork, duration)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [playlistId, track.id, track.title, track.artist, track.url || '', track.artwork || '', track.duration || 0]
    );
  } catch (e) { console.log('addTrackToPlaylist error:', e); }
};

export const removeTrackFromPlaylist = async (playlistId, trackId) => {
  if (!db) return;
  try {
    await db.runAsync(
      'DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?', [playlistId, trackId]
    );
  } catch (e) {}
};

export const addHighScore = async (username, score) => {
  if (!db) return;
  try {
    await db.runAsync(
      'INSERT INTO high_scores (username, score) VALUES (?, ?)',
      [username || 'Oyuncu', score]
    );
  } catch (e) { console.log('addHighScore error:', e); }
};

export const getHighScores = async (limit = 5) => {
  if (!db) return [];
  try {
    const rows = await db.getAllAsync(
      'SELECT * FROM high_scores ORDER BY score DESC, played_at DESC LIMIT ?', [limit]
    );
    return rows;
  } catch (e) { return []; }
};
