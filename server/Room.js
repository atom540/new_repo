const {
  createPlayers, matchmake, applyRoundResets,
  availableActions, resolvePairedActions,
} = require("./gameEngine");

const SIDE_SIZE = 3;
const TOTAL_ROUNDS = 3;
const ACTION_TIME_LIMIT_MS = 45_000;
const DISCUSSION_TIME_LIMIT_MS = 60_000;

let roomCounter = 1;

// Room codes: 5 chars, uppercase, digits — excludes 0/O/1/I/L to avoid
// callsign confusion when players read codes aloud or type them on mobile.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function generateCode() {
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

class Room {
  constructor(io, hostSocketId) {
    this.io = io;
    this.id = "room-" + roomCounter++;
    this.code = generateCode();
    this.hostSocketId = hostSocketId || null;
    this.players = [];
    this.phase = "lobby"; // lobby | active | discussion | finished
    this.round = 0;
    this.pairs = null;
    this.pendingActions = {};
    this.prevDead = [];
    this.actionTimer = null;
    this.nextRoundTimer = null;
    this.readySet = new Set();
    // playerId -> opponent playerId, only populated while phase === "active"
    // (and cleared the instant the round resolves) — this IS the access
    // control for 1v1 battle chat: "can chat until their battle is done".
    this.pairPartner = new Map();
  }

  get isFull() {
    return this.players.length >= SIDE_SIZE * 2;
  }

  addPlayer(socket, name) {
    this.players.push({
      _pendingSocket: socket, socketId: socket.id, name: name || `Agent-${this.players.length + 1}`,
      connected: true, seat: this.players.length + 1,
    });
  }

  fillRoster() {
    const engine = createPlayers(SIDE_SIZE);
    engine.forEach((p, i) => {
      const joined = this.players[i];
      p.socketId = joined.socketId;
      p.name = joined.name;
      p.connected = true;
    });
    this.players = engine;
    for (const p of this.players) {
      this.io.sockets.sockets.get(p.socketId)?.join(this.id);
    }
  }

  broadcast(event, payload) {
    this.io.to(this.id).emit(event, payload);
  }

  sendTo(playerId, event, payload) {
    const p = this.players.find(pl => pl.id === playerId);
    if (p && p.connected) this.io.to(p.socketId).emit(event, payload);
  }

  findBySocket(socketId) {
    return this.players.find(pl => pl.socketId === socketId);
  }

  publicState() {
    return {
      roomId: this.id,
      code: this.code,
      round: this.round,
      totalRounds: TOTAL_ROUNDS,
      phase: this.phase,
      seats: this.players.map(p => ({
        seat: p.seat,
        name: p.name,
        alive: p.alive,
        connected: p.connected,
      })),
    };
  }

  dossierFor(p) {
    return {
      seat: p.seat, team: p.team, role: p.role, alive: p.alive,
      ability1_used: p.ability1_used, ability2_used: p.ability2_used,
      frozen: p.frozen, shielded: p.shielded, silenced: p.silenced,
      stolen_abilities: (p.stolen_abilities || []).map((s) => s.label),
      score: p.score,
      known_roles: Object.fromEntries(
        Object.entries(p.known_roles).map(([oid, role]) => {
          const target = this.players.find(pl => String(pl.id) === String(oid));
          return [target ? target.seat : oid, role];
        })
      ),
    };
  }

  broadcastDossiers() {
    for (const p of this.players) this.sendTo(p.id, "dossier", this.dossierFor(p));
  }

  start() {
    this.fillRoster();
    this.phase = "active";
    this.broadcast("game_start", this.publicState());
    this.broadcastDossiers();
    this.startRound();
  }

