// Copy for each scroll stop. `id` matches the 3D object and the camera stop.
export const SECTIONS = [
  {
    id: 'book', label: 'The ledger', eyebrow: 'A private notebook · Est. 2026',
    title: 'Every thought, kept in order.',
    body: 'Foolscap is a full-stack notes app. Write rich-text notes, find them in a flash, and keep them yours alone.',
    specs: ['React', 'Node.js', 'MySQL'],
  },
  {
    id: 'cards', label: 'The card file', eyebrow: 'Notes, in order',
    title: 'Write, search, sort, carry.',
    body: 'Create, edit and delete notes in a rich-text editor. Search titles and text, sort by recent or A–Z, then export to a file and import it back.',
    specs: ['Rich text', 'Search & sort', 'Export / import'],
  },
  {
    id: 'ink', label: 'The inkwell', eyebrow: 'Written in plain sight',
    title: 'Every action leaves a record.',
    body: 'Pino logs each request, response and user action. A global error handler turns failures into clear messages. Mocha, Jest and SonarQube keep the code honest.',
    specs: ['Pino', 'Error middleware', 'Mocha · Jest', 'SonarQube'],
  },
  {
    id: 'cog', label: 'The gears', eyebrow: 'Always in sync',
    title: 'Change a note once. See it everywhere.',
    body: 'Socket.IO refreshes your notes the moment they change in another tab or on another device.',
    specs: ['Socket.IO', 'Per-user rooms'],
  },
  {
    id: 'lock', label: 'The padlock', eyebrow: 'Yours alone',
    title: 'Private by design.',
    body: 'Sign up, log in and log out. JWT sessions and bcrypt-hashed passwords keep every note private to its owner.',
    specs: ['JWT', 'bcrypt', 'Per-user data'],
  },
];
