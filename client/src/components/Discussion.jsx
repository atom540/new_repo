import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Eye, RadioTower, Send, CheckCircle2, Users } from "lucide-react";
import TimerRing from "./TimerRing";
import { withNames } from "../lib/names";

export default function Discussion({
  lines, teamInfo, teamMessages, onSendTeam, onReady, readyStatus, readyDisabled,
  seats, timeLimitMs, round,
}) {
  const [text, setText] = useState("");
  const endRef = useRef(null);
  const isHuman = teamInfo?.team === "Human";

  const total = Math.ceil((timeLimitMs || 1) / 1000);
  const [remaining, setRemaining] = useState(total);

  useEffect(() => {
    setRemaining(Math.ceil((timeLimitMs || 0) / 1000));
    const iv = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(iv);
  }, [round, timeLimitMs]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [teamMessages]);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    onSendTeam(t);
    setText("");
  };

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="border border-line bg-panel p-4 mb-4 rounded-lg">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[2px] text-inkdim">
          <Eye size={12} /> FIELD REPORTS // DISCUSSION PHASE
        </div>
        <div className="flex items-center gap-2">
          <TimerRing pct={remaining / total} remaining={remaining} color="#ffbd5c" size={40} />
        </div>
      </div>

      <div className="font-mono text-[11px] space-y-1 mb-3">
        {lines.length === 0 ? (
          <div className="text-inkdim italic">No field reports this round.</div>
        ) : (
          lines.map((l, i) => (
            <div key={i} className="text-human-light">{withNames(l, seats)}</div>
          ))
        )}
      </div>

      {teamInfo && (
        <div className={"border rounded-md bg-void overflow-hidden mb-3 " + (isHuman ? "border-human-dim" : "border-alien-dim")}>
          <div className={"flex items-center gap-1.5 font-mono text-[10px] tracking-[2px] px-3 py-1.5 border-b " + (isHuman ? "border-human-dim text-human bg-human/5" : "border-alien-dim text-alien bg-alien/5")}>
            <RadioTower size={12} /> TEAM CHANNEL — {isHuman ? "HUMAN OPS" : "ALIEN CELL"}
            {teamInfo.teammates.length > 0 && (
              <span className="text-inkdim/70 font-normal">
                (with {teamInfo.teammates.map((m) => m.name).join(", ")})
              </span>
            )}
          </div>
          <div className="h-24 overflow-y-auto px-3 py-2 font-mono text-[11px] space-y-1">
            {teamMessages.length === 0 && (
              <div className="text-inkdim italic">// team line open for this round only_</div>
            )}
            {teamMessages.map((m, i) => (
              <div key={i}>
                <b className={isHuman ? "text-human-light" : "text-alien-light"}>{m.name}:</b>{" "}
                <span className="text-ink">{m.text}</span>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="flex border-t border-line">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Message your team…"
              maxLength={300}
              className="flex-1 bg-panel2 text-paper font-mono text-[12px] px-3 py-2 focus:outline-none"
            />
            <button onClick={send} className="flex items-center gap-1 text-human font-mono text-xs px-4 hover:bg-panel2">
              <Send size={13} /> Send
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <motion.button
          whileHover={{ scale: readyDisabled ? 1 : 1.03 }}
          whileTap={{ scale: readyDisabled ? 1 : 0.97 }}
          onClick={onReady}
          disabled={readyDisabled}
          className="flex items-center gap-1.5 font-mono text-[11px] tracking-[1.5px] uppercase px-4 py-[9px] rounded border border-human text-human bg-human/10 hover:bg-human/20 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <CheckCircle2 size={14} /> Ready for Next Round
        </motion.button>
        {readyStatus && (
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-inkdim">
            <Users size={13} /> {readyStatus}
          </span>
        )}
      </div>
    </motion.div>
  );
}
