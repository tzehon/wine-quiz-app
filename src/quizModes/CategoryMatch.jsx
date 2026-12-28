import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';
import { StyleOptions } from './StyleOptions';

export function CategoryMatch({ question, onAnswer, showFeedback, lastAnswer }) {
  const { wine, options } = question;

  const handleSelect = (option) => {
    const style = options.find(candidate => candidate.isCorrect);
    onAnswer(option.id, option.isCorrect, {
      wineName: wine.name,
      categoryId: wine.styleId,
      selectedCategory: option.id,
      explanation: `${wine.name} belongs to the ${style.name} category.`,
      note: style.description
    });
  };

  return (
    <div className="quiz-mode category-match">
      <div className="question-prompt">
        <h2>What style is this wine?</h2>
        <div className="wine-name">
          {wine.name}
          <SpeakButton text={wine.name} />
        </div>
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <StyleOptions options={options} onSelect={handleSelect}
        selected={lastAnswer?.answer} showFeedback={showFeedback} />
    </div>
  );
}
