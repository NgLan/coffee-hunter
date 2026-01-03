// Simple local storage wrapper to act like a tiny frontend "DB"
// Provides helpers for favorites and generic get/set with error handling.
// Adds optional IndexedDB backup via `localforage` when available.
const safeParse = (str, fallback) => {
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
};

// Prefer a global `localforage` (window.localforage) if the app includes it
// via npm or a CDN script. Avoid dynamic import to prevent Vite resolution
// errors when the package is not installed in the project.
let localForage = typeof window !== 'undefined' && window.localforage ? window.localforage : null;

export const getItem = (key, fallback = null) => {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return fallback;
    return safeParse(v, fallback);
  } catch (e) {
    console.error('localDB.getItem error', key, e);
    return fallback;
  }
};

export const setItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('localDB.setItem error', key, e);
  }
  // Fire-and-forget async backup to localForage if available
  if (localForage) {
    try {
      localForage.setItem(key, value).catch((err) => {
        console.warn('localforage setItem fallback failed', key, err);
      });
    } catch (e) {
      // ignore
    }
  }
  return true;
};

// Async variants that prefer IndexedDB when available
export const getItemAsync = async (key, fallback = null) => {
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return safeParse(v, fallback);
  } catch (e) {
    // fallthrough to localforage
  }

  if (localForage) {
    try {
      const val = await localForage.getItem(key);
      if (val !== null && val !== undefined) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
        return val;
      }
    } catch (e) {
      console.warn('localforage getItem failed', key, e);
    }
  }
  return fallback;
};

export const FAVORITES_GLOBAL_KEY = 'favorites_data';

export const getFavoritesForUser = (userId) => {
  if (!userId) return [];
  const key = `favorites_${userId}`;
  // Primary: read dedicated favorites key
  const arr = getItem(key, null);
  if (Array.isArray(arr)) return arr;

  // Fallback: try to read persisted `mockUsers` and a `favorites` field per user
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('mockUsers') : null;
    if (raw) {
      const parsed = safeParse(raw, null);
      if (Array.isArray(parsed)) {
        const u = parsed.find((x) => Number(x?.id) === Number(userId));
        if (u && Array.isArray(u.favorites)) return u.favorites;
      }
    }
  } catch (e) {
    // ignore and fall back to empty
  }

  return [];
};

export const setFavoritesForUser = (userId, arr) => {
  if (!userId) return false;
  const key = `favorites_${userId}`;
  setItem(key, Array.isArray(arr) ? arr : []);
  // also update global index
  try {
    const global = getItem(FAVORITES_GLOBAL_KEY, []);
    const filtered = Array.isArray(global) ? global.filter(g => Number(g.user_id) !== Number(userId)) : [];
    const myEntries = (Array.isArray(arr) ? arr : []).map(sid => ({ user_id: userId, store_id: sid }));
    setItem(FAVORITES_GLOBAL_KEY, [...myEntries, ...filtered]);
    // also store to localforage (async)
    if (localForage) {
      localForage.setItem(FAVORITES_GLOBAL_KEY, [...myEntries, ...filtered]).catch(() => {});
    }
    
    // Persist favorites into mockUsers (so favorites survive refresh and are available
    // when code reads `mockUsers` as the single source of truth)
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('mockUsers') : null;
      let parsed = Array.isArray(raw) ? safeParse(raw, []) : [];
      if (!Array.isArray(parsed)) parsed = [];

      const idx = parsed.findIndex(u => Number(u?.id) === Number(userId));
      const favArray = Array.isArray(arr) ? arr : [];

      if (idx >= 0) {
        // replace favorites for existing user
        parsed[idx] = { ...parsed[idx], favorites: favArray };
      } else {
        // if no existing user, try to append a minimal record so tests can read it
        parsed.push({ id: userId, favorites: favArray });
      }

      try { localStorage.setItem('mockUsers', JSON.stringify(parsed)); } catch(e) {}
    } catch (e) {
      // non-fatal
    }
  } catch (e) {
    // non-fatal
  }
  return true;
};

export const getGlobalFavorites = () => {
  return getItem(FAVORITES_GLOBAL_KEY, []);
};

export default {
  getItem,
  getItemAsync,
  setItem,
  getFavoritesForUser,
  setFavoritesForUser,
  getGlobalFavorites,
};