  startRound() {
    clearTimeout(this.nextRoundTimer);
    this.readySet.clear();
    this.round += 1;
    this.pairs = matchmake(this.players);
    applyRoundResets(this.pairs);
    this.pendingActions = {};
    this.pairPartner.clear();

    for (const [h, a] of this.pairs) {
      this.pairPartner.set(h.id, a.id);
      this.pairPartner.set(a.id, h.id);
      for (const p of [h, a]) {
        this.pendingActions[p.id] = availableActions(p).length ? undefined : null;
      }
    }

    this.broadcast("round_start", {
      round: this.round,
      totalRounds: TOTAL_ROUNDS,
      timeLimitMs: ACTION_TIME_LIMIT_MS,
    });

    for (const [h, a] of this.pairs) {
      for (const [p, opp] of [[h, a], [a, h]]) {
        this.sendTo(p.id, "your_turn", {
          opponentSeat: opp.seat,
          opponentName: opp.name,
          frozen: p.frozen,
          forcedPass: this.pendingActions[p.id] === null,
          options: availableActions(p).map(([key, label]) => ({ key, label })),
        });
      }
    }

    this.broadcastDossiers();

    clearTimeout(this.actionTimer);
    this.actionTimer = setTimeout(() => this.resolveRound(true), ACTION_TIME_LIMIT_MS);
  }

  submitAction(socketId, actionKey) {
    const p = this.findBySocket(socketId);
    if (!p || this.phase !== "active" || !this.pairs) return;
    if (this.pendingActions[p.id] === null) return;
    const valid = availableActions(p).some(([key]) => key === actionKey) || actionKey === null;
    if (!valid) return;
    this.pendingActions[p.id] = actionKey;
    this.broadcast("action_locked", { seat: p.seat });
    if (this.allChoicesMade()) this.resolveRound(false);
  }

  allChoicesMade() {
    for (const [h, a] of this.pairs) {
      for (const p of [h, a]) {
        if (this.pendingActions[p.id] === undefined) return false;
      }
    }
    return true;
  }

  resolveRound(timedOut) {
    if (this.phase !== "active") return;
    clearTimeout(this.actionTimer);

    for (const [h, a] of this.pairs) {
      for (const p of [h, a]) {
        if (this.pendingActions[p.id] === undefined) {
          const opts = availableActions(p);
          this.pendingActions[p.id] = opts.length && Math.random() < 0.65
            ? opts[Math.floor(Math.random() * opts.length)][0]
            : null;
        }
      }
    }

    // Battle chat closes the instant the round resolves.
    this.pairPartner.clear();

    const { deaths, conversions, revives, log } = resolvePairedActions(this.pairs, this.prevDead, this.pendingActions);
    const revivedIds = new Set(revives.map(p => p.id));
    const trueDeaths = deaths.filter(p => !revivedIds.has(p.id));

    const publicLog = log.filter(l => !l.private).map(l => ({ tag: l.tag, text: l.text }));
    if (trueDeaths.length) {
      publicLog.push({ tag: "SYS", text: "Confirmed terminations: " + trueDeaths.map(p => "Seat " + p.seat).join(", ") });
    }
    if (revives.length) {
      publicLog.push({ tag: "REV", text: "Revived this round: " + revives.map(p => "Seat " + p.seat).join(", ") });
    }

    this.broadcast("round_result", { publicLog, timedOut });

    for (const p of this.players) {
      const mine = log.filter(l => l.private && l.private.includes(p.id)).map(l => ({ tag: l.tag, text: l.text }));
      if (mine.length) this.sendTo(p.id, "private_log", mine);
    }

    const discussionLines = [];
    for (const p of this.players) {
      if (p.alive && !p.silenced && p.role === "Inspector" && Object.keys(p.known_roles).length) {
        for (const [tid, role] of Object.entries(p.known_roles)) {
          const target = this.players.find(pl => String(pl.id) === String(tid));
          discussionLines.push(`Seat ${p.seat} reports: Seat ${target ? target.seat : tid} identified as ${role}.`);
        }
      }
    }

    this.prevDead = trueDeaths;
    this.pairs = null;
    this.phase = "discussion";
    this.broadcastDossiers();
    this.broadcast("discussion", {
      lines: discussionLines,
      publicState: this.publicState(),
      timeLimitMs: DISCUSSION_TIME_LIMIT_MS,
    });

    // Team-only chat opens for the recap window — tell each player which
    // teammates (by seat) they're now channeled with (teams can shift due
    // to Infect/Vaccine conversions, so this is recomputed every round).
    for (const p of this.players) {
      const mates = this.players.filter(pl => pl.team === p.team && pl.id !== p.id && pl.alive);
      this.sendTo(p.id, "team_chat_open", {
        team: p.team,
        teammates: mates.map(m => ({ seat: m.seat, name: m.name })),
      });
    }

    if (this.round >= TOTAL_ROUNDS) {
      this.finishGame();
    } else {
      this.nextRoundTimer = setTimeout(() => this.beginNextRound(), DISCUSSION_TIME_LIMIT_MS);
    }
  }

