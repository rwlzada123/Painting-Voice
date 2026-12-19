// accounts.js: painter profiles. Everything is saved in this browser only
// (localStorage). There are no passwords and nothing is sent anywhere.
//
// Layout in localStorage:
//   cb:profiles          the list of painters [{ id, name, avatar }]
//   cb:active            the id of the painter who is painting now
//   cb:<id>:<thing>      that painter's own saved things: colors, art, last-page, toured

const PROFILES_KEY = 'cb:profiles';
const ACTIVE_KEY = 'cb:active';

export const AVATARS = ['🦊', '🐼', '🐱', '🐶', '🦄', '🐸', '🐙', '🦋', '🌈', '🚀'];

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null || v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

// Returns false if the browser refused to save (for example, storage is full).
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('Could not save', key, err);
    return false;
  }
}

const userKey = (id, key) => `cb:${id}:${key}`;

// ---------- painters ----------

export function listProfiles() {
  return read(PROFILES_KEY, []);
}

export function getActive() {
  const id = localStorage.getItem(ACTIVE_KEY);
  return listProfiles().find((p) => p.id === id) || null;
}

export function setActive(id) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function createProfile(name, avatar, pref = null) {
  const profiles = listProfiles();
  const profile = {
    id: 'u' + Date.now().toString(36),
    name: name.trim().slice(0, 16) || 'Painter',
    avatar: avatar || AVATARS[0],
    pref, // the kind of picture they like most (Dolls, Animals, ...) or null
  };
  // The very first painter keeps whatever was saved before accounts existed.
  if (!profiles.length) adoptOldData(profile.id);
  profiles.push(profile);
  write(PROFILES_KEY, profiles);
  return profile;
}

export function deleteProfile(id) {
  write(PROFILES_KEY, listProfiles().filter((p) => p.id !== id));
  const prefix = `cb:${id}:`;
  const doomed = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(prefix)) doomed.push(k);
  }
  doomed.forEach((k) => localStorage.removeItem(k));
  if (localStorage.getItem(ACTIVE_KEY) === id) localStorage.removeItem(ACTIVE_KEY);
}

function adoptOldData(id) {
  const colors = localStorage.getItem('custom-colors');
  if (colors) {
    localStorage.setItem(userKey(id, 'colors'), colors);
    localStorage.removeItem('custom-colors');
  }
  const last = localStorage.getItem('last-page');
  if (last) {
    localStorage.setItem(userKey(id, 'last-page'), JSON.stringify(last));
    localStorage.removeItem('last-page');
  }
}

// ---------- the active painter's saved things ----------

export function userGet(key, fallback) {
  const id = localStorage.getItem(ACTIVE_KEY);
  return id ? read(userKey(id, key), fallback) : fallback;
}

export function userSet(key, value) {
  const id = localStorage.getItem(ACTIVE_KEY);
  return id ? write(userKey(id, key), value) : false;
}