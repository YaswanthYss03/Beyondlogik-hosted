/**
 * This month's prize in the Sirpi contest: a goody's photo on a plain tile, or a cash amount set large; the prize's name
 * is circled in ink like "signature." above it on the page. Static markup: lib/sirpi/prize.ts fills it (on /studio and
 * in the admin's live preview, /studio/prize-preview), lib/sirpi/contest.ts the month's totals.
 */
export default function PrizeCard() {
  return (
    <figure className="sp-prize" id="sp-prizeBox" data-kind="tba">
      <figcaption className="sp-prize__label sp-mono">
        <span id="sp-prizeLabel">This month’s prize</span>
        <span>For the top problem</span>
      </figcaption>
      <div className="sp-prize__stage" id="sp-prizeStage" hidden>
        <img className="sp-prize__img" id="sp-goodyImg" alt="" decoding="async" />
      </div>
      <p className="sp-prize__name">
        <span className="sp-prize__circled">
          <span id="sp-prize">To be announced</span>
          <svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M152 8 C 60 4, 6 26, 8 58 C 10 92, 96 104, 170 100 C 248 96, 296 76, 292 46 C 288 16, 210 2, 120 12" /></svg>
        </span>
      </p>
      <p className="sp-prize__stats sp-mono">
        <b id="sp-statProblems">0</b> <span id="sp-statProblemsW">problems</span> · <b id="sp-statVotes">0</b> <span id="sp-statVotesW">votes</span> so far
      </p>
    </figure>
  );
}
