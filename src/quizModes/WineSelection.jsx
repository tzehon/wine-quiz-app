import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';

export function WineSelection({ question, onAnswer, showFeedback }) {
  const [selected, setSelected] = useState(new Set());

  const handleToggle = (wineName) => {
    const next = new Set(selected);
    if (next.has(wineName)) next.delete(wineName);
    else next.add(wineName);
    setSelected(next);
  };

  const handleSubmit = () => {
    const picks = Array.from(selected);
    const missed = question.correctWines.filter(wine => !selected.has(wine));
    const wrongPicks = picks.filter(wine => !question.correctWines.includes(wine));
    const isCorrect = !missed.length && !wrongPicks.length;
    const corrections = [];
    if (missed.length) corrections.push(`You missed ${missed.join(', ')}.`);
    if (wrongPicks.length) corrections.push(`Remove ${wrongPicks.join(', ')}.`);

    onAnswer(picks, isCorrect, {
      categoryId: question.style.id,
      explanation: isCorrect ? 'You found all the matching wines.' : corrections.join(' '),
      note: question.hint
    });
  };

  return (
    <div className="quiz-mode wine-selection">
      <div className="question-prompt">
        <h2>Select {question.correctCount} {question.correctCount === 1 ? 'wine' : 'wines'} in this category</h2>
        <div className="category-badge">
          <span className="category-dot" style={{ background: question.style.color }} />
          {question.style.name}
        </div>
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <div className="checkbox-grid">
        {question.options.map(option => {
          const checked = selected.has(option.name);
          const state = showFeedback
            ? option.isCorrect ? 'correct' : checked ? 'incorrect' : ''
            : checked ? 'selected' : '';
          return (
            <div key={option.name} className={`checkbox-option ${state}`}>
              <label>
                <input type="checkbox" checked={checked}
                  onChange={() => handleToggle(option.name)} disabled={showFeedback} />
                <span>{option.name}</span>
              </label>
              {state === 'correct' && <Check aria-label="Correct wine" />}
              {state === 'incorrect' && <X aria-label="Incorrect wine" />}
              {!showFeedback && <SpeakButton text={option.name} />}
            </div>
          );
        })}
      </div>
      {!showFeedback && (
        <button className="primary-btn submit-btn" onClick={handleSubmit} disabled={selected.size === 0}>
          Submit ({selected.size} selected)
        </button>
      )}
    </div>
  );
}
