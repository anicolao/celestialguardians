export const normalizeCode = (value: string) => value.trim().toUpperCase();
export function readLaunch(search: string) {
  const p = new URLSearchParams(search),
    mode = p.get('launch'),
    table = normalizeCode(p.get('table') ?? '');
  if (mode !== null && mode !== 'create' && mode !== 'join')
    throw Error('This invitation needs a create or join instruction.');
  if ((table && !/^[A-F0-9]{8}$/.test(table)) || (mode && !table))
    throw Error('Use an eight-character hexadecimal table code.');
  const name = (p.get('name') ?? '').trim().slice(0, 24);
  if (mode && !name) throw Error('This invitation needs a player name.');
  return { mode, table, name };
}
