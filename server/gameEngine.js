/* =========================================================================
   CONTAINMENT PROTOCOL — GAME ENGINE
   Pure logic — no sockets, no I/O — unit testable and reused by Room.
   ========================================================================= */

const HUMAN_ROLE_POOL = ["Inspector", "Shooter", "Doctor"];
const ALIEN_ROLE_POOL = ["Zombie", "Killer", "Thief"];

const ROLE_ABILITIES = {
  Inspector: [["ability1", "Investigate"], ["ability2", "Freeze"]],
  Shooter:   [["ability1", "Shoot"],       ["ability2", "Shield"]],
  Doctor:    [["ability1", "Vaccinate"],   ["ability2", "Medical Kit"]],
  Zombie:    [["ability1", "Infect"]],
  Killer:    [["ability1", "Kill"],        ["ability2", "Double Strike"]],
  Thief:     [["ability1", "Identity Theft"]],
};

function makePlayer(id, team, role) {
  return {
    id, team, role, alive: true,
    ability1_used: false, ability2_used: false,
    opponents_faced: new Set(),
    frozen: false, pending_freeze: false,
    shielded: false, silenced: false,
    // stolen_abilities: array of REAL usable one-shot abilities copied from
    // a past opponent's full kit: { role, key, label, uiKey }. `role`+`key`
    // say which role/ability slot to resolve each one as; `uiKey` is the
    // unique action key the client sends back to use it.
    stolen_abilities: [],
    score: 0,
    known_roles: {}, // otherId -> role (private intel this player has gathered)
    _converted: false,
    // --- filled in by the room manager, not the engine ---
    socketId: null,
    name: null,
    connected: false,
  };
}

