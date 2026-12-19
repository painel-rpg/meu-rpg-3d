const SAVE_KEY = 'morvathis_celestria_save_v1';

const defaultSave = {
  characterId: 'vandaya',
  regionId: 'barok',
  fragments: 0,
  droppedFragments: null, // { amount, regionId, x, z }
  flasks: 3,
  maxFlasks: 3,
  defeatedBosses: [],
  litGraces: ['barok_coast'],
  questFlags: { metZimmer: false }
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(defaultSave);
    return { ...structuredClone(defaultSave), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultSave);
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Falha ao salvar progresso:', err);
  }
}

export function resetSave() {
  localStorage.removeItem(SAVE_KEY);
  return structuredClone(defaultSave);
}
