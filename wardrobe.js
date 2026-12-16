// Separate clothes, hairstyles, bags and lifestyle activities for male and female students.
const A = (name, shirt, pants, extra = {}) => ({ name, look: Object.assign({ shirt, pants, skirt: false, long: false }, extra) });
export const WARDROBE = {
  male: {
    Outfit: [A('Campus casual', '#F59E0B', '#1f2f4a'), A('Lecture corporate', '#f2f2f2', '#111827'), A('Football jersey', '#16a34a', '#111827'), A('Senator native', '#1e3a8a', '#1e3a8a', { long: true }), A('Friday white native', '#f2f2f2', '#f2f2f2', { long: true })],
    Hairstyle: [['Low cut', 'low'], ['High top', 'tall'], ['Dreads', 'dreads']],
    Bag: [['Backpack', 'back', '#102A43'], ['Black backpack', 'back', '#111111'], ['Side bag', 'hand', '#5a4630'], ['No bag', null, null]]
  },
  female: {
    Outfit: [A('Top and skirt', '#F59E0B', '#1f2f4a', { skirt: true }), A('Lecture corporate', '#f2f2f2', '#111827', { skirt: true }), A('Jeans and top', '#be185d', '#1e3a8a'), A('Ankara gown', '#7c3aed', '#7c3aed', { skirt: true, long: true }), A('Sunday gown', '#dc2626', '#dc2626', { skirt: true, long: true })],
    Hairstyle: [['Braids', 'braids'], ['Puff', 'puff'], ['Long weave', 'long'], ['Low cut', 'low']],
    Bag: [['Handbag', 'hand', '#be185d'], ['Brown handbag', 'hand', '#7c2d12'], ['Backpack', 'back', '#7c3aed'], ['No bag', null, null]]
  }
};
export const defaultLook = (gender) => {
  const w = WARDROBE[gender] || WARDROBE.male;
  return Object.assign({ gender, skin: '#7b4a2e', hair: w.Hairstyle[0][1], bagKind: w.Bag[0][1], bag: w.Bag[0][2] }, w.Outfit[0].look);
};
const LIFE = {
  male: [['Visit the barber', 1000, 45, { hygiene: 15, stress: -8 }], ['Press-ups and workout', 0, 30, { energy: -12, stress: -15, hygiene: -10 }], ['Play video games with the guys', 200, 60, { stress: -20, energy: -5 }]],
  female: [['Make your hair', 2500, 120, { hygiene: 12, stress: -12 }], ['Skincare and self-care', 500, 30, { hygiene: 18, stress: -10 }], ['Gist with your girls', 0, 60, { stress: -18, energy: -4 }]]
};
export function openWardrobe(g, player) {
  const L = g.s.look, w = WARDROBE[L.gender] || WARDROBE.male;
  const wear = () => { player.setLook(L); openWardrobe(g, player); };
  const pick = (title, list, apply) => () => g.ui.menu({ title, text: '', options: list.map((item) => ({ label: item.name || item[0], run: () => { apply(item); wear(); } })) });
  g.ui.menu({ title: L.gender === 'female' ? 'Her wardrobe' : 'His wardrobe', text: 'Dress up or take a break.', options: [
    { label: 'Outfits', run: pick('Outfits', w.Outfit, (o) => Object.assign(L, o.look, { acc: null, pack: null })) },
    { label: 'Hairstyles', run: pick('Hairstyles', w.Hairstyle, (h) => { L.hair = h[1]; }) },
    { label: 'School bag', run: pick('School bag', w.Bag, (b) => { L.bagKind = b[1]; L.bag = b[2]; }) },
    { label: 'Special skins (' + (g.s.coins || 0) + ' coins)', run: () => g.extras.skinMenu(wear) },
    { label: 'Skin tone', run: () => { const t = ['#7b4a2e', '#5a3825', '#3d2416', '#8d5a3b', '#a4693f']; L.skin = t[(t.indexOf(L.skin) + 1) % t.length]; wear(); } },
    { label: 'Lifestyle', run: () => g.ui.menu({ title: 'Lifestyle', text: '', options: LIFE[L.gender === 'female' ? 'female' : 'male'].map(([name, cost, mins, fx]) => ({
      label: name + ' (' + mins + ' min' + (cost ? ', ₦' + cost : '') + ')', run: () => { if (cost && !g.pay(cost)) return; g.ui.fade(); g.advance(mins); Object.keys(fx).forEach((k) => g.mod(k, fx[k])); g.refresh(); g.toast('Done: ' + name + '.', 'good'); } })) }) }
  ] });
}
