// The cat from the dot-man desktop. mood is '', 'asleep', 'cross' or 'mad' (it turns its back on you),
// dark gives it the big eyes cats have in the evening,
// and wear lists the costumes it has on. Every costume has the colour of its project.
const EARS = 'M12 6 34 22H66L88 6V54Q88 78 88 80H12Q12 78 12 54Z';
const FLAT = 'M2 27 34 22H66L98 27 88 38V54Q88 78 88 80H12Q12 78 12 54V38Z';

// In the order they go on: the hat first, then the mirror and the glasses, the helmet over
// all of that, and the cap on top of whatever is there. front is what you can't see from behind.
// box is the part of the face the costume covers, for its small button.
export const COSTUMES = {
  dotman: { name: 'Hard hat', box: '12 -20 76 62', drawing: <g className="hat"><path d="M25 21C25 5 36-3 50-3S75 5 75 21Z" /><path d="M44-3V12M56-3V12" /><path d="M17 21H83V27H17Z" /></g> },
  ecg: { name: "Doctor's mirror", box: '29 -4 42 42', drawing: <g className="mirror"><path d="M15 31Q50 23 85 31" /><circle cx="50" cy="17" r="13" /><circle className="glass" cx="50" cy="17" r="8" /><circle className="hole" cx="50" cy="17" r="3" /></g> },
  bookshop: { name: 'Reading glasses', box: '8 8 84 76', drawing: <path className="glasses" d="M22 46a13 13 0 1 0 26 0a13 13 0 1 0-26 0M52 46a13 13 0 1 0 26 0a13 13 0 1 0-26 0M48 44Q50 42 52 44M22 44 12 41M78 44 88 41" /> },
  quantum: { name: 'Space helmet', box: '-14 -22 128 128', drawing: <g className="helmet"><circle cx="50" cy="42" r="56" /><circle className="rim" cx="50" cy="42" r="56" /><path d="M10 24Q18 6 36-2" /></g> },
  fetch: { name: 'Barista cap', box: '20 -10 60 44', drawing: <g className="cap"><path d="M29 21C29 4 38-2 50-2S71 4 71 21Z" /><g className="front"><path d="M27 20Q50 11 73 20Q78 27 72 27Q50 19 28 27Q22 27 27 20Z" /><path className="sign" d="M44 3H54V8Q54 12 50 12H48Q44 12 44 8ZM54 4.5Q58 4.5 58 7T54 9.5" /></g></g> },
};

// The cap sits on the hat or the mirror. The helmet is so big that the cap looks tiny on it.
const lift = (wear) => (wear.includes('quantum') ? 'translate(50 -15) scale(.7) translate(-50 -27)' : wear.some((c) => c === 'dotman' || c === 'ecg') ? 'translate(0 -22)' : undefined);

export default function CatFace({ look = [0, 0], mood = '', dark = false, wear = [], ref }) {
  const cross = mood === 'cross';
  return (
    <svg ref={ref} className={`catface ${mood}`} viewBox="0 0 100 78" aria-hidden="true">
      <path className="fur" d={cross ? FLAT : EARS} />
      {mood === 'mad' ? (
        <>
          {/* From behind you see the straps of the mirror and the glasses, not the things themselves. */}
          {wear.includes('ecg') && <g className="mirror"><path d="M15 31Q50 26 85 31" /></g>}
          {wear.includes('bookshop') && <path className="glasses" d="M12 42H88" />}
          <g className="tail"><path d="M48 86C48 62 80 78 77 56C75 43 60 50 63 36" /><path className="hair" d="M48 86C48 62 80 78 77 56C75 43 60 50 63 36" /></g>
        </>
      ) : (
        <>
          {mood === 'asleep' ? <path className="mouth" d="M26 46Q35 54 44 46M56 46Q65 54 74 46" /> : <g className="eyes"><g className="white"><circle cx="35" cy="46" r="9" /><circle cx="65" cy="46" r="9" /></g>
            <g transform={`translate(${look[0] * (dark ? 0.8 : 1)} ${look[1] * (dark ? 0.8 : 1)})`}><circle cx="35" cy="46" r={dark ? 5.6 : 4.5} /><circle cx="65" cy="46" r={dark ? 5.6 : 4.5} /></g></g>}
          {cross && <><path className="fur" d="M23 34V39L47 47V34ZM77 34V39L53 47V34Z" /><path className="brow" d="M23 39 46 46.5M77 39 54 46.5" /></>}
          <path className="mouth" d={cross ? 'M42 67Q46 61 50 67Q54 61 58 67' : 'M42 62Q46 68 50 62Q54 68 58 62'} />
        </>
      )}
      {Object.keys(COSTUMES).filter((c) => wear.includes(c) && !(mood === 'mad' && ['bookshop', 'ecg'].includes(c))).map((c) => <g key={c} transform={c === 'fetch' ? lift(wear) : undefined}>{COSTUMES[c].drawing}</g>)}
      {/* Last, so no costume covers them. Above the helmet when it's on. */}
      {mood === 'asleep' && <g className="zzz" transform={wear.includes('quantum') ? 'translate(-10 -32)' : undefined}><path d="M94 14H102L94 24H102" /><path d="M105 0H111L105 8H111" /></g>}
    </svg>
  );
}
