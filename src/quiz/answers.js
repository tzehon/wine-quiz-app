const list = new Intl.ListFormat('en', { type: 'conjunction' });

// Use the same wording for a choice, its correction and the results page.
export function answerLabel(question, answer) {
  if (answer === null) return 'Out of time';
  if (typeof answer === 'boolean') return answer ? 'True' : 'False';
  if (Array.isArray(answer)) return list.format(answer);
  return question.options?.find(option => option.id === answer)?.name ?? answer;
}

// Answer order changes on retries. Only the membership of each set matters.
export function gradeSelection(correctWines, selected) {
  const missed = correctWines.filter(wine => !selected.has(wine));
  const wrongPicks = [...selected].filter(wine => !correctWines.includes(wine));
  const matches = correctWines.length === 1 ? 'The match is' : 'The matches are';
  const explanation = [`${matches} ${list.format(correctWines)}.`];
  if (missed.length && missed.length < correctWines.length) {
    explanation.push(`You missed ${list.format(missed)}.`);
  }
  if (wrongPicks.length) explanation.push(`Remove ${list.format(wrongPicks)}.`);

  return {
    isCorrect: !missed.length && !wrongPicks.length,
    explanation: explanation.join(' ')
  };
}
