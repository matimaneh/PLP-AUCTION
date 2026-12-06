import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import { INITIAL_PLAYERS, INITIAL_TEAMS, DEFAULT_AUCTION_STATE } from '../data/defaultData';

const STORAGE_KEY = 'plp_s4_auction_state_v1';
const FIREBASE_CFG_KEY = 'plp_s4_firebase_cfg_v1';
const CHANNEL_NAME = 'plp_s4_auction_sync';

let dbInstance = null;

export function getSavedFirebaseConfig() {
  try {
    const raw = localStorage.getItem(FIREBASE_CFG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFirebaseConfig(configObj) {
  if (!configObj || !configObj.databaseURL) {
    localStorage.removeItem(FIREBASE_CFG_KEY);
    dbInstance = null;
    return false;
  }
  localStorage.setItem(FIREBASE_CFG_KEY, JSON.stringify(configObj));
  initFirebase(configObj);
  return true;
}

function initFirebase(cfg) {
  try {
    const app = getApps().length ? getApps()[0] : initializeApp(cfg);
    dbInstance = getDatabase(app);
    return dbInstance;
  } catch (err) {
    console.error('Firebase init error:', err);
    dbInstance = null;
    return null;
  }
}

export function createInitialStore() {
  return {
    teams: INITIAL_TEAMS,
    players: INITIAL_PLAYERS,
    auction: DEFAULT_AUCTION_STATE,
    updatedAt: Date.now(),
  };
}

export function loadLocalStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialStore();
  }
}

export function persistStore(nextState, broadcastChannel) {
  const payload = { ...nextState, updatedAt: Date.now() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('Local storage quota exceeded (try smaller player photos):', err);
  }

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(payload);
    } catch {}
  }

  if (dbInstance) {
    set(ref(dbInstance, 'plp_season4_auction'), payload).catch((err) =>
      console.error('Firebase sync write error:', err)
    );
  }

  return payload;
}

export function subscribeStore(onUpdate) {
  const savedCfg = getSavedFirebaseConfig();
  if (savedCfg && savedCfg.databaseURL && !dbInstance) {
    initFirebase(savedCfg);
  }

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(event.data));
        onUpdate(event.data);
      }
    };
  }

  const onStorage = (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onUpdate(JSON.parse(e.newValue));
      } catch {}
    }
  };
  window.addEventListener('storage', onStorage);

  let unsubscribeFirebase = null;
  if (dbInstance) {
    const auctionRef = ref(dbInstance, 'plp_season4_auction');
    unsubscribeFirebase = onValue(auctionRef, (snapshot) => {
      const remoteVal = snapshot.val();
      if (remoteVal && remoteVal.players && remoteVal.teams && remoteVal.auction) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteVal));
        onUpdate(remoteVal);
      } else {
        const local = loadLocalStore();
        set(auctionRef, local);
      }
    });
  }

  return {
    channel,
    isOnlineSync: Boolean(dbInstance),
    cleanup: () => {
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
      if (unsubscribeFirebase) unsubscribeFirebase();
    },
  };
}
