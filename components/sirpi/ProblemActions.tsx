'use client';
/** A problem's own page: the vote button, sharing, and the sign-in / avatar bits (see useSirpi). */
import { useEffect, useState } from 'react';
import { Account, VoteButton, useSirpi } from './useSirpi';

export default function ProblemActions({ id, text: full, votes: v0, voted: d0, mine: m0, open }: { id: string; text: string; votes: number; voted: boolean; mine: boolean; open: boolean }) {
  // share messages quote a long problem in part (X allows 280 characters); the link opens the whole of it
  const text = full.length > 200 ? full.slice(0, 197).trimEnd() + '…' : full;
  const s = useSirpi();
  const [state, setState] = useState({ votes: v0, voted: d0, mine: m0 });
  const [url, setUrl] = useState('');
  useEffect(() => { setUrl(location.href.split('#')[0]); }, []);
  const vote = () => s.requireLogin('vote', async () => {
    const r = await s.vote(id);
    if (r) setState((x) => ({ ...x, votes: r.votes, voted: r.voted }));
  });
  const share = async () => {
    const data = { title: 'A stupid problem on Sirpi', text: `“${text}” — vote for it in the Stupid Problem Prize`, url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url);
      s.toast('Link copied.');
    } catch { /* cancelled */ }
  };
  const enc = encodeURIComponent;
  return (
    <div className="sp-pd__actions">
      <div className="sp-pd__vote">
        <VoteButton big votes={state.votes} voted={state.voted} mine={state.mine} open={open} onClick={vote} />
        <p className="sp-mono">{state.mine ? 'Your problem: share it to get votes' : !open ? 'Voting has closed' : state.voted ? 'You voted for this' : 'Make it sigh louder: vote'}</p>
      </div>
      <div className="sp-pd__share">
        <button type="button" className="sp-pd__chip" onClick={share}>Share</button>
        <a className="sp-pd__chip" href={`https://wa.me/?text=${enc(`“${text}” ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a className="sp-pd__chip" href={`https://twitter.com/intent/tweet?text=${enc(`“${text}”`)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer">X</a>
        <a className="sp-pd__chip" href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </div>
      <Account s={s} />
      {s.ui}
    </div>
  );
}
