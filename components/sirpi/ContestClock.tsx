/**
 * The Sirpi contest countdown: to 12:00 noon on the last day while posting is open, then to midnight, when the winner
 * is announced. Static markup, filled every second by lib/sirpi/contest.ts (and by the admin's prize preview).
 * #sp-clockWhen says the moment itself in the visitor's own time zone (the contest runs on India time).
 */
export default function ContestClock() {
  return (
    <div className="sp-clock">
      <p className="sp-clock__label sp-mono" id="sp-clockLabel">Posting closes in</p>
      <div className="sp-clock__digits" id="sp-clock" role="timer" aria-label="Time left in this month’s contest">
        <span><b>00</b><i>days</i></span>
        <span><b>00</b><i>hours</i></span>
        <span><b>00</b><i>min</i></span>
        <span><b>00</b><i>sec</i></span>
      </div>
      <p className="sp-clock__when" id="sp-clockWhen"></p>
    </div>
  );
}
