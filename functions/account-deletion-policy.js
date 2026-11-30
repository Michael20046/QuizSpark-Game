"use strict";

/**
 * Returns whether a Firebase auth_time is present and no more than
 * maxAgeSeconds old. Future timestamps are rejected to avoid clock/token
 * anomalies. This is a policy check, not a substitute for Firebase Auth.
 */
function hasRecentAuthentication(authTimeValue, nowSeconds, maxAgeSeconds = 300) {
  const authTime = Number(authTimeValue || 0);
  const now = Number(nowSeconds);
  const maxAge = Number(maxAgeSeconds);

  if (!Number.isFinite(authTime) || authTime <= 0) return false;
  if (!Number.isFinite(now) || now <= 0) return false;
  if (!Number.isFinite(maxAge) || maxAge < 0) return false;

  const ageSeconds = Math.floor(now) - authTime;
  return ageSeconds >= 0 && ageSeconds <= maxAge;
}

module.exports = { hasRecentAuthentication };
