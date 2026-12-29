import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';

export function OddOneOut({ question, onAnswer, showFeedback, lastAnswer }) {
  const handleSelect = (option) => {
    onAnswer(option.name, option.isOdd, {
      wineName: option.name,
      categoryId: option.styleId,
      explanation: `${option.isOdd ? 'Correct! ' : ''}${question.oddWine} is the odd one out. The guide lists it under ${question.oddStyle.name} and the others under ${question.mainStyle.name}.`
    });
  };

  return (
    <div className="quiz-mode odd-one-out">
      <div className="question-prompt">
        <h2>Which wine doesn't belong?</h2>
        <p>Three wines share a category in this guide. Find the exception.</p>
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <div className="wine-cards">
        {question.options.map(option => {
          const state = !showFeedback ? '' : option.isOdd ? 'correct' : lastAnswer?.answer === option.name ? 'incorrect' : '';
          return (
            <div className={`wine-card-wrapper ${state}`} key={option.name}>
              <button className={`answer wine-card ${state}`}
                onClick={() => handleSelect(option)} disabled={showFeedback}>
                <span>{option.name}</span>
                {showFeedback && <span className="wine-category">{option.styleName}</span>}
              </button>
              {!showFeedback && <SpeakButton text={option.name} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
