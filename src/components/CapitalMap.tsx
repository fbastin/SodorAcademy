import React, { useEffect, useState } from 'react';
import { Lang, pick } from '../i18n';
import { CAPITALS, RegionId } from '../content/capitals';

// The map of one region, with its capitals (used by CapitalsLesson.tsx and
// CapitalsExercise.tsx). The outlines are drawn by scripts/build-capital-maps.py; they
// are large, so they load the first time a map is shown.

interface MapData { h: number; other: string; shapes: Record<string, string>; dots: Record<string, number[]> }
type Maps = Record<RegionId, MapData>;

const INK = '#17233d';
const SEA = '#bfe2f6';
const LAND = '#efe9dc';
const PALE = '#ffe3b8';
const FOUND = '#bfe6b4';
const PICKED = '#ff9d3c';

let maps: Maps | null = null;

export const REGION_NAMES: Record<RegionId, { fr: string; en: string }> = {
  canada: { fr: 'le Canada', en: 'Canada' },
  europe: { fr: 'l’Europe', en: 'Europe' },
  americas: { fr: 'l’Amérique', en: 'the Americas' },
  africa: { fr: 'l’Afrique', en: 'Africa' },
  asia: { fr: 'l’Asie et l’Océanie', en: 'Asia and Oceania' },
};

export default function CapitalMap({ region, lang, picked, found = [], named = true, onPick }: {
  region: RegionId;
  lang: Lang;
  picked?: string | null;          // the place in bright colour
  found?: string[];                // the places already discovered
  named?: boolean;                 // write the name of the picked capital
  onPick?: (id: string) => void;
}) {
  const [data, setData] = useState<Maps | null>(maps);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (data) return;
    let alive = true;
    import('../content/capitalMaps.json')
      .then(m => { maps = m.default as unknown as Maps; if (alive) setData(maps); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [data]);

  if (!data) {
    return (
      <div className="rounded-2xl border-[3px] border-ink grid place-items-center min-h-60 font-bold" style={{ background: SEA }} role="status">
        {failed
          ? (lang === 'fr' ? 'La carte ne s’est pas chargée. Recharge la page.' : 'The map did not load. Reload the page.')
          : (lang === 'fr' ? 'La carte arrive…' : 'The map is on its way…')}
      </div>
    );
  }

  const m = data[region];
  const place = CAPITALS.find(x => x.id === picked);
  const dot = picked ? m.dots[picked] : undefined;
  const label = place && named ? pick(place.capital, lang) : '';
  const half = label.length * 9.5;     // about half the width of the label
  // The whole country is behind the provinces: picking Canada lights them all.
  const wholeCountry = picked === 'CAN';
  const fill = (id: string) => id === picked || wholeCountry ? PICKED : found.includes(id) ? FOUND : PALE;

  return (
    <svg viewBox={`0 0 800 ${m.h}`} role="img" className="block w-full h-auto max-h-[75vh] rounded-2xl border-[3px] border-ink" style={{ background: SEA }}
      aria-label={(lang === 'fr' ? 'Carte : ' : 'Map: ') + pick(REGION_NAMES[region], lang) + (label ? `, ${label}` : '')}>
      <path d={m.other} fill={LAND} stroke="#a89f8c" strokeWidth={0.8} fillRule="evenodd" />
      {Object.entries(m.shapes).map(([id, d]) => (
        <path key={id} d={d} data-place={id} fill={fill(id)} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" fillRule="evenodd"
          onClick={onPick && (() => onPick(id))} style={onPick ? { cursor: 'pointer' } : undefined} />
      ))}
      {(Object.entries(m.dots) as [string, number[]][]).map(([id, [x, y]]) => id !== picked && (
        <circle key={id} cx={x} cy={y} r={id === 'CAN' ? 8 : 6} fill={id === 'CAN' ? '#ffd23f' : '#fff'} stroke={INK} strokeWidth={2.5}
          onClick={onPick && (() => onPick(id))} style={onPick ? { cursor: 'pointer' } : undefined} />
      ))}
      {dot && (
        <g pointerEvents="none">
          <circle cx={dot[0]} cy={dot[1]} r={11} fill="#e23b2e" stroke="#fff" strokeWidth={3.5} />
          {label && (
            <text x={Math.max(half + 8, Math.min(792 - half, dot[0]))} y={dot[1] < 60 ? dot[1] + 46 : dot[1] - 20} textAnchor="middle"
              fontSize={36} fontWeight={800} fill={INK} stroke="#fff" strokeWidth={8} strokeLinejoin="round" paintOrder="stroke">{label}</text>
          )}
        </g>
      )}
    </svg>
  );
}
