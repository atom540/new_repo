import { useEffect, useRef, useState } from "react";
import { socket } from "./lib/socket";
import Scanlines from "./components/Scanlines";
import Header from "./components/Header";
import Lobby from "./components/Lobby";
import Dossier from "./components/Dossier";
import SeatsGrid from "./components/SeatsGrid";
import Pairing from "./components/Pairing";
import IncidentLog from "./components/IncidentLog";
import Discussion from "./components/Discussion";
import Results from "./components/Results";

export default function App() {
  const [needed, setNeeded] = useState(6);
  const [waiting, setWaiting] = useState(null);
  const [joined, setJoined] = useState(false);
  const [roomCode, setRoomCode] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [roomError, setRoomError] = useState("");

  const [phase, setPhase] = useState("lobby");
  const [round, setRound] = useState(0);
  const [totalRounds, setTotalRounds] = useState(3);
  const [seats, setSeats] = useState([]);
  const [dossier, setDossier] = useState(null);

  const [pairing, setPairing] = useState(null);
  const [chosenAction, setChosenAction] = useState(undefined);
  const [timeLimitMs, setTimeLimitMs] = useState(45000);
  const [battleMessages, setBattleMessages] = useState([]);

  const [log, setLog] = useState([]);

  const [discussionLines, setDiscussionLines] = useState([]);
  const [discussionTimeLimitMs, setDiscussionTimeLimitMs] = useState(60000);
  const [teamInfo, setTeamInfo] = useState(null);
  const [teamMessages, setTeamMessages] = useState([]);
  const [readyStatus, setReadyStatus] = useState("");
  const [readyDisabled, setReadyDisabled] = useState(false);

  const [results, setResults] = useState(null);

  const pairingRef = useRef(null);
  useEffect(() => { pairingRef.current = pairing; }, [pairing]);

  useEffect(() => {
    const onHello = ({ needed }) => setNeeded(needed);
    const onQueueUpdate = ({ waiting, needed }) => { setWaiting(waiting); setNeeded(needed); };

    const onRoomJoined = ({ code, isHost, waiting, needed }) => {
      setRoomCode(code);
      setIsHost(isHost);
      setJoined(true);
      setWaiting(waiting);
      setNeeded(needed);
      setRoomError("");
    };
    const onRoomError = ({ message }) => setRoomError(message || "Couldn't join that room.");

    const onGameStart = (publicState) => {
      setPhase("active");
      setSeats(publicState.seats);
    };

    const onDossier = (d) => setDossier(d);
    const onPublicState = (state) => setSeats(state.seats);

    const onRoundStart = ({ round, totalRounds, timeLimitMs }) => {
      setRound(round);
      setTotalRounds(totalRounds);
      setTimeLimitMs(timeLimitMs);
      setPhase("active");
      setLog((l) => [...l, { type: "sep", round }]);
      setChosenAction(undefined);
      setBattleMessages([]);
      setPairing(null);
    };

    const onYourTurn = ({ opponentSeat, opponentName, forcedPass, options, frozen }) => {
      setPairing({ opponentSeat, opponentName, forcedPass, options, frozen });
      setChosenAction(forcedPass ? null : undefined);
    };

    const onActionLocked = ({ seat }) => {
      if (pairingRef.current && seat === pairingRef.current.opponentSeat) {
        setLog((l) => [...l, { tag: "SYS", text: `Seat ${seat} has locked in an action.` }]);
      }
    };

    const onRoundResult = ({ publicLog }) => {
      setLog((l) => [...l, ...publicLog.map((e) => ({ tag: e.tag, text: e.text }))]);
    };

    const onPrivateLog = (lines) => {
      setLog((l) => [...l, ...lines.map((e) => ({ tag: e.tag, text: "(private) " + e.text }))]);
    };

    const onDiscussion = ({ lines, publicState, timeLimitMs }) => {
      setPhase("discussion");
      setSeats(publicState.seats);
      setDiscussionLines(lines);
      setDiscussionTimeLimitMs(timeLimitMs || 60000);
      setPairing(null);
      setReadyStatus("");
      setReadyDisabled(false);
    };

    const onTeamChatOpen = (info) => {
      setTeamInfo(info);
      setTeamMessages([]);
    };

    const onBattleChat = (msg) => setBattleMessages((m) => [...m, msg]);
    const onTeamChat = (msg) => setTeamMessages((m) => [...m, msg]);

    const onReadyUpdate = ({ readyCount, needed }) => setReadyStatus(`${readyCount}/${needed} ready (majority ends discussion early)`);

    const onGameOver = (data) => {
      setPhase("finished");
      setResults(data);
    };

    socket.on("hello", onHello);
    socket.on("queue_update", onQueueUpdate);
    socket.on("room_joined", onRoomJoined);
    socket.on("room_error", onRoomError);
    socket.on("game_start", onGameStart);
    socket.on("dossier", onDossier);
    socket.on("public_state", onPublicState);
    socket.on("round_start", onRoundStart);
    socket.on("your_turn", onYourTurn);
    socket.on("action_locked", onActionLocked);
    socket.on("round_result", onRoundResult);
    socket.on("private_log", onPrivateLog);
    socket.on("discussion", onDiscussion);
    socket.on("team_chat_open", onTeamChatOpen);
    socket.on("battle_chat", onBattleChat);
    socket.on("team_chat", onTeamChat);
    socket.on("ready_update", onReadyUpdate);
    socket.on("game_over", onGameOver);

    return () => {
      socket.off("hello", onHello);
      socket.off("queue_update", onQueueUpdate);
      socket.off("room_joined", onRoomJoined);
      socket.off("room_error", onRoomError);
      socket.off("game_start", onGameStart);
      socket.off("dossier", onDossier);
      socket.off("public_state", onPublicState);
      socket.off("round_start", onRoundStart);
      socket.off("your_turn", onYourTurn);
      socket.off("action_locked", onActionLocked);
      socket.off("round_result", onRoundResult);
      socket.off("private_log", onPrivateLog);
      socket.off("discussion", onDiscussion);
      socket.off("team_chat_open", onTeamChatOpen);
      socket.off("battle_chat", onBattleChat);
      socket.off("team_chat", onTeamChat);
      socket.off("ready_update", onReadyUpdate);
      socket.off("game_over", onGameOver);
    };
  }, []);

  const onCreateRoom = (name) => {
    setRoomError("");
    socket.emit("create_room", { name });
  };

  const onJoinRoom = (name, code) => {
    setRoomError("");
    socket.emit("join_room", { name, code });
  };

  const onChoose = (key) => {
    setChosenAction(key);
    socket.emit("submit_action", { actionKey: key });
  };

  const onSendBattle = (text) => socket.emit("battle_chat", { text });
  const onSendTeam = (text) => socket.emit("team_chat", { text });
  const onReady = () => {
    socket.emit("ready_next_round");
    setReadyDisabled(true);
  };

  return (
    <div className="max-w-[1100px] mx-auto px-5 pt-5 pb-16 min-h-screen">
      <Scanlines />
      <Header round={round} totalRounds={totalRounds} phase={phase} />

      {phase === "lobby" && (
        <Lobby
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
          waiting={waiting}
          needed={needed}
          joined={joined}
          roomCode={roomCode}
          isHost={isHost}
          error={roomError}
        />
      )}

      {phase !== "lobby" && (
        <>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Dossier dossier={dossier} seats={seats} />
              {phase === "active" && pairing && (
                <Pairing
                  round={round}
                  opponentSeat={pairing.opponentSeat}
                  opponentName={pairing.opponentName}
                  options={pairing.options}
                  frozen={pairing.frozen}
                  forcedPass={pairing.forcedPass}
                  chosenAction={chosenAction}
                  onChoose={onChoose}
                  timeLimitMs={timeLimitMs}
                  battleMessages={battleMessages}
                  onSendBattle={onSendBattle}
                />
              )}
              {phase === "discussion" && (
                <Discussion
                  lines={discussionLines}
                  teamInfo={teamInfo}
                  teamMessages={teamMessages}
                  onSendTeam={onSendTeam}
                  onReady={onReady}
                  readyStatus={readyStatus}
                  readyDisabled={readyDisabled}
                  seats={seats}
                  timeLimitMs={discussionTimeLimitMs}
                  round={round}
                />
              )}
            </div>
            <div>
              <SeatsGrid seats={seats} mySeat={dossier?.seat} />
              <IncidentLog entries={log} seats={seats} />
            </div>
          </div>

          {phase === "finished" && <Results data={results} />}
        </>
      )}

      <div className="mt-3 font-mono text-[10px] tracking-wide text-inkdim border border-line bg-panel/60 rounded-md px-3 py-2">
        Roles: Human — Inspector (Investigate / Freeze), Shooter (Shoot / Shield), Doctor (Vaccine /
        Medical Kit revive). Alien — Zombie (Infect, immune to Shoot), Killer (Kill / Double Strike),
        Thief (Identity Theft — steals the target's <b className="text-alien-light">full kit, both abilities</b>,
        each usable once; fails outright against Doctors). Resolution order: Freeze → Steal → Shield →
        Investigate → Shoot → Kill → Infect → Vaccine → Revive.
      </div>
    </div>
  );
}
