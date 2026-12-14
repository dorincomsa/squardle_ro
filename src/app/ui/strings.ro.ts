/** Every piece of interface copy (Romanian). Components never contain literal text. */
import type { RejectReason } from '../application/game-session';
import type { Layout, Mode, Status } from '../domain/rules';
import type { NoteKind } from './view-model';

/** The game's name. */
export const TITLE = 'Crucis';
/** localStorage key prefix; changing it orphans existing saves. */
export const PREFIX = 'crucis';

const pad = (n: number) => String(n).padStart(2, '0');

export const S = {
  modes: { daily: 'Zilnic', weekly: 'Săptămânal', free: 'Liber' } satisfies Record<Mode, string>,
  layouts: { small: 'Grilă mică (3 + 3 cuvinte)', full: 'Grilă mare (5 + 5 cuvinte)' } satisfies Record<Layout, string>,

  loading: 'Se încarcă…',
  loadError: 'Lista de cuvinte nu a putut fi încărcată.',
  retry: 'Reîncearcă',

  lives: 'Vieți',
  help: 'Cum se joacă',
  close: 'Închide',
  newGame: 'Joc nou',

  /** "2026-12-13" → "13.12.2026"; "2026-W50" → "Săptămâna 50, 2026". */
  period(mode: Mode, id: string, layout: Layout): string {
    if (mode === 'free') return layout === 'small' ? 'Grilă mică' : 'Grilă mare';
    if (mode === 'weekly') {
      const [year, week] = id.split('-W');
      return `Săptămâna ${Number(week)}, ${year}`;
    }
    const [y, m, d] = id.split('-');
    return `${d}.${m}.${y}`;
  },

  reject: {
    short: 'Prea puține litere',
    unknown: 'Cuvântul nu este în listă',
    over: 'Jocul s-a încheiat',
  } satisfies Record<RejectReason, string>,

  result: {
    won: 'Ai câștigat!',
    lost: 'Ai pierdut',
    guesses: (n: number) => `Încercări: ${n}`,
    livesLeft: (n: number) => `Vieți rămase: ${n}`,
    nextIn: (ms: number) => {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return `Următorul joc în ${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    },
    solution: 'Soluția este afișată pe grilă.',
  },

  newGameDialog: {
    title: 'Joc nou',
    choose: 'Alege grila:',
    confirm: 'Jocul curent nu este terminat. Îl abandonezi?',
    abandon: 'Abandonează',
    cancel: 'Anulează',
  },

  keys: { enter: 'Enter', back: '⌫', backLabel: 'Șterge' },

  statusNames: {
    green: 'verde',
    orange: 'portocaliu',
    yellow: 'galben',
    red: 'roșu',
    white: 'alb',
    black: 'negru',
  } satisfies Record<Status, string>,

  noteNames: { known: 'notiță: sigur', guess: 'notiță: presupunere' } satisfies Record<NoteKind, string>,

  helpText: {
    modes: [
      'Zilnic: o grilă nouă în fiecare zi, cu 3 cuvinte pe orizontală și 3 pe verticală, care se întâlnesc pe literele 1, 3 și 5.',
      'Săptămânal: o grilă plină, cu 5 + 5 cuvinte, nouă în fiecare luni.',
      'Liber: oricâte jocuri, pe grila mică sau pe cea mare.',
    ],
    turns:
      'Fiecare încercare este un cuvânt de 5 litere, scris în același timp pe rândul și pe coloana evidențiate. Ordinea perechilor este fixă și se reia de la capăt; perechile rezolvate sunt sărite.',
    colours: {
      green: 'litera este corectă și rămâne fixată',
      orange: 'litera apare și în rând, și în coloană, în altă poziție',
      yellow: 'litera apare doar în rând',
      red: 'litera apare doar în coloană',
      white: 'litera apare în altă parte pe grilă',
      black: 'litera nu apare nicăieri pe grilă',
    } satisfies Record<Status, string>,
    arrows: 'Săgețile arată de câte ori apare litera în rând (◀ ▶) și în coloană (▲ ▼).',
    ring:
      'Literele încercate mai devreme într-o căsuță apar mici, pe margine, în culoarea primită. Fiecare încercare are locul ei pe margine, în sensul acelor de ceasornic din colțul din stânga sus: încercarea 1 în prima căsuță, încercarea 2 în a doua și așa mai departe. După 12 încercări, numărătoarea o ia de la capăt. Click dreapta (sau apăsare lungă) pe o literă de pe tastatură îți arată unde ai mai încercat-o.',
    lives:
      'Începi cu 10 vieți. Fiecare încercare costă o viață, iar fiecare cuvânt completat îți dă una înapoi. Câștigi când toate cuvintele sunt completate și pierzi când rămâi fără vieți.',
    notes:
      'Notițe: click dreapta (sau apăsare lungă) pe o căsuță goală o trece pe rând prin modurile literă sigură (cerc verde), presupunere (cerc albastru) și înapoi la normal. În modul notiță, litera scrisă se notează doar în acea căsuță, iar ⌫ șterge notița; amândouă te întorc la modul normal, la fel ca Enter, Esc sau un click în altă parte. O literă scrisă normal peste o notiță o ascunde.',
    input: 'Scrie fără diacritice: ă, â → a, î → i, ș → s, ț → t.',
  },
} as const;
