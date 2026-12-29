import { SpeakButton } from '../components/SpeakButton';
import { Hint } from './Hint';
import { StyleOptions } from './StyleOptions';
import { exampleLocation, styleStatement } from '../quiz/wineFacts';

export function CategoryMatch({ question, onAnswer, showFeedback, lastAnswer }) {
  const { wine, options } = question;

  const handleSelect = (option) => {
    const style = options.find(candidate => candidate.isCorrect);
    onAnswer(option.id, option.isCorrect, {
      wineName: wine.name,
      categoryId: wine.styleId,
      selectedCategory: option.id,
      explanation: styleStatement(wine, style),
      note: wine.description || style.description
    });
  };

  return (
    <div className="quiz-mode category-match">
      <div className="question-prompt">
        <h2>Which style does the guide list for this example?</h2>
        <div className="wine-name">
          {wine.name}
          <SpeakButton text={wine.name} />
        </div>
        {wine.example && <p>{exampleLocation(wine)}</p>}
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <StyleOptions options={options} onSelect={handleSelect}
        selected={lastAnswer?.answer} showFeedback={showFeedback} />
    </div>
  );
}
