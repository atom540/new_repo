import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UserRound, Biohazard, Swords, Copy, Check, ArrowLeft } from "lucide-react";

export default function Lobby({ onCreateRoom, onJoinRoom, waiting, needed, joined, roomCode, isHost, error }) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState("choose"); // choose | join
  const [codeInput, setCodeInput] = useState("");
  const [copied, setCopied] = useState(false);
  const pct = waiting != null && needed ? Math.min(100, Math.round((waiting / needed) * 100)) : 0;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable — silently ignore */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden border border-line bg-panel p-8 rounded-lg"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(90,209,255,0.10),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(166,255,63,0.10),transparent_45%)] pointer-events-none" />

      <div className="relative flex items-center justify-center gap-8 mb-8">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
          className="flex flex-col items-center gap-2"
        >
          <div className="w-20 h-20 rounded-full border-2 border-human flex items-center justify-center bg-human/10 shadow-[0_0_35px_-8px_#5ad1ff]">
            <UserRound size={36} className="text-human" />
          </div>
          <span className="font-mono text-[10px] tracking-[2px] text-human">HUMAN OPS</span>
        </motion.div>

        <motion.div
          animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.15, 1] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
          className="text-paper opacity-70"
        >
          <Swords size={30} />
        </motion.div>

        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut", delay: 0.3 }}
          className="flex flex-col items-center gap-2"
        >
          <div className="w-20 h-20 rounded-full border-2 border-alien flex items-center justify-center bg-alien/10 shadow-[0_0_35px_-8px_#a6ff3f]">
            <Biohazard size={36} className="text-alien" />
          </div>
          <span className="font-mono text-[10px] tracking-[2px] text-alien">ALIEN CELL</span>
        </motion.div>
      </div>

      {/* --- Already queued in a room: show code + progress --- */}
      {joined ? (
        <>
          <h3 className="relative font-mono text-[11px] tracking-[2px] text-inkdim uppercase mb-4 text-center">
            {isHost ? "Room created" : "Joined room"} — 6 Agents Required
          </h3>

          <div className="relative flex flex-col items-center gap-2 mb-6">
            <span className="font-mono text-[10px] tracking-[2px] text-inkdim uppercase">Room code</span>
            <button
              onClick={copyCode}
              className="group flex items-center gap-2 font-mono text-2xl tracking-[6px] px-5 py-2 rounded border border-line bg-panel2 text-paper hover:border-human transition-colors"
            >
              {roomCode}
              {copied ? <Check size={16} className="text-alien" /> : <Copy size={16} className="opacity-40 group-hover:opacity-80" />}
            </button>
            <span className="font-mono text-[10px] text-inkdim">Share this code — others click "Join Room" and enter it.</span>
          </div>

          <div className="relative max-w-xs mx-auto">
            <div className="flex justify-between font-mono text-[10px] text-inkdim mb-1">
              <span>AGENTS IN LOBBY</span>
              <span className="text-paper">{waiting ?? 1} / {needed}</span>
            </div>
            <div className="h-2 rounded-full bg-panel2 border border-line overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-human to-alien"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: "spring", stiffness: 80 }}
              />
            </div>
          </div>

          <p className="relative mt-4 font-mono text-xs text-inkdim text-center">
            Standing by — the 6th join auto-starts the incident.
          </p>
        </>
      ) : (
        <>
          <h3 className="relative font-mono text-[11px] tracking-[2px] text-inkdim uppercase mb-4 text-center">
            {mode === "choose" ? "Start or Join an Incident" : "Join with Room Code"}
          </h3>

          <div className="relative flex gap-3 items-center flex-wrap justify-center mb-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Callsign / name"
              maxLength={24}
              className="bg-panel2 text-paper border border-line rounded font-mono text-[13px] px-3 py-2.5 w-56 focus:outline-none focus:border-human focus:shadow-[0_0_0_3px_rgba(90,209,255,0.15)] transition-shadow"
            />
          </div>

          <AnimatePresence mode="wait">
            {mode === "choose" ? (
              <motion.div
                key="choose"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative flex gap-3 items-center flex-wrap justify-center mt-3"
              >
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onCreateRoom(name)}
                  className="font-mono text-[11px] tracking-[1.5px] uppercase px-5 py-[11px] rounded border border-human text-human bg-human/10 hover:bg-human/20 transition-colors shadow-[0_0_20px_-6px_#5ad1ff]"
                >
                  Create Room
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setMode("join")}
                  className="font-mono text-[11px] tracking-[1.5px] uppercase px-5 py-[11px] rounded border border-alien text-alien bg-alien/10 hover:bg-alien/20 transition-colors shadow-[0_0_20px_-6px_#a6ff3f]"
                >
                  Join Room
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="join"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative flex gap-3 items-center flex-wrap justify-center mt-3"
              >
                <button
                  onClick={() => setMode("choose")}
                  className="p-2.5 rounded border border-line text-inkdim hover:text-paper hover:border-paper/40 transition-colors"
                  aria-label="Back"
                >
                  <ArrowLeft size={16} />
                </button>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  maxLength={5}
                  className="bg-panel2 text-paper border border-line rounded font-mono text-[13px] tracking-[4px] px-3 py-2.5 w-32 text-center uppercase focus:outline-none focus:border-alien focus:shadow-[0_0_0_3px_rgba(166,255,63,0.15)] transition-shadow"
                />
                <motion.button
                  whileHover={{ scale: codeInput ? 1.04 : 1 }}
                  whileTap={{ scale: codeInput ? 0.97 : 1 }}
                  disabled={!codeInput}
                  onClick={() => onJoinRoom(name, codeInput)}
                  className="font-mono text-[11px] tracking-[1.5px] uppercase px-5 py-[11px] rounded border border-alien text-alien bg-alien/10 hover:bg-alien/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-[0_0_20px_-6px_#a6ff3f]"
                >
                  Join
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <p className="relative mt-4 font-mono text-xs text-blood text-center">{error}</p>
          )}
        </>
      )}
    </motion.div>
  );
}
