import { Check, X } from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';
import { originExplanation, originQuestion } from '../quiz/wineFacts';

const flags = {
  Spain: '🇪🇸', France: '🇫🇷', Italy: '🇮🇹', Germany: '🇩🇪', Austria: '🇦🇹',
  USA: '🇺🇸', Chile: '🇨🇱', Argentina: '🇦🇷', Portugal: '🇵🇹', Australia: '🇦🇺',
  'New Zealand': '🇳🇿', 'South Africa': '🇿🇦', Croatia: '🇭🇷', Greece: '🇬🇷'
};

export function OriginMatch({ question, onAnswer, showFeedback, lastAnswer }) {
  const handleSelect = (option) => {
    onAnswer(option.origin, question.correctOrigins.includes(option.origin), {
      wineName: question.wine.name,
      categoryId: question.wine.styleId,
      explanation: originExplanation(question.wine, question.correctOrigins),
      note: question.wine.description || question.hint
    });
  };

  return (
    <div className="quiz-mode origin-match">
      <div className="question-prompt">
        <h2>{originQuestion(question.wine)}</h2>
        <div className="wine-name">
          {question.wine.name}
          <SpeakButton text={question.wine.name} />
        </div>
        {question.correctOrigins.length > 1 && <p>Choose any one of the listed countries.</p>}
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
