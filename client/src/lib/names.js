// The server's game log/chat text is written in terms of seat numbers
// (e.g. "Seat 3 shoots Seat 5 -> killed.") since seats are stable identifiers
// server-side. The client always has the current seat->name roster (`seats`
// state, refreshed on every public_state/game_start/discussion event), so we
// resolve names for display here rather than re-plumbing every server string.

export function seatName(seats, seat) {
  if (seat === undefined || seat === null) return "";
  const p = (seats || []).find((s) => s.seat === Number(seat));
  return (p && p.name) || `Seat ${seat}`;
}

// Replaces every "Seat N" occurrence in free text with the player's name.
export function withNames(text, seats) {
  if (!text) return text;
  return text.replace(/Seat (\d+)/g, (_, n) => seatName(seats, n));
}
