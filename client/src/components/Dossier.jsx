import { motion, AnimatePresence } from "framer-motion";
import { Snowflake, ShieldCheck, MicOff, VenetianMask } from "lucide-react";
import { ROLE_META } from "../lib/theme";
import { seatName } from "../lib/names";

export default function Dossier({ dossier, seats }) {
  if (!dossier) return null;
  const isHuman = dossier.team === "Human";
  const meta = ROLE_META[dossier.role] || {};
  const RoleIcon = meta.icon;
  const known = Object.entries(dossier.known_roles || {});
  const stolen = dossier.stolen_abilities || [];

  const tags = [];
  if (dossier.frozen) tags.push({ label: "FROZEN", icon: Snowflake });
  if (dossier.shielded) tags.push({ label: "SHIELDED", icon: ShieldCheck });
  if (dossier.silenced) tags.push({ label: "SILENCED", icon: MicOff });
  for (const s of stolen) tags.push({ label: `STOLEN: ${s}`, icon: VenetianMask });

  return (
    <motion.div
      layout
      className={
        "relative overflow-hidden border-2 p-5 mb-4 rounded-lg bg-gradient-to-br " +
        (isHuman
          ? "border-human-dim from-human-dim/30 via-panel2 to-panel2"
          : "border-alien-dim from-alien-dim/30 via-panel2 to-panel2")
      }
    >
      <div
        className={"absolute -right-8 -top-8 w-32 h-32 rounded-full blur-2xl opacity-30 " + (isHuman ? "bg-human" : "bg-alien")}
      />
      <div className={"relative font-mono text-[10px] tracking-[2px] " + (isHuman ? "text-human" : "text-alien")}>
        {isHuman ? "HUMAN OPS" : "ALIEN CELL"} — {seatName(seats, dossier.seat).toUpperCase()}
      </div>

      <div className="relative flex items-center gap-3 my-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={dossier.role}
            initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            className={"w-14 h-14 rounded-full flex items-center justify-center border-2 " + (meta.ring || "")}
            style={{ borderColor: meta.color, background: `${meta.color}22` }}
          >
            {RoleIcon && <RoleIcon size={26} style={{ color: meta.color }} />}
          </motion.div>
        </AnimatePresence>
        <div className="font-mono text-2xl text-paper">{dossier.role}</div>
      </div>

      <div className="relative font-mono text-[11px] text-inkdim">
        <b className="text-ink">Status:</b>{" "}
        <span className={dossier.alive ? "text-alien" : "text-blood"}>
          {dossier.alive ? "ACTIVE" : "TERMINATED"}
        </span>
        &nbsp;&nbsp;<b className="text-ink">Score:</b> <span className="text-paper">{dossier.score}</span>
      </div>

      <div className="relative font-mono text-[11px] text-inkdim mt-0.5">
        {dossier.ability1_used && "Ability 1 used"}
        {dossier.ability1_used && dossier.ability2_used && " · "}
        {dossier.ability2_used && "Ability 2 used"}
      </div>

      {known.length > 0 && (
        <div className="relative font-mono text-[11px] text-inkdim mt-1">
          <b className="text-ink">Known roles:</b>{" "}
          {known.map(([seat, role]) => `${seatName(seats, seat)}: ${role}`).join(", ")}
        </div>
      )}

      <div className="relative flex gap-1.5 flex-wrap mt-3">
        {tags.map((t, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 font-mono text-[9px] tracking-wide px-2 py-1 rounded border border-amber text-amber bg-amber/10"
          >
            <t.icon size={11} /> {t.label}
          </span>
        ))}
      </div>
    </motion.div>
  );
}
