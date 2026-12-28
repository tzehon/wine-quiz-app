import { Check, X } from 'lucide-react';

export function StyleOptions({ options, onSelect, showFeedback, selected }) {
  return (
    <div className="options-grid">
      {options.map(option => {
        const state = !showFeedback ? '' : option.isCorrect ? 'correct' : selected === option.id ? 'incorrect' : '';
        return (
          <button key={option.id} className={`answer option-btn ${state}`}
            onClick={() => onSelect(option)} disabled={showFeedback}>
            <span className="category-dot" style={{ backgroundColor: option.color }} />
            <span className="option-text">{option.name}</span>
            {state === 'correct' && <Check aria-label="Correct answer" />}
            {state === 'incorrect' && <X aria-label="Your answer" />}
          </button>
        );
      })}
    </div>
  );
}
