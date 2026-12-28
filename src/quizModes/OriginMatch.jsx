import { Check, X } from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';

const flags = {
  Spain: '🇪🇸', France: '🇫🇷', Italy: '🇮🇹', Germany: '🇩🇪', Austria: '🇦🇹',
  USA: '🇺🇸', Chile: '🇨🇱', Argentina: '🇦🇷', Portugal: '🇵🇹', Australia: '🇦🇺',
  'New Zealand': '🇳🇿', 'South Africa': '🇿🇦', Croatia: '🇭🇷'
};

export function OriginMatch({ question, onAnswer, showFeedback, lastAnswer }) {
  const handleSelect = (option) => {
    onAnswer(option.origin, question.correctOrigins.includes(option.origin), {
      wineName: question.wine.name,
      categoryId: question.wine.styleId,
      explanation: question.wine.origin === 'Various'
        ? `${question.wine.name} is made in many countries.`
        : `${question.wine.name} is associated with ${question.correctOrigins.join(' and ')}.`,
      note: question.hint
    });
  };

  return (
    <div className="quiz-mode origin-match">
      <div className="question-prompt">
        <h2>Where does this wine originate?</h2>
        <div className="wine-name">
          {question.wine.name}
          <SpeakButton text={question.wine.name} />
        </div>
        {question.correctOrigins.length > 1 && <p>Choose any one of its origins.</p>}
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <div className="origin-options">
        {question.options.map(option => {
          const state = !showFeedback ? '' : option.isCorrect ? 'correct' : lastAnswer?.answer === option.origin ? 'incorrect' : '';
          return (
            <button key={option.origin} className={`answer origin-btn ${state}`}
              onClick={() => handleSelect(option)} disabled={showFeedback}>
              <span className="origin-flag" aria-hidden="true">{flags[option.origin] || '🌍'}</span>
              <span className="origin-name">{option.origin}</span>
              {state === 'correct' && <Check aria-label="Correct answer" />}
              {state === 'incorrect' && <X aria-label="Your answer" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
