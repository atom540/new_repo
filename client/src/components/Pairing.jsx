import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Swords, Send, Snowflake } from "lucide-react";
import { abilityIcon } from "../lib/theme";
import TimerRing from "./TimerRing";

export default function Pairing({
  round, opponentSeat, opponentName, options, frozen, forcedPass,
  chosenAction, onChoose, timeLimitMs, battleMessages, onSendBattle,
}) {
  const total = Math.ceil((timeLimitMs || 1) / 1000);
  const [remaining, setRemaining] = useState(total);
  const [chatText, setChatText] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    setRemaining(Math.ceil((timeLimitMs || 0) / 1000));
    const iv = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(iv);
  }, [round, timeLimitMs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [battleMessages]);

  const send = () => {
    const t = chatText.trim();
    if (!t) return;
    onSendBattle(t);
    setChatText("");
  };

  return (
    <div className="border border-line bg-panel p-4 mb-4 rounded-lg">
      <h3 className="font-mono text-[11px] tracking-[2px] text-inkdim uppercase mb-3">Your Matchup</h3>
      <div className="border border-line bg-panel2 rounded-md p-4">
        <div className="flex items-center gap-3">
          <TimerRing pct={remaining / total} remaining={remaining} color="#ffbd5c" />
          <div className="flex-1">
            <div className="font-mono text-xs text-paper">
              {opponentSeat
                ? `Matched against ${opponentName || "Seat " + opponentSeat}`
                : "Waiting for round…"}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="h-px flex-1 bg-line" />
              <Swords size={13} className="text-inkdim" />
              <div className="h-px flex-1 bg-line" />
            </div>
          </div>
        </div>

        {frozen ? (
          <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-amber">
            <Snowflake size={14} /> FROZEN — forced pass this round
          </div>
        ) : forcedPass ? (
          <div className="mt-3 font-mono text-[11px] text-inkdim">No abilities remaining — forced pass</div>
        ) : (
          <div className="flex gap-2 flex-wrap mt-3">
            {options.map((opt) => {
              const Icon = abilityIcon(opt.label);
              const active = chosenAction === opt.key;
              return (
                <motion.button
                  key={opt.key}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onChoose(opt.key)}
                  className={
                    "flex items-center gap-1.5 font-mono text-[11px] tracking-wide px-3.5 py-2 rounded border transition-all " +
                    (active
                      ? "border-human text-human bg-human/15 shadow-[0_0_16px_-4px_#5ad1ff]"
                      : "border-line text-ink bg-void hover:border-human/50")
                  }
                >
                  <Icon size={14} /> {opt.label}
                </motion.button>
              );
            })}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onChoose(null)}
              className={
                "font-mono text-[11px] tracking-wide px-3.5 py-2 rounded border transition-all " +
                (chosenAction === null
                  ? "border-human text-human bg-human/15"
                  : "border-line text-ink bg-void hover:border-human/50")
              }
            >
              Pass
            </motion.button>
          </div>
        )}
      </div>

      {opponentSeat && (
        <div className="mt-3 border border-line bg-void rounded-md overflow-hidden">
          <div className="font-mono text-[10px] tracking-[2px] text-inkdim px-3 py-1.5 border-b border-line bg-panel2">
            DIRECT LINE — {(opponentName || "SEAT " + opponentSeat).toUpperCase()} <span className="text-inkdim/60">(closes when round resolves)</span>
          </div>
          <div className="h-28 overflow-y-auto px-3 py-2 font-mono text-[11px] space-y-1">
            {battleMessages.length === 0 && (
              <div className="text-inkdim italic">// channel open, nothing sent yet_</div>
            )}
            {battleMessages.map((m, i) => (
              <div key={i}>
                <b className="text-human-light">{m.name}:</b> <span className="text-ink">{m.text}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="flex border-t border-line">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Message your opponent…"
              maxLength={300}
              className="flex-1 bg-panel2 text-paper font-mono text-[12px] px-3 py-2 focus:outline-none"
            />
            <button onClick={send} className="flex items-center gap-1 text-human font-mono text-xs px-4 hover:bg-panel2">
              <Send size={13} /> Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
