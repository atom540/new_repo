import {
  Search, Snowflake, Crosshair, ShieldCheck, Syringe, HeartPulse,
  Biohazard, Skull, Swords, VenetianMask, MicOff, RadioTower, Eye,
  UserRound, WifiOff, Trophy, Radar, Fingerprint,
} from "lucide-react";

// Role -> visual identity
export const ROLE_META = {
  Inspector: { icon: Search, color: "#5ad1ff", ring: "shadow-[0_0_28px_-6px_#5ad1ff]" },
  Shooter:   { icon: Crosshair, color: "#5ad1ff", ring: "shadow-[0_0_28px_-6px_#5ad1ff]" },
  Doctor:    { icon: HeartPulse, color: "#5ad1ff", ring: "shadow-[0_0_28px_-6px_#5ad1ff]" },
  Zombie:    { icon: Biohazard, color: "#a6ff3f", ring: "shadow-[0_0_28px_-6px_#a6ff3f]" },
  Killer:    { icon: Swords, color: "#a6ff3f", ring: "shadow-[0_0_28px_-6px_#a6ff3f]" },
  Thief:     { icon: VenetianMask, color: "#d9a8ff", ring: "shadow-[0_0_28px_-6px_#d9a8ff]" },
};

// Ability label -> icon (matched loosely by keyword since stolen labels
// arrive as plain strings from the server, e.g. "Freeze (stolen)")
const ABILITY_ICON_RULES = [
  [/investigat/i, Search],
  [/freeze/i, Snowflake],
  [/shoot/i, Crosshair],
  [/shield/i, ShieldCheck],
  [/vaccin/i, Syringe],
  [/medical kit/i, HeartPulse],
  [/infect/i, Biohazard],
  [/double strike/i, Swords],
  [/kill/i, Skull],
  [/identity theft/i, VenetianMask],
];

export function abilityIcon(label = "") {
  for (const [re, Icon] of ABILITY_ICON_RULES) if (re.test(label)) return Icon;
  return Fingerprint;
}

// Incident log tag -> icon + color classes
export const TAG_META = {
  INV: { icon: Search, cls: "text-human border-human bg-human/10" },
  SHOT: { icon: Crosshair, cls: "text-human border-human bg-human/10" },
  VAX: { icon: Syringe, cls: "text-human border-human bg-human/10" },
  SHLD: { icon: ShieldCheck, cls: "text-amber border-amber bg-amber/10" },
  FRZ: { icon: Snowflake, cls: "text-amber border-amber bg-amber/10" },
  KILL: { icon: Skull, cls: "text-blood border-blood bg-blood/10" },
  SIL: { icon: MicOff, cls: "text-alien-light border-alien-light bg-alien-light/10" },
  STL: { icon: VenetianMask, cls: "text-alien-light border-alien-light bg-alien-light/10" },
  INF: { icon: Biohazard, cls: "text-alien border-alien bg-alien/10" },
  REV: { icon: HeartPulse, cls: "text-paper border-paper bg-paper/10" },
  SYS: { icon: RadioTower, cls: "text-inkdim border-inkdim bg-inkdim/10" },
};

export const ICONS = { Eye, UserRound, WifiOff, Trophy, Radar, RadioTower, Skull };
