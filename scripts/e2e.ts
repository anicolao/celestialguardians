const args = process.argv.slice(2),
  cross = args.includes('--cross-browser');
const command = [
  'bun',
  'x',
  'playwright',
  'test',
  ...(cross
    ? ['--project=firefox', '--project=webkit', '--grep-invert', 'four anonymous humans']
    : ['--project=chromium']),
  ...args.filter((a) => a !== '--cross-browser'),
];
const child = Bun.spawn(
  [
    'bun',
    'scripts/firebase.ts',
    'emulators:exec',
    '--only',
    'auth,firestore',
    '--project',
    'demo-celestialguardians',
    command.map((arg) => "'" + arg.replaceAll("'", "'\\''") + "'").join(' '),
  ],
  {
    env: { ...process.env, VITE_USE_FIREBASE_EMULATORS: 'true', VITE_E2E: 'true' },
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  },
);
process.exit(await child.exited);
