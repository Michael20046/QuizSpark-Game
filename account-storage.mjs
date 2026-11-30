/**
 * Account-owned browser storage.
 * Legacy unscoped keys are deliberately not read, migrated, or deleted.
 */
export function createAccountStorage(storage, getUserId) {
  function scopedKey(key) {
    const userId = typeof getUserId === "function" ? getUserId() : null;
    if (typeof userId !== "string" || !userId.trim()) return null;
    return `quizspark:account:${encodeURIComponent(userId)}:${String(key)}`;
  }

  return {
    get(key) {
      const fullKey = scopedKey(key);
      if (!fullKey) return null;
      try { return storage.getItem(fullKey); } catch { return null; }
    },
    set(key, value) {
      const fullKey = scopedKey(key);
      if (!fullKey) return false;
      try { storage.setItem(fullKey, String(value)); return true; } catch { return false; }
    },
    remove(key) {
      const fullKey = scopedKey(key);
      if (!fullKey) return false;
      try { storage.removeItem(fullKey); return true; } catch { return false; }
    },
    key(key) { return scopedKey(key); }
  };
}
