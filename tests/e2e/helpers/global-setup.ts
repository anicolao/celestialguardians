export default async function globalSetup() {
  const url =
    'http://127.0.0.1:18299/emulator/v1/projects/demo-celestialguardians/databases/(default)/documents';
  const response = await fetch(url, { method: 'DELETE' });
  if (!response.ok) throw Error('An isolated demo Firestore emulator is required.');
}