// n = players per side. Roles distributed as evenly as possible.
function createPlayers(n) {
  const players = [];
  let pid = 1;
  for (let i = 0; i < n; i++) players.push(makePlayer(pid++, "Human", HUMAN_ROLE_POOL[i % 3]));
  for (let i = 0; i < n; i++) players.push(makePlayer(pid++, "Alien", ALIEN_ROLE_POOL[i % 3]));
  return shuffle(players).map((p, idx) => { p.seat = idx + 1; return p; });
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function matchmake(players) {
  const humans = shuffle(players.filter(p => p.team === "Human" && p.alive));
  const aliens = shuffle(players.filter(p => p.team === "Alien" && p.alive));
  const usedAliens = new Set();
  const pairs = [];
  for (const h of humans) {
    let candidates = aliens.filter(a => !h.opponents_faced.has(a.id) && !usedAliens.has(a.id));
    if (candidates.length === 0) candidates = aliens.filter(a => !usedAliens.has(a.id));
    if (candidates.length === 0) continue;
    const opp = candidates[Math.floor(Math.random() * candidates.length)];
    pairs.push([h, opp]);
    usedAliens.add(opp.id);
    h.opponents_faced.add(opp.id);
    opp.opponents_faced.add(h.id);
  }
  return pairs;
}

function resetForConversion(p) {
  p.known_roles = {};
  p.stolen_abilities = [];
  p.ability1_used = false;
  p.ability2_used = false;
  p.silenced = false;
  p.shielded = false;
}

function L(tag, text, opts = {}) {
  return { tag, text, private: opts.private || null };
}

function applyRoundResets(pairs) {
  for (const [h, a] of pairs) {
    for (const p of [h, a]) {
      p.frozen = p.pending_freeze;
      p.pending_freeze = false;
      p.shielded = false;
      p.silenced = false;
    }
  }
}

// Normal role abilities still owned by this player (not yet used), plus any
// banked stolen abilities (each usable exactly once).
function availableActions(p) {
  if (p.frozen) return [];
  const all = ROLE_ABILITIES[p.role] || [];
  const opts = all.filter(([key]) => !p[key + "_used"]);
  for (const s of p.stolen_abilities || []) {
    opts.push([s.uiKey, `${s.label} (stolen)`]);
  }
  return opts;
}

// Does this player's chosen action key resolve to `roleName`'s `abilityKey`?
// Matches either their own role, or one specific banked stolen ability of
// that exact role+key. Returns null if no match, else { stolen, stolenIndex }.
function actionMatches(p, actions, roleName, abilityKey) {
  const chosen = actions[p.id];
  if (chosen === undefined || chosen === null) return null;
  if (chosen === abilityKey && p.role === roleName) return { stolen: false };
  const stolenIndex = (p.stolen_abilities || []).findIndex(
    (s) => s.uiKey === chosen && s.role === roleName && s.key === abilityKey
  );
  if (stolenIndex !== -1) return { stolen: true, stolenIndex };
  return null;
}

function consumeAbility(p, abilityKey, matchInfo) {
  if (matchInfo.stolen) p.stolen_abilities.splice(matchInfo.stolenIndex, 1);
  else p[abilityKey + "_used"] = true;
}

// actions: {playerId: 'ability1' | 'ability2' | 'stolen' | null}
function resolvePairedActions(pairs, prevDead, actions) {
  const deaths = [];
  const conversions = [];
  const revives = [];
  const log = [];

  // Step 1: Freeze (Inspector ability2)
  for (const [h, a] of pairs) {
    for (const [insp, opp] of [[h, a], [a, h]]) {
      const m = actionMatches(insp, actions, "Inspector", "ability2");
      if (m) {
        consumeAbility(insp, "ability2", m);
        opp.pending_freeze = true;
        log.push(L("FRZ", `Seat ${insp.seat} freezes Seat ${opp.seat} for next round.`, { private: [insp.id, opp.id] }));
      }
    }
  }

  // Step 2: Steal (Thief ability1) — copies the target's FULL ability kit
  // (both abilities, each usable once). Cannot steal from a Doctor.
  for (const [h, a] of pairs) {
    for (const [thief, opp] of [[h, a], [a, h]]) {
      if (thief.role === "Thief" && actions[thief.id] === "ability1") {
        thief.ability1_used = true;
        if (opp.role === "Doctor") {
          log.push(L("STL", `Your Identity Theft attempt on Seat ${opp.seat} fails — Doctors can't be copied.`, { private: [thief.id] }));
        } else if (thief.stolen_abilities && thief.stolen_abilities.length) {
          log.push(L("STL", `You already hold stolen abilities — nothing gained from Seat ${opp.seat}.`, { private: [thief.id] }));
        } else {
          const pool = ROLE_ABILITIES[opp.role] || [];
          if (pool.length) {
            thief.stolen_abilities = pool.map(([key, label], i) => ({
              role: opp.role, key, label, uiKey: `stolen${i}`,
            }));
            const names = thief.stolen_abilities.map((s) => `"${s.label}"`).join(" and ");
            log.push(L("STL", `You steal Seat ${opp.seat}'s (${opp.role}) full kit — ${names}, each usable once.`, { private: [thief.id] }));
          }
        }
      }
    }
  }

  // Step 3: Shield (Shooter ability2)
  for (const [h, a] of pairs) {
    for (const shooter of [h, a]) {
      const m = actionMatches(shooter, actions, "Shooter", "ability2");
      if (m) {
        consumeAbility(shooter, "ability2", m);
        shooter.shielded = true;
        log.push(L("SHLD", `You raise a shield this round.`, { private: [shooter.id] }));
      }
    }
  }

  // Step 4: Investigate (Inspector ability1)
  for (const [h, a] of pairs) {
    for (const [insp, opp] of [[h, a], [a, h]]) {
      const m = actionMatches(insp, actions, "Inspector", "ability1");
      if (m) {
        consumeAbility(insp, "ability1", m);
        insp.known_roles[opp.id] = opp.role;
        insp.score += 1;
        log.push(L("INV", `You investigate Seat ${opp.seat} -> role identified: ${opp.role}.`, { private: [insp.id] }));
      }
    }
  }

  // Step 5: Shoot (Shooter ability1)
  for (const [h, a] of pairs) {
    for (const [shooter, opp] of [[h, a], [a, h]]) {
      const m = actionMatches(shooter, actions, "Shooter", "ability1");
      if (m) {
        consumeAbility(shooter, "ability1", m);
        if (opp.role === "Zombie") {
          log.push(L("SHOT", `You shoot Seat ${opp.seat} -> no effect.`, { private: [shooter.id] }));
        } else if (!opp.shielded) {
          deaths.push(opp);
          log.push(L("SHOT", `Seat ${shooter.seat} shoots Seat ${opp.seat} -> killed.`));
        } else {
          log.push(L("SHOT", `You shoot Seat ${opp.seat} -> blocked by a shield.`, { private: [shooter.id] }));
        }
      }
    }
  }

  // Step 6: Kill / Double Strike (Killer)
  for (const [h, a] of pairs) {
    for (const [killer, opp] of [[h, a], [a, h]]) {
      const m1 = actionMatches(killer, actions, "Killer", "ability1");
      const m2 = actionMatches(killer, actions, "Killer", "ability2");
      const m = m1 || m2;
      if (m) {
        let mode;
        if (m1) { consumeAbility(killer, "ability1", m1); mode = "kill"; }
        else { consumeAbility(killer, "ability2", m2); mode = Math.random() < 0.5 ? "kill" : "silence"; }
        if (mode === "silence") {
          opp.silenced = true;
          log.push(L("SIL", `You silence Seat ${opp.seat} (no info sharing this round).`, { private: [killer.id] }));
        } else if (!opp.shielded) {
          deaths.push(opp);
          log.push(L("KILL", `Seat ${killer.seat} kills Seat ${opp.seat}.`));
        } else {
          log.push(L("KILL", `You attack Seat ${opp.seat} -> blocked by a shield.`, { private: [killer.id] }));
        }
      }
    }
  }

  // Step 7: Infect (Zombie ability1)
  for (const [h, a] of pairs) {
    for (const [zombie, opp] of [[h, a], [a, h]]) {
      const m = actionMatches(zombie, actions, "Zombie", "ability1");
      if (m) {
        consumeAbility(zombie, "ability1", m);
        if (opp.role === "Doctor") {
          log.push(L("INF", `You try to infect Seat ${opp.seat} -> fails.`, { private: [zombie.id] }));
        } else if (opp.shielded) {
          log.push(L("INF", `You try to infect Seat ${opp.seat} -> blocked by a shield.`, { private: [zombie.id] }));
        } else if (!deaths.includes(opp)) {
          conversions.push({ p: opp, team: "Alien", role: "Zombie" });
          log.push(L("INF", `Seat ${opp.seat}'s allegiance has shifted.`));
        }
      }
    }
  }

  // Step 8: Vaccine (Doctor ability1)
  for (const [h, a] of pairs) {
    for (const [doctor, opp] of [[h, a], [a, h]]) {
      const m = actionMatches(doctor, actions, "Doctor", "ability1");
      if (m) {
        consumeAbility(doctor, "ability1", m);
        if (opp.role === "Zombie" && !deaths.includes(opp)) {
          const newRole = Math.random() < 0.5 ? "Inspector" : "Shooter";
          conversions.push({ p: opp, team: "Human", role: newRole });
          log.push(L("VAX", `Seat ${opp.seat}'s allegiance has shifted.`));
        } else {
          log.push(L("VAX", `Your vaccine has no valid target.`, { private: [doctor.id] }));
        }
      }
    }
  }

  // Step 9: Medical Kit revive (Doctor ability2)
  for (const [h, a] of pairs) {
    for (const doctor of [h, a]) {
      const m = actionMatches(doctor, actions, "Doctor", "ability2");
      if (m) {
        consumeAbility(doctor, "ability2", m);
        const candidates = prevDead.filter(p => p.team === "Human");
        if (candidates.length > 0) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          revives.push(target);
          log.push(L("REV", `Seat ${target.seat} has been revived.`));
        } else {
          log.push(L("REV", `Your Medical Kit has no valid target.`, { private: [doctor.id] }));
        }
      }
    }
  }

  const deathSet = new Set(deaths);
  for (const p of deathSet) if (!revives.includes(p)) p.alive = false;
  for (const p of revives) p.alive = true;
  for (const { p, team, role } of conversions) {
    if (p.alive) {
      p.team = team; p.role = role; p._converted = true;
      resetForConversion(p);
    }
  }

  return { deaths: [...deathSet], conversions, revives, log };
}

module.exports = {
  HUMAN_ROLE_POOL, ALIEN_ROLE_POOL, ROLE_ABILITIES,
  makePlayer, createPlayers, shuffle, matchmake,
  applyRoundResets, availableActions, resolvePairedActions, L,
};
