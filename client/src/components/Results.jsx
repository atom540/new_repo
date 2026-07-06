import { useMemo } from "react";
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { ROLE_META } from "../lib/theme";

function Confetti({ colorA, colorB }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2.4 + Math.random() * 1.6,
        color: Math.random() < 0.5 ? colorA : colorB,
        size: 5 + Math.random() * 5,
        rotate: Math.random() * 360,
      })),
    [colorA, colorB]
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ top: "-5%", opacity: 1, rotate: 0 }}
          animate={{ top: "110%", opacity: 0, rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn", repeat: Infinity, repeatDelay: 1.5 }}
          style={{ left: `${p.left}%`, width: p.size, height: p.size, background: p.color, position: "absolute" }}
          className="rounded-sm"
        />
      ))}
    </div>
  );
}

export default function Results({ data }) {
  if (!data) return null;
  const stampColor =
    data.winner === "HUMANS" ? "text-human border-human" : data.winner === "ALIENS" ? "text-alien border-alien" : "text-amber border-amber";
  const label = data.winner === "TIE" ? "COMPLETE TIE" : `${data.winner} WIN${data.byScore ? " (BY SCORE)" : ""}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mt-4 border border-line bg-panel p-6 rounded-lg overflow-hidden"
    >
      {data.winner !== "TIE" && <Confetti colorA="#5ad1ff" colorB="#a6ff3f" />}

      <motion.div
        initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={{ type: "spring", stiffness: 140 }}
        className={"relative inline-flex items-center gap-2 font-mono font-bold text-2xl sm:text-3xl tracking-[3px] border-4 px-6 py-2.5 mb-4 rounded " + stampColor}
      >
        <Trophy size={26} /> {label}
      </motion.div>

      <div className="relative font-mono text-xs flex gap-4 flex-wrap">
        <span className="text-human">● HUMAN OPS: {data.humanScore} pts ({data.humanAlive} active)</span>
        <span className="text-alien">● ALIEN CELL: {data.alienScore} pts ({data.alienAlive} active)</span>
      </div>

      <div className="relative overflow-x-auto mt-4">
        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr>
              {["Name", "Team", "Role", "Status", "Score", "Seat"].map((h) => (
                <th key={h} className="border border-line px-2.5 py-1.5 text-left text-inkdim tracking-wide text-[10px] bg-panel2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.reveal.map((p) => {
              const meta = ROLE_META[p.role] || {};
              const Icon = meta.icon;
              return (
                <tr key={p.seat} className={p.alive ? "" : "opacity-50"}>
                  <td className="border border-line px-2.5 py-1.5 text-paper font-semibold">{p.name}</td>
                  <td className={"border border-line px-2.5 py-1.5 " + (p.team === "Human" ? "text-human" : "text-alien")}>{p.team}</td>
                  <td className="border border-line px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      {Icon && <Icon size={13} style={{ color: meta.color }} />} {p.role}
                    </span>
                  </td>
                  <td className={"border border-line px-2.5 py-1.5 " + (p.alive ? "text-alien" : "text-blood")}>
                    {p.alive ? "Active" : "Terminated"}
                  </td>
                  <td className="border border-line px-2.5 py-1.5">{p.score}</td>
                  <td className="border border-line px-2.5 py-1.5 text-inkdim text-[10px]">#{p.seat}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
