import React, { useEffect, useRef, useState } from 'react';
import { Grade } from '../types';
import { speak } from '../services/speechService';
import { useLang, Text } from '../i18n';
import ExerciseFrame, { Feedback, answerClass } from './ExerciseFrame';
import CapitalMap from './CapitalMap';
import { CAPITALS, Capital } from '../content/capitals';

// The capitals challenge, on the places of the lesson (content/capitals.ts): the capital
// of a place, the place of a capital, or the capital of the place coloured in on a map.
// The wrong answers come from the same part of the world, with the famous city that is
// not the capital when there is one. Each place comes once in a run; Primary gets the
// best-known places first.

interface Props {
  grade: Grade;
  questionsCount?: number;
  onComplete: (reward: string) => void;
  onCancel: () => void;
  color?: string;
  place?: string;
}

interface Option { id: string; label: Text }
interface Question { place: Capital; kind: 'capital' | 'place' | 'map'; options: Option[] }

const TRAP = 'trap';

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const provincial = (p: Capital) => p.region === 'canada' && p.id !== 'CAN';

function ask(place: Capital): Question {
  // "Québec is the capital of…" gives its own answer away, and Canada is not one shape on the map.
  const kinds: Question['kind'][] = place.id === 'CAN' ? ['capital', 'place'] : place.id === 'CA-QC' ? ['capital', 'map'] : ['capital', 'place', 'map'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  // Canada, a country, is asked among countries; a province among provinces.
  const near = CAPITALS.filter(x => x.id !== place.id && x.id !== 'CAN'
    && (place.id === 'CAN' ? x.region === 'americas' : x.region === place.region));
  const label = (x: Capital): Text => kind === 'place' ? x.name : x.capital;
  const trap: Option[] = place.trap && kind !== 'place' ? [{ id: TRAP, label: place.trap }] : [];
  // The trap of Ontario is Ottawa, that of a province is never another capital: no label comes twice.
  const others = shuffle(near).slice(0, 3 - trap.length).map(x => ({ id: x.id, label: label(x) }));
  return { place, kind, options: shuffle([{ id: place.id, label: label(place) }, ...trap, ...others]) };
}

function deal(grade: Grade, avoid?: string): Question[] {
  const deck = grade === 'Primary'
    ? [...shuffle(CAPITALS.filter(q => q.level === 1)), ...shuffle(CAPITALS.filter(q => q.level === 2))]
    : shuffle(CAPITALS);
  if (deck[0].id === avoid) deck.push(deck.shift()!);
  return deck.map(ask);
}

export default function CapitalsExercise({ grade, questionsCount = 5, onComplete, onCancel, color, place }: Props) {
  const { lang, tr } = useLang();
  const fr = lang === 'fr';
  const [deck, setDeck] = useState<Question[]>(() => deal(grade));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answered, setAnswered] = useState(0);
  const [key, setKey] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setDeck(deal(grade)); setPos(0); setPicked(null); setKey(k => k + 1);
  }, [grade]);

  const q = deck[pos];
  const p = q.place;
  const text = q.kind === 'capital'
    ? (fr ? `Quelle est la capitale ${p.of.fr} ?` : `What is the capital ${p.of.en}?`)
    : q.kind === 'place'
      ? (fr ? `${p.capital.fr} est la capitale de quel${provincial(p) ? 'le province ou de quel territoire' : ' pays'} ?`
        : `${p.capital.en} is the capital of which ${provincial(p) ? 'province or territory' : 'country'}?`)
      : provincial(p)
        ? (fr ? 'Quelle est la capitale de la province ou du territoire en orange ?' : 'What is the capital of the province or territory in orange?')
        : (fr ? 'Quelle est la capitale du pays en orange ?' : 'What is the capital of the country in orange?');

  const next = () => {
    if (pos + 1 < deck.length) setPos(pos + 1);
    else { setDeck(deal(grade, p.id)); setPos(0); }
    setPicked(null);
    setKey(k => k + 1);
  };

  const answer = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (id === p.id) {
      const n = answered + 1;
      setAnswered(n);
      if (n >= questionsCount) setTimeout(() => onComplete('engine'), 1300);
    }
  };

  const feedback: Feedback = !picked ? null : picked === p.id ? { ok: true } : {
    ok: false,
    explain: (
      <>
        <p className="m-0 mb-1.5">
          {fr ? 'La capitale ' : 'The capital '}{tr(p.of)}{fr ? ' est ' : ' is '}<b>{tr(p.capital)}</b>.
          {picked === TRAP && (fr ? ` ${p.trap!.fr} est une ville très connue, mais ce n’est pas elle.` : ` ${p.trap!.en} is a well-known city, but not this capital.`)}
        </p>
        <p className="m-0">{tr(p.fact)}</p>
      </>
    ),
  };

  const listen = () => speak(`${text} ${q.options.map(x => tr(x.label)).join(', ')}.`, lang);

  return (
    <ExerciseFrame
      color={color} place={place || 'Peel Godred'}
      label={fr ? 'Le défi des capitales' : 'The Capitals Challenge'}
      answered={answered} total={questionsCount} questionKey={key}
      onListen={listen} feedback={feedback} onNext={next} onBack={onCancel}
    >
      <h2 className="text-xl sm:text-2xl font-extrabold mb-5 leading-snug">{text}</h2>
      {q.kind === 'map' && (
        <div className="mb-5"><CapitalMap region={p.region} lang={lang} picked={p.id} named={!!picked} /></div>
      )}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        {q.options.map(opt => {
          const state = !picked ? 'idle' : opt.id === p.id ? 'right' : opt.id === picked ? 'picked-wrong' : 'other';
          return (
            <button key={opt.id} onClick={() => answer(opt.id)} disabled={!!picked}
              className={`${answerClass(state)} leading-snug text-center`}>
              {tr(opt.label)}
            </button>
          );
        })}
      </div>
    </ExerciseFrame>
  );
}
