import { motion } from "framer-motion";
import { UserRound, Skull, WifiOff } from "lucide-react";

export default function SeatsGrid({ seats, mySeat }) {
  return (
    <div className="border border-line bg-panel p-4 mb-4 rounded-lg">
      <h3 className="font-mono text-[11px] tracking-[2px] text-inkdim uppercase mb-3">Seats</h3>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {seats.map((s) => {
          const isMe = s.seat === mySeat;
          return (
            <motion.div
              key={s.seat}
              layout
              whileHover={{ scale: s.alive ? 1.05 : 1 }}
              className={
                "relative font-mono text-[11px] text-center py-3 px-1 border rounded-md flex flex-col items-center gap-1 " +
                (s.alive
                  ? "border-line bg-panel2 text-ink"
                  : "border-dashed border-blood/40 bg-panel2 text-blood/50") +
                (isMe ? " !border-paper ring-1 ring-paper/50" : "")
              }
            >
              {s.connected === false && (
                <WifiOff size={11} className="absolute -top-1.5 -right-1 text-amber" />
              )}
              <span className="absolute top-1 left-1.5 text-[8px] text-inkdim/60">#{s.seat}</span>
              {s.alive ? (
                <UserRound
                  size={18}
                  className={isMe ? "text-paper" : "text-ink"}
                  style={s.alive ? { filter: "drop-shadow(0 0 4px currentColor)" } : {}}
                />
              ) : (
                <Skull size={18} className="text-blood/70" />
              )}
              <span className="truncate max-w-full px-1">{s.name || `Seat ${s.seat}`}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
