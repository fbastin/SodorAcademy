import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Lang, pick } from '../i18n';
import LessonPlayer, { LessonStep } from './LessonPlayer';
import CapitalMap from './CapitalMap';
import { CAPITALS, RegionId, inRegion } from '../content/capitals';
import { STATIONS } from '../content/stations';

// The capitals: what a capital is, the provinces and territories of Canada, then the
// countries of each part of the world on a map to explore, and the famous cities that
// are not capitals. The places are in content/capitals.ts.

const geography = STATIONS.find(s => s.id === 'geography')!;

// A map and its list of places: guess the capital, then touch the place to see it.
function Explorer({ region, lang }: { region: RegionId; lang: Lang }) {
  const fr = lang === 'fr';
  const places = inRegion(region);
  const [picked, setPicked] = useState<string | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const all = found.length === places.length;
  const place = places.find(p => p.id === picked);
  const show = (id: string) => {
    setPicked(id);
    setFound(f => f.includes(id) ? f : [...f, id]);
  };

  return (
    <div>
      <CapitalMap region={region} lang={lang} picked={picked} found={found} onPick={show} />

      <div className="card-ink mt-4 p-4 min-h-28" aria-live="polite">
        {place ? (
          <>
            <p className="m-0 text-xl sm:text-2xl font-extrabold">{pick(place.name, lang)} → <span className="text-sodor-red">{pick(place.capital, lang)}</span></p>
            <p className="m-0 mt-1 text-[1.05rem]">{pick(place.fact, lang)}</p>
          </>
        ) : (
          <p className="m-0 text-[1.05rem]">{fr
            ? 'Choisis un endroit sur la carte ou dans la liste. Dis sa capitale avant de le toucher !'
            : 'Choose a place on the map or in the list. Say its capital before you touch it!'}</p>
        )}
      </div>

      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="label-caps">{fr ? `Capitales découvertes : ${found.length} sur ${places.length}` : `Capitals found: ${found.length} of ${places.length}`}</span>
        <button className="chunky" onClick={() => { setFound(all ? [] : places.map(p => p.id)); setPicked(null); }}>
          {all ? <EyeOff size={18} /> : <Eye size={18} />}
          {all ? (fr ? 'Tout cacher' : 'Hide them all') : (fr ? 'Tout montrer' : 'Show them all')}
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {places.map(p => (
          <button key={p.id} onClick={() => show(p.id)} aria-pressed={picked === p.id} className="chunky flex-col gap-0! px-2! leading-tight">
            <span>{pick(p.name, lang)}</span>
            <span className={`text-[.95rem] ${found.includes(p.id) ? 'text-bad' : 'text-ink/60'}`}>{found.includes(p.id) ? pick(p.capital, lang) : '?'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// The famous cities that are not capitals: each card turns over.
const TRAPS = ['CAN', 'USA', 'AUS', 'BRA', 'TUR', 'CHE', 'MAR', 'NGA', 'NZL'].map(id => CAPITALS.find(c => c.id === id)!);

function Traps({ lang }: { lang: Lang }) {
  const fr = lang === 'fr';
  const [open, setOpen] = useState<string[]>([]);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-live="polite">
      {TRAPS.map(p => {
        const seen = open.includes(p.id);
        return (
          <button key={p.id} onClick={() => setOpen(o => seen ? o.filter(x => x !== p.id) : [...o, p.id])} aria-pressed={seen}
            className={`chunky flex-col gap-0.5! px-2! py-3! min-h-28 leading-tight ${seen ? 'bg-mint!' : ''}`}>
            <span className="label-caps">{pick(p.name, lang)}</span>
            {seen ? (
              <>
                <s className="text-ink/60">{pick(p.trap, lang)}</s>
                <span className="text-xl font-extrabold">{pick(p.capital, lang)}</span>
              </>
            ) : (
              <span className="text-lg">{pick(p.trap, lang)}{fr ? ' ?' : '?'}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const explorer = (region: RegionId) => (lang: Lang) => <Explorer region={region} lang={lang} />;

const STEPS: LessonStep[] = [
  {
    title: { fr: 'Qu’est-ce qu’une capitale ?', en: 'What is a capital?' },
    body: {
      fr: 'La <b>capitale</b> d’un pays est la ville où travaille son <b>gouvernement</b>, en général. Au Canada, c’est <b>Ottawa</b> : les députés s’y réunissent au Parlement. Ce n’est pas toujours la plus grande ville : Toronto et Montréal ont bien plus d’habitants.',
      en: 'The <b>capital</b> of a country is usually the city where its <b>government</b> works. In Canada, it is <b>Ottawa</b>: members of Parliament meet there. It is not always the largest city: Toronto and Montreal have far more people.',
    },
    visual: lang => <CapitalMap region="canada" lang={lang} picked="CAN" />,
    note: {
      fr: 'Une capitale se reconnaît à son rôle, pas à sa taille.',
      en: 'A capital is a matter of what the city does, not of how big it is.',
    },
  },
  {
    title: { fr: 'Le Canada : dix provinces, trois territoires', en: 'Canada: ten provinces, three territories' },
    body: {
      fr: 'Chaque <b>province</b> et chaque <b>territoire</b> du Canada a aussi sa capitale, avec son propre gouvernement. Le point jaune est Ottawa, la capitale du pays.',
      en: 'Each <b>province</b> and each <b>territory</b> of Canada has a capital too, with its own government. The yellow dot is Ottawa, the capital of the country.',
    },
    visual: explorer('canada'),
    note: {
      fr: 'Les trois territoires sont au nord : le Yukon, les Territoires du Nord-Ouest et le Nunavut.',
      en: 'The three territories are in the north: Yukon, the Northwest Territories and Nunavut.',
    },
  },
  {
    title: { fr: 'L’Europe', en: 'Europe' },
    body: {
      fr: 'L’Europe est petite, mais elle a beaucoup de pays, donc beaucoup de capitales. En voici vingt et une. Commence par les voisins de Sodor : le <b>Royaume-Uni</b> et l’<b>Irlande</b>.',
      en: 'Europe is small, but it has many countries, and so many capitals. Here are twenty-one. Start with Sodor’s neighbours: the <b>United Kingdom</b> and <b>Ireland</b>.',
    },
    visual: explorer('europe'),
    note: {
      fr: 'Beaucoup de capitales sont au bord d’un fleuve : Londres sur la Tamise, Paris sur la Seine, Vienne et Budapest sur le Danube.',
      en: 'Many capitals stand on a river: London on the Thames, Paris on the Seine, Vienna and Budapest on the Danube.',
    },
  },
  {
    title: { fr: 'L’Amérique, au sud du Canada', en: 'The Americas, south of Canada' },
    body: {
      fr: 'Descends vers le sud : les États-Unis, le Mexique, les îles des Caraïbes, puis l’Amérique du Sud. <b>Mexico</b>, <b>Bogotá</b> et <b>Quito</b> sont bâties très haut dans les montagnes.',
      en: 'Travel south: the United States, Mexico, the islands of the Caribbean, then South America. <b>Mexico City</b>, <b>Bogotá</b> and <b>Quito</b> are built high up in the mountains.',
    },
    visual: explorer('americas'),
    note: {
      fr: 'Le pays et sa capitale se ressemblent parfois : le Mexique et Mexico.',
      en: 'A country and its capital sometimes share a name: Mexico and Mexico City.',
    },
  },
  {
    title: { fr: 'L’Afrique', en: 'Africa' },
    body: {
      fr: 'L’Afrique compte 54 pays. En voici quinze, du <b>Maroc</b> jusqu’à l’<b>Afrique du Sud</b>.',
      en: 'Africa has 54 countries. Here are fifteen, from <b>Morocco</b> to <b>South Africa</b>.',
    },
    visual: explorer('africa'),
    note: {
      fr: 'Deux paires faciles : l’Algérie et Alger, la Tunisie et Tunis.',
      en: 'Two easy pairs: Algeria and Algiers, Tunisia and Tunis.',
    },
  },
  {
    title: { fr: 'L’Asie et l’Océanie', en: 'Asia and Oceania' },
    body: {
      fr: 'L’Asie est le plus grand continent. Au sud-est, on arrive en Océanie, avec l’<b>Australie</b> et la <b>Nouvelle-Zélande</b>.',
      en: 'Asia is the largest continent. To the south-east lies Oceania, with <b>Australia</b> and <b>New Zealand</b>.',
    },
    visual: explorer('asia'),
    note: {
      fr: 'Tokyo était autrefois Edo. Son nom d’aujourd’hui veut dire « capitale de l’est ».',
      en: 'Tokyo was once called Edo. Its name today means “eastern capital”.',
    },
  },
  {
    title: { fr: 'Les villes pièges', en: 'The trick cities' },
    body: {
      fr: 'Ces villes sont très connues… mais aucune n’est la capitale de son pays ! Trouve la vraie capitale, puis touche la carte pour vérifier.',
      en: 'These cities are very well known… but none of them is the capital of its country! Work out the real capital, then touch the card to check.',
    },
    visual: lang => <Traps lang={lang} />,
    note: {
      fr: 'Pour retenir les capitales, apprends-en cinq à la fois, cache-les, dis-les de mémoire, puis recommence le lendemain.',
      en: 'To remember capitals, learn five at a time, cover them, say them from memory, then try again the next day.',
    },
  },
];

export default function CapitalsLesson({ onCancel, onStartExercise, color }: {
  onCancel: () => void;
  onStartExercise?: () => void;
  color?: string;
  place?: string;
}) {
  return (
    <LessonPlayer
      title={{ fr: 'Les capitales', en: 'Capital Cities' }}
      color={color ?? geography.color}
      steps={STEPS}
      links={geography.links}
      onStartExercise={onStartExercise}
      onCancel={onCancel}
    />
  );
}
