/**
 * The Sirpi contest's bonfire: the prize money (or a goody) holding up the fire, the countdown burning in it, the
 * month's totals. Static markup; lib/sirpi/bonfire.ts draws the fire, lib/sirpi/prize.ts shows the prize.
 * Used on /studio and in the admin's prize preview (/studio/prize-preview), so the preview is exactly the real thing.
 */
export default function Bonfire() {
  return (
    <div className="sp-bonfire" id="sp-bonfire">
      <div className="sp-bonfire__head">
        <p className="sp-mono"><span id="sp-contestMonth">This month</span><br /><span id="sp-clockLabel">posting closes in</span></p>
        <p className="sp-bonfire__prize"><span className="sp-mono" id="sp-prizeLabel">Prize pool</span><b id="sp-prize">to be announced</b></p>
      </div>
      <canvas className="sp-bonfire__fire" id="sp-fire" aria-hidden="true"></canvas>
      <div className="sp-bonfire__count" id="sp-clock" role="timer" aria-label="Time left in this month’s contest">
        <span><b>00</b><i>days</i></span><span><b>00</b><i>hrs</i></span><span><b>00</b><i>min</i></span><span><b>00</b><i>sec</i></span>
      </div>
      <svg className="sp-bonfire__money" viewBox="0 0 420 130" aria-hidden="true">
        <defs>
          <linearGradient id="sp-note" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0a0" /><stop offset=".5" stopColor="#5a9e6d" /><stop offset="1" stopColor="#2f5f3c" /></linearGradient>
          <linearGradient id="sp-coin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#c98a1e" /></linearGradient>
        </defs>
        {/* rolled banknotes, crossed like logs */}
        <g transform="rotate(-14 210 80)"><rect x="70" y="62" width="280" height="34" rx="17" fill="url(#sp-note)" /><ellipse cx="350" cy="79" rx="9" ry="17" fill="#2f5f3c" /><ellipse cx="350" cy="79" rx="5" ry="11" fill="#8fd0a0" /><text x="200" y="85" className="sp-note__txt">₹</text></g>
        <g transform="rotate(14 210 80)"><rect x="70" y="62" width="280" height="34" rx="17" fill="url(#sp-note)" /><ellipse cx="70" cy="79" rx="9" ry="17" fill="#2f5f3c" /><ellipse cx="70" cy="79" rx="5" ry="11" fill="#8fd0a0" /><text x="240" y="85" className="sp-note__txt">₹</text></g>
        {/* coin stacks */}
        {[[40, 112, 4], [92, 118, 6], [318, 118, 5], [372, 112, 3], [150, 122, 2], [262, 122, 3]].map(([cx, cy, n], i) => (
          <g key={i}>{Array.from({ length: n }, (_, k) => (
            <g key={k}><ellipse cx={cx} cy={cy - k * 6 + 3} rx="22" ry="7" fill="#a86f12" /><ellipse cx={cx} cy={cy - k * 6} rx="22" ry="7" fill="url(#sp-coin)" stroke="#8a5a0c" strokeWidth="0.8" /></g>
          ))}</g>
        ))}
      </svg>
      {/* a goody prize (set in /admin/sirpi) takes the money's place: halo, light rays, a shine across the product, sparkles */}
      <div className="sp-goody" id="sp-goody" hidden>
        <span className="sp-goody__rays" aria-hidden="true" />
        <span className="sp-goody__halo" aria-hidden="true" />
        <span className="sp-goody__pedestal" aria-hidden="true" />
        <div className="sp-goody__item" id="sp-goodyItem">
          <img id="sp-goodyImg" alt="" decoding="async" />
          <span className="sp-goody__shine" aria-hidden="true" />
        </div>
        {[1, 2, 3, 4, 5, 6].map((i) => <i key={i} className={`sp-goody__spark s${i}`} aria-hidden="true" />)}
      </div>
      <p className="sp-bonfire__stats sp-mono"><b id="sp-statProblems">0</b> <span id="sp-statProblemsW">problems</span> · <b id="sp-statVotes">0</b> <span id="sp-statVotesW">votes</span></p>
    </div>
  );
}
