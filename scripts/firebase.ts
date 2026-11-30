import { existsSync } from 'node:fs';
const env = { ...process.env };
const java =
  env.JAVA_HOME ??
  (existsSync(`${process.cwd()}/tmp/tools/jre/Contents/Home/bin/java`)
    ? `${process.cwd()}/tmp/tools/jre/Contents/Home`
    : undefined);
if (java) {
  env.JAVA_HOME = java;
  env.PATH = `${java}/bin:${env.PATH}`;
}
const args = process.argv.slice(2);
if (!args.includes('demo-celestialguardians'))
  throw Error('This wrapper runs only the isolated demo project.');
const child = Bun.spawn(['bun', 'x', 'firebase', ...args], {
  env,
  stdout: 'inherit',
  stderr: 'inherit',
  stdin: 'inherit',
});
process.exit(await child.exited);
