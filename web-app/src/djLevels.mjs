export const LEVELS = [
  { min: 0, max: 99, icon: '🎵', name: 'levelNovato' },
  { min: 100, max: 499, icon: '🎶', name: 'levelAficionado', color: '#87f6d2',
    path: 'M57 15 25 57H46L40 85 76 41H54Z' },
  { min: 500, max: 1999, icon: '🎧', name: 'levelPro', color: '#88cbff',
    path: 'M20 53a30 30 0 0 1 60 0v12q0 10-10 10h-8V49h10a22 22 0 0 0-44 0h10v26H30q-10 0-10-10Z' },
  { min: 2000, max: 4999, icon: '🌀', name: 'levelMaestro', color: '#fc98b4',
    path: 'M50 19a31 31 0 1 1 0 62 31 31 0 1 1 0-62M50 36a14 14 0 1 1 0 28 14 14 0 1 1 0-28M50 45a5 5 0 1 1 0 10 5 5 0 1 1 0-10' },
  { min: 5000, max: Infinity, icon: '👑', name: 'levelLeyenda', color: '#ffcf66',
    path: 'M18 33 37 46 50 23 63 46 82 33 73 65H27ZM28 70H72V77H28Z' },
];

export const getLevelName = (points, t) => t[LEVELS.findLast(level => level.min <= points)?.name || 'levelNovato'];
export const PATCHES = LEVELS.filter(level => level.path);
export const canWearPatch = (earned, min) => PATCHES.some(level => level.min === min && earned >= min);

export function patchImage(min) {
  const patch = PATCHES.find(level => level.min === min);
  if (!patch) return null;
  const { color, path } = patch;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="48" stroke="${color}" stroke-width="4" fill="#171421"/>
      <circle cx="50" cy="50" r="41" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
      <path fill="${color}" fill-rule="evenodd" d="${path}"/>
    </svg>`);
}
