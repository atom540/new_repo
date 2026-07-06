import { motion } from "framer-motion";
import { Radar } from "lucide-react";

export default function Header({ round, totalRounds, phase }) {
  const phaseLabel = {
    lobby: "LOBBY",
    active: "ACTION PHASE",
    discussion: "DISCUSSION",
    finished: "COMPLETE",
  }[phase] || phase.toUpperCase();

  const phaseColor = {
    lobby: "text-ink",
    active: "text-human",
    discussion: "text-amber",
    finished: "text-alien",
  }[phase] || "text-ink";

  return (
    <div className="relative overflow-hidden border border-line bg-gradient-to-r from-panel via-panel2 to-panel px-5 py-4 flex justify-between items-center flex-wrap gap-3 mb-5 rounded-md">
      <div className="absolute inset-0 bg-gradient-to-r from-human/5 via-transparent to-alien/5 pointer-events-none" />
      <div className="relative flex items-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
          className="text-human drop-shadow-[0_0_6px_#5ad1ff]"
        >
          <Radar size={26} />
        </motion.div>
        <div className="font-mono font-bold tracking-[2px] text-[15px]">
          <span className="bg-gradient-to-r from-human via-paper to-alien bg-clip-text text-transparent">
            CONTAINMENT PROTOCOL
          </span>
          <span className="inline-block w-[7px] h-[14px] bg-human ml-1.5 -mb-0.5 animate-blink shadow-[0_0_8px_#5ad1ff]" />
          <small className="block text-inkdim font-medium tracking-[3px] text-[10px] mt-0.5">
            LIVE INCIDENT // HUMAN-ALIEN DIVISION
          </small>
        </div>
      </div>
      <div className="relative flex gap-3 flex-wrap">
        <div className="font-mono text-[11px] tracking-wide bg-panel2 border border-line rounded px-3 py-1.5 text-ink">
          ROUND <b className="text-paper text-sm">{round}</b> / {totalRounds}
        </div>
        <div className={"font-mono text-[11px] tracking-wide bg-panel2 border border-line rounded px-3 py-1.5 font-semibold " + phaseColor}>
          ● {phaseLabel}
        </div>
      </div>
    </div>
  );
}
