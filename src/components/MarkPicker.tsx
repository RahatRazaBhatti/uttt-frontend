import { useState } from 'react';
import { CLASSIC_O, CLASSIC_X, EMOJI, MarkView, STICKERS, fileToMark, sameMark, singleEmoji, type Mark } from '../marks';

type Tab = 'Classic' | 'Emoji' | 'Stickers' | 'Your picture';
const TABS: Tab[] = ['Classic', 'Emoji', 'Stickers', 'Your picture'];

export function MarkPicker({ who, value, taken, onChange }: { who: string; value: Mark; taken: Mark | null; onChange: (m: Mark) => void }) {
  const [tab, setTab] = useState<Tab>(value.kind === 'emoji' ? 'Emoji' : value.kind === 'sticker' ? 'Stickers' : value.kind === 'image' ? 'Your picture' : 'Classic');
  const [typed, setTyped] = useState(''); const [err, setErr] = useState('');
  const isTaken = (m: Mark) => !!taken && sameMark(m, taken);
  const opt = (m: Mark, key: string, label: string) => (
    <button key={key} type="button" className={`opt ${sameMark(m, value) ? 'on' : ''}`} aria-pressed={sameMark(m, value)} disabled={isTaken(m)}
      title={isTaken(m) ? 'The other player has this one' : label} aria-label={label} onClick={() => { setErr(''); onChange(m); }}>
      <MarkView mark={m} seat="plain" />
    </button>
  );
  const useTyped = () => {
    const e = singleEmoji(typed);
    if (!e) return setErr('Type or paste one emoji.');
    const m: Mark = { kind: 'emoji', value: e };
    if (isTaken(m)) return setErr('The other player has this one. Pick a different emoji.');
    setErr(''); onChange(m);
  };
  return (
    <div className="picker">
      <div className="tabs" role="group" aria-label={`Mark type for ${who}`}>
        {TABS.map((t) => <button key={t} type="button" className={t === tab ? 'on' : ''} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === 'Classic' && <div className="opts">{opt(CLASSIC_X, 'x', 'Cross')}{opt(CLASSIC_O, 'o', 'Nought')}</div>}
      {tab === 'Emoji' && <>
        <div className="opts">{EMOJI.map((e) => opt({ kind: 'emoji', value: e }, e, e))}</div>
        <div className="row"><input aria-label={`Any emoji for ${who}`} placeholder="Or paste any emoji" value={typed} onChange={(e) => setTyped(e.target.value)} /><button type="button" className="btn small" onClick={useTyped}>Use emoji</button></div>
      </>}
      {tab === 'Stickers' && <div className="opts">{Object.entries(STICKERS).map(([id, s]) => opt({ kind: 'sticker', value: id }, id, s.label))}</div>}
      {tab === 'Your picture' && <div className="row upload">
        <label className="btn small">Choose a picture<input type="file" accept="image/*" className="vh" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setErr(''); onChange(await fileToMark(f)); } catch (x) { setErr((x as Error).message); } e.target.value = ''; }} /></label>
        {value.kind === 'image' && <span className="opt on"><MarkView mark={value} seat="plain" /></span>}
        <p className="note">Your picture stays on this device.</p>
      </div>}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
