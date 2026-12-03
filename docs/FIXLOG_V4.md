# FIXLOG_V4.md — V4-A Owner Bug Fixes & Evidence

| Bug | Root Cause | Fix | Playwright Regression |
|---|---|---|---|
| A1: Save Name spam freezes game | Uncoalesced IndexedDB transactions + snapshot rotation on every click + no button disable | Coalesced `DurableStore.writeIDB` (1 in-flight + 1 pending), rate-limited snapshots (30s), idempotent `Save Name` buttons | `tests/e2e/v4a_owner_bugs.spec.js` (40x rapid clicks, heartbeat < 250ms) |
| A2: Open Mystery Egg fails on Game Over (especially after Save Name) | `GameOver.js` called undefined `cb.onMysteryReward` instead of `cb.onOpenEgg` | Wired `cb.onOpenEgg` with direct fallback & non-blocking inline Save Name | `tests/e2e/v4a_owner_bugs.spec.js` (Save Name -> Open Egg, 0 errors) |
| A3: Save Name & Leaderboard broken | Callback name mismatch (`onSaveName` vs `onSavePlayerName`) and passing entry `id` string to `setEntryPlayerName(entryObj)` | Unified `onSaveName` + `setEntryPlayerName` accepting object or ID string | `tests/e2e/v4a_owner_bugs.spec.js` (reload persistence verified) |
| A4: Settings has no Back button | Settings only had bottom `Close` button | Shared `ScreenHeader.js` with top-left Back button on Settings & Leaderboard | `tests/e2e/v4a_owner_bugs.spec.js` + `crawler_spam.spec.js` |
| A5: Character Select UI covers bottom of chick | Bottom `.chick-tray` overlapped full-viewport centered 3D camera | `CameraRig.setViewportOffsetY(0.24)` shifts 3D chick cleanly above tray | `tests/e2e/v4a_owner_bugs.spec.js` (`feetY < trayTop`) |
| A6: Sled absorb has no sound | `_tryAbsorbWithSled()` had no audio call | Layered `AudioEngine.playSledAbsorb()` + hay particles + `SFX_MAP` coverage test | `tests/e2e/v4a_owner_bugs.spec.js` + `tests/v4a_sfx_coverage.test.js` |
| A7: 20 km did not change backdrop + weather + region together | Weather changed on random timer; no per-region far backdrop | `signatureWeather` per region on boundary crossing + `RegionBackdrop.js` | `tests/e2e/v4a_owner_bugs.spec.js` (`meadow -> autumn` + weather + backdrop) |
