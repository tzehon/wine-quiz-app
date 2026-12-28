import { Hint } from './Hint';
import { StyleOptions } from './StyleOptions';

export function DescriptionMatch({ question, onAnswer, showFeedback, lastAnswer }) {
  const handleSelect = (option) => {
    onAnswer(option.id, option.isCorrect, {
      categoryId: question.style.id,
      explanation: `This describes ${question.style.name}.`,
      note: question.hint
    });
  };

  return (
    <div className="quiz-mode description-match">
      <div className="question-prompt">
        <h2>Which wine style matches this description?</h2>
        <p className="description-card">{question.description}</p>
      </div>
      {!showFeedback && <Hint>{question.hint}</Hint>}
      <StyleOptions options={question.options} onSelect={handleSelect}
        selected={lastAnswer?.answer} showFeedback={showFeedback} />
    </div>
  );
}