  // Majority of currently connected players marking ready ends discussion
  // early; otherwise it runs the full DISCUSSION_TIME_LIMIT_MS.
  playerReady(socketId) {
    const p = this.findBySocket(socketId);
    if (!p || this.phase !== "discussion") return;
    this.readySet.add(p.id);
    const connected = this.players.filter(pl => pl.connected).length;
    const needed = Math.floor(connected / 2) + 1;
    this.broadcast("ready_update", { readyCount: this.readySet.size, needed, connected });
    if (this.readySet.size >= needed) this.beginNextRound();
  }

  beginNextRound() {
    if (this.phase !== "discussion") return;
    clearTimeout(this.nextRoundTimer);
    this.phase = "active";
    this.startRound();
  }

  finishGame() {
    this.phase = "finished";
    for (const p of this.players) if (p.alive) p.score += 2;
    const humanScore = this.players.filter(p => p.team === "Human").reduce((s, p) => s + p.score, 0);
    const alienScore = this.players.filter(p => p.team === "Alien").reduce((s, p) => s + p.score, 0);
    const humanAlive = this.players.filter(p => p.team === "Human" && p.alive).length;
    const alienAlive = this.players.filter(p => p.team === "Alien" && p.alive).length;

    let winner, byScore = false;
    if (humanAlive !== alienAlive) winner = humanAlive > alienAlive ? "HUMANS" : "ALIENS";
    else if (humanScore !== alienScore) { winner = humanScore > alienScore ? "HUMANS" : "ALIENS"; byScore = true; }
    else winner = "TIE";

    this.broadcast("game_over", {
      winner, byScore, humanScore, alienScore, humanAlive, alienAlive,
      reveal: this.players.map(p => ({ seat: p.seat, name: p.name, team: p.team, role: p.role, alive: p.alive, score: p.score })),
    });
  }

  // ---- Chat: no public/global chat. Two scoped channels only. ----

  // 1) 1v1 battle chat — only while phase === "active" and only between the
  //    two players currently paired against each other this round.
  addBattleChat(socketId, text) {
    const p = this.findBySocket(socketId);
    if (!p || !text || !text.trim()) return;
    if (this.phase !== "active") return;
    const oppId = this.pairPartner.get(p.id);
    if (oppId === undefined) return; // no active battle (e.g. sat out a matchup)
    const msg = { seat: p.seat, name: p.name, text: String(text).slice(0, 300), ts: Date.now() };
    this.sendTo(p.id, "battle_chat", msg);
    this.sendTo(oppId, "battle_chat", msg);
  }

  // 2) Team recap chat — only while phase === "discussion", only visible to
  //    players currently on the same team (team can shift via conversions).
  addTeamChat(socketId, text) {
    const p = this.findBySocket(socketId);
    if (!p || !text || !text.trim()) return;
    if (this.phase !== "discussion") return;
    const msg = { seat: p.seat, name: p.name, text: String(text).slice(0, 300), ts: Date.now(), team: p.team };
    for (const pl of this.players) {
      if (pl.team === p.team) this.sendTo(pl.id, "team_chat", msg);
    }
  }

  handleDisconnect(socketId) {
    if (this.phase === "lobby") {
      // Game hasn't started — just free the seat so someone else can join.
      const before = this.players.length;
      this.players = this.players.filter(pl => pl.socketId !== socketId);
      if (this.players.length !== before && this.hostSocketId === socketId) {
        this.hostSocketId = this.players[0] ? this.players[0].socketId : null;
      }
      return;
    }
    const p = this.findBySocket(socketId);
    if (p) {
      p.connected = false;
      this.broadcast("public_state", this.publicState());
    } else {
      this.players = this.players.filter(pl => pl.socketId !== socketId);
    }
  }
}

module.exports = { Room, SIDE_SIZE, TOTAL_ROUNDS, generateCode };
