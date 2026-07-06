import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { TAG_META } from "../lib/theme";
import { withNames } from "../lib/names";

export default function IncidentLog({ entries, seats }) {
  const bottomRef = useRef(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries]);

  return (
    <div className="border border-line bg-[#040604] rounded-lg overflow-hidden">
      <div className="px-4 py-2 border-b border-line font-mono text-[10px] tracking-[2px] text-inkdim bg-panel2">
        INCIDENT LOG
      </div>
      <div className="h-56 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed">
        {entries.length === 0 && (
          <div className="text-inkdim italic">// awaiting incident start_</div>
        )}
        {entries.map((e, i) => {
          if (e.type === "sep") {
            return (
              <div
                key={i}
                className="mt-3.5 pt-2.5 border-t border-dashed border-line text-paper tracking-[3px] text-[11px] font-bold"
              >
                — ROUND {e.round} —
              </div>
            );
          }
          const meta = e.tag ? TAG_META[e.tag] : null;
          const TagIcon = meta ? meta.icon : null;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              className={"my-1 flex items-start gap-1.5 " + (e.tag === "KILL" || e.tag === "SHOT" ? "text-blood" : "text-ink")}
            >
              {meta && TagIcon && (
                <span className={"inline-flex items-center gap-1 shrink-0 text-[9px] tracking-wide px-1.5 py-0.5 rounded border " + meta.cls}>
                  <TagIcon size={10} /> {e.tag}
                </span>
              )}
              <span>{withNames(e.text, seats)}</span>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
