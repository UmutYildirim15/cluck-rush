/**
 * Conflict-free Cloud Save Merge (V3-E Section 6.3).
 * Commutative & idempotent:
 * - Wallet ledger entries merged by unique id
 * - Unlocks (skins, gear, regions, achievements) merged by set union
 * - Best stats use Math.max; rank uses Math.max
 */
export function mergeCloudSaves(local, remote) {
  if (!remote) return structuredClone(local);
  if (!local) return structuredClone(remote);

  const union = (a = [], b = []) => Array.from(new Set([...a, ...b])).sort();

  const mergedGearUnlocked = {};
  for (const slot of ['wings', 'magnet', 'boots', 'sled']) {
    mergedGearUnlocked[slot] = union(local.gear?.unlocked?.[slot], remote.gear?.unlocked?.[slot]);
  }

  // Append-only wallet ledger merge by id (if present), otherwise max goldenEggs
  const ledgerMap = new Map();
  for (const tx of [...(local.wallet?.ledger || []), ...(remote.wallet?.ledger || [])]) {
    if (tx && tx.id) ledgerMap.set(tx.id, tx);
  }
  const mergedLedger = Array.from(ledgerMap.values()).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const ledgerBalance =
    mergedLedger.length > 0
      ? Math.max(
          0,
          mergedLedger.reduce((sum, tx) => sum + (tx.delta || 0), 0)
        )
      : Math.max(local.wallet?.goldenEggs || 0, remote.wallet?.goldenEggs || 0);

  return {
    ...local,
    rank: Math.max(local.rank || 1, remote.rank || 1),
    wallet: {
      ...local.wallet,
      goldenEggs: ledgerBalance,
      sledCharges: Math.max(local.wallet?.sledCharges || 0, remote.wallet?.sledCharges || 0),
      mysteryEggsVault: Math.max(
        local.wallet?.mysteryEggsVault || 0,
        remote.wallet?.mysteryEggsVault || 0
      ),
      ledger: mergedLedger,
    },
    stats: {
      ...local.stats,
      bestScore: Math.max(local.stats?.bestScore || 0, remote.stats?.bestScore || 0),
      bestCombo: Math.max(local.stats?.bestCombo || 1, remote.stats?.bestCombo || 1),
      totalRuns: Math.max(local.stats?.totalRuns || 0, remote.stats?.totalRuns || 0),
      totalDistance: Math.max(local.stats?.totalDistance || 0, remote.stats?.totalDistance || 0),
      totalFeathers: Math.max(local.stats?.totalFeathers || 0, remote.stats?.totalFeathers || 0),
    },
    skins: {
      ...local.skins,
      unlocked: union(local.skins?.unlocked, remote.skins?.unlocked),
    },
    gear: {
      ...local.gear,
      unlocked: mergedGearUnlocked,
    },
    emotes: {
      ...local.emotes,
      unlocked: union(local.emotes?.unlocked, remote.emotes?.unlocked),
    },
    regions: {
      ...local.regions,
      discovered: union(local.regions?.discovered, remote.regions?.discovered),
    },
    achievements: {
      unlocked: union(local.achievements?.unlocked, remote.achievements?.unlocked),
    },
  };
}
