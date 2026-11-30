/* The bets panel beside the game: everyone's bets this round, your own bet history, and the biggest wins.
   Real players come from the game server; the other names are simulated, for show. */
import { useState } from 'react';
import type { Scene } from '../engine/core.js';
import { money, x2 } from '../game/controller';
import type { Snapshot } from '../game/controller';
import { currencySign } from '../game/wallet';

/** Amounts in a narrow column: no cents once they reach a thousand. */
const amt = (v: number) => (v >= 1000 ? currencySign() + Math.round(v).toLocaleString('en-US') : money(v));
/** Stakes are whole amounts almost always: show cents only when there are some. */
const stake = (v: number) => (Math.round(v * 100) % 100 === 0 ? currencySign() + Math.round(v).toLocaleString('en-US') : amt(v));

type Tab = 'all' | 'mine' | 'top';
interface Row { key: string; name: string; you?: boolean; amount: number; at: number | null; win: number | null; live: boolean; }

const initials = (n: string) => n.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || '?';
const hue = (n: string) => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

function Avatar({ name, you }: { name: string; you?: boolean }) {
  return <span className={'bp-av' + (you ? ' you' : '')} style={you ? undefined : { ['--h' as string]: hue(name) }} aria-hidden="true">{you ? '★' : initials(name)}</span>;
}

export function BetsPanel({ scene, snap }: { scene: Scene; snap: Snapshot }) {
  const [tab, setTab] = useState<Tab>('all');
  const running = snap.phase === 'running', done = snap.phase === 'crashed';

  // this round: you first, then everyone else by stake
  const rows: Row[] = [];
  snap.slots.forEach((s, i) => {
    if (s.status === 'none') return;
    rows.push({ key: 'you' + i, name: 'You · Bet ' + (i + 1), you: true, amount: s.amount, at: s.status === 'cashed' ? s.at ?? null : null, win: s.status === 'cashed' ? s.pay ?? null : null, live: s.status === 'active' });
  });
  const rest: Row[] = [
    ...snap.others.map((o) => ({ key: o.key, name: o.name, amount: o.amount, at: o.at, win: o.win, live: running && o.at == null })),
    ...snap.bots.map((b) => ({ key: 'bot' + b.name, name: b.name, amount: b.bet, at: b.status === 'cashed' ? b.at : null, win: b.status === 'cashed' ? b.bet * b.at : null, live: running && b.status === 'in' })),
  ].sort((a, b) => b.amount - a.amount);
  rows.push(...rest);
  const cashedCount = rows.filter((r) => r.at != null).length;

  const mine = snap.myBets.filter((b) => b.game === scene.name);
  const top = snap.topWins;

  return (
    <aside className="bets-panel" aria-label="Bets">
      <div className="bp-tabs" role="tablist">
        {([['all', 'All bets'], ['mine', 'My bets'], ['top', 'Top wins']] as Array<[Tab, string]>).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'all' && (
        <>
          <div className="bp-sum">
            <div><span>Players</span><b>{snap.players}</b></div>
            <div><span>Total bets</span><b>{amt(snap.wagered)}</b></div>
            <div><span>Cashed out</span><b>{cashedCount}/{rows.length}</b></div>
          </div>
          <div className="bp-head"><span>Player</span><span>Bet</span><span>×</span><span>Win</span></div>
          <ul className="bp-list">
            {rows.map((r) => (
              <li key={r.key} className={(r.you ? 'you ' : '') + (r.at != null ? 'won' : done ? 'lost' : r.live ? 'live' : '')}>
                <span className="bp-who"><Avatar name={r.name} you={r.you} /><span className="bp-name">{r.name}</span></span>
                <span className="bp-num">{stake(r.amount)}</span>
                <span className="bp-x">{r.at != null ? x2(r.at) : done ? '—' : r.live ? '…' : ''}</span>
                <span className="bp-win">{r.win != null ? amt(r.win) : done ? '—' : ''}</span>
              </li>
            ))}
            {rows.length === 0 && <li className="bp-empty">No bets yet this round.</li>}
          </ul>
        </>
      )}

      {tab === 'mine' && (
        <>
          <div className="bp-head"><span>Round</span><span>Bet</span><span>×</span><span>Win</span></div>
          <ul className="bp-list">
            {mine.map((b) => (
              <li key={b.id} className={b.at != null ? 'won' : 'lost'}>
                <span className="bp-who"><span className="bp-round">#{b.round}</span><span className="bp-time">{new Date(b.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Bet {b.slot}</span></span>
                <span className="bp-num">{stake(b.amount)}</span>
                <span className="bp-x">{b.at != null ? x2(b.at) : b.result ? x2(b.result) : '—'}</span>
                <span className="bp-win">{b.at != null ? amt(b.pay) : '−' + amt(b.amount)}</span>
              </li>
            ))}
            {mine.length === 0 && <li className="bp-empty">Your settled bets show up here.</li>}
          </ul>
        </>
      )}

      {tab === 'top' && (
        <>
          <div className="bp-head"><span>Player</span><span>Bet</span><span>×</span><span>Win</span></div>
          <ul className="bp-list">
            {top.map((w, i) => (
              <li key={w.round + w.name + i} className={'won' + (w.you ? ' you' : '')}>
                <span className="bp-who"><span className="bp-rank">{i + 1}</span><Avatar name={w.name} you={w.you} /><span className="bp-name">{w.you ? 'You' : w.name}</span></span>
                <span className="bp-num">{stake(w.bet)}</span>
                <span className="bp-x">{x2(w.at)}</span>
                <span className="bp-win">{amt(w.win)}</span>
              </li>
            ))}
            {top.length === 0 && <li className="bp-empty">The biggest wins this session show up here.</li>}
          </ul>
        </>
      )}
    </aside>
  );
}
