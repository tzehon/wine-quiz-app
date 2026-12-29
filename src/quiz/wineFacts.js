// A grape's historic home and the region illustrating its style may differ.
// Some names have no defensible single country of origin. For those wines
// the question explicitly names the example region.
export function originCountries(wine) {
  const value = wine.askRegion ? wine.example?.country : wine.origin;
  if (typeof value !== 'string') return [];
  // Earlier offline catalogs allowed more than one country per wine.
  return [...new Set(value.split('/').map(name => name.trim()).filter(Boolean))];
}

export function originQuestion(wine) {
  if (wine.askRegion) return `Which country is home to ${wine.example.region}?`;
  if (wine.kind === 'grape') {
    return wine.variety ? `Where did the ${wine.variety} grape originate?` : 'Where did this grape originate?';
  }
  if (wine.kind === 'blend') return 'Where does this blend have its roots?';
  if (wine.kind === 'wine') return 'Which country is this wine from?';
  return 'Which origin does the guide list?';
}

export function originExplanation(wine, countries) {
  const answer = countries.join(' and ');
  if (wine.askRegion) return `${wine.example.region} is in ${answer}.`;
  if (wine.kind === 'grape') return `The ${wine.variety || wine.name} grape originated in ${answer}.`;
  if (wine.kind === 'blend') return `${wine.name} has its roots in ${answer}.`;
  if (wine.kind === 'wine') return `${wine.name} comes from ${answer}.`;
  if (wine.origin === 'Various') return `${wine.name} is made in many countries.`;
  return `${wine.name} is associated with ${answer}.`;
}

export function exampleLocation(wine) {
  return wine.example ? `${wine.example.region}, ${wine.example.country}` : null;
}

export function styleStatement(wine, style) {
  return `${wine.name} is listed under ${style.name}.`;
}
