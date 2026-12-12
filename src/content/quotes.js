export const QUOTES = [
  {
    id: 'q-01',
    length: 'short',
    author: 'Edsger W. Dijkstra',
    text: 'Simplicity is prerequisite for reliability.',
  },
  {
    id: 'q-02',
    length: 'short',
    author: 'Donald Knuth',
    text: 'Premature optimization is the root of all evil.',
  },
  {
    id: 'q-03',
    length: 'short',
    author: 'Ken Thompson',
    text: 'When in doubt, use brute force.',
  },
  {
    id: 'q-04',
    length: 'short',
    author: 'Brian Kernighan',
    text: 'Debugging is twice as hard as writing the code in the first place.',
  },
  {
    id: 'q-05',
    length: 'short',
    author: 'Alan Kay',
    text: 'Simple things should be simple, complex things should be possible.',
  },
  {
    id: 'q-06',
    length: 'short',
    author: 'Dieter Rams',
    text: 'Good design is as little design as possible. Less, but better.',
  },
  {
    id: 'q-07',
    length: 'short',
    author: 'Grace Hopper',
    text: 'The most damaging phrase in the language is: we have always done it this way.',
  },
  {
    id: 'q-08',
    length: 'short',
    author: 'Linus Torvalds',
    text: 'Talk is cheap. Show me the code.',
  },
  {
    id: 'q-09',
    length: 'medium',
    author: 'Hal Abelson',
    text: 'Programs must be written for people to read, and only incidentally for machines to execute. Clarity at the keyboard compounds into every module you build.',
  },
  {
    id: 'q-10',
    length: 'medium',
    author: 'Martin Fowler',
    text: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand, and they refine it with steady deliberate practice.',
  },
  {
    id: 'q-11',
    length: 'medium',
    author: 'John Carmack',
    text: 'Focus is a matter of deciding what things you are not going to do. Remove distractions from the loop and raw execution speed follows naturally.',
  },
  {
    id: 'q-12',
    length: 'medium',
    author: 'Fred Brooks',
    text: 'Adding manpower to a late software project makes it later. Small, cohesive teams with shared models move faster than sprawling groups.',
  },
  {
    id: 'q-13',
    length: 'medium',
    author: 'C. A. R. Hoare',
    text: 'There are two ways of constructing a software design: one way is to make it so simple that there are obviously no deficiencies, and the other is to make it so complicated that there are no obvious deficiencies.',
  },
  {
    id: 'q-14',
    length: 'medium',
    author: 'Barbara Liskov',
    text: 'Data abstraction lets you separate how a component is used from how it works internally, making complex programs far easier to reason about and maintain.',
  },
  {
    id: 'q-15',
    length: 'medium',
    author: 'Richard Feynman',
    text: 'What I cannot create, I do not understand. Breaking an idea down to first principles reveals every weak link before you ever rely on it.',
  },
  {
    id: 'q-16',
    length: 'medium',
    author: 'Bruce Lee',
    text: 'I fear not the man who has practiced ten thousand kicks once, but I fear the man who has practiced one kick ten thousand times.',
  },
  {
    id: 'q-17',
    length: 'long',
    author: 'Rob Pike',
    text: 'Data dominates. If you have chosen the right data structures and organized things well, the algorithms will almost always be self-evident. Data structures, not algorithms, are central to programming, and clear thinking begins long before the first keystroke lands on screen.',
  },
  {
    id: 'q-18',
    length: 'long',
    author: 'Douglas Engelbart',
    text: 'The digital revolution is far more significant than the invention of writing or even of printing. When tools respond at the speed of thought, the keyboard ceases to be a barrier and becomes an extension of human memory, synthesis, and craft.',
  },
  {
    id: 'q-19',
    length: 'long',
    author: 'Bjarne Stroustrup',
    text: 'There are only two kinds of languages: the ones people complain about and the ones nobody uses. Every durable tool carries compromises shaped by real constraints, real workloads, and thousands of hours of steady engineering discipline.',
  },
  {
    id: 'q-20',
    length: 'long',
    author: 'Ada Lovelace',
    text: 'The analytical engine weaves algebraic patterns just as the Jacquard loom weaves flowers and leaves. Imagination and rigorous precision are not opposites; together they turn mechanical rules into expressive instruments of discovery.',
  },
  {
    id: 'q-21',
    length: 'long',
    author: 'Niklaus Wirth',
    text: 'Software gets slower faster than hardware gets faster. Respecting memory, avoiding needless layers, and measuring every millisecond keeps software crisp, responsive, and dependable years after its first release.',
  },
  {
    id: 'q-22',
    length: 'long',
    author: 'Antoine de Saint-Exupery',
    text: 'Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away. Stripping away friction lets the essential signal stand clear without noise or ornament.',
  },
  {
    id: 'q-23',
    length: 'long',
    author: 'James Clear',
    text: 'You do not rise to the level of your goals; you fall to the level of your systems. Five minutes of focused rhythm and accurate keystrokes every day outperforms occasional bursts of frantic speed.',
  },
  {
    id: 'q-24',
    length: 'long',
    author: 'Kent Beck',
    text: 'Make it work, make it right, make it fast. Rushing for raw velocity before your accuracy is grounded only teaches your hands to repeat mistakes twice as quickly.',
  },
];

export function getQuote(lengthFilter = 'all', excludeId = null, randomFn = Math.random) {
  const byLength = lengthFilter === 'all'
    ? QUOTES
    : QUOTES.filter((q) => q.length === lengthFilter);
  const pool = byLength.length > 0 ? byLength : QUOTES;
  const filtered = excludeId && pool.length > 1
    ? pool.filter((q) => q.id !== excludeId)
    : pool;
  return filtered[Math.floor(randomFn() * filtered.length)];
}

export function normalizeCustomText(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, '\'')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
