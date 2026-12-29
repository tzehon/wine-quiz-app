import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QuickFire } from '../quizModes/QuickFire'

const question = {
  statement: 'Riesling is listed under Aromatic White Wine.',
  isTrue: true,
  wine: { name: 'Riesling', styleId: 'aromatic-white' },
  correctStyle: { name: 'Aromatic White Wine', description: 'Fragrant whites.' },
}

describe('QuickFire', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts down and records exactly one timeout answer', () => {
    const onTimeUp = vi.fn()
    render(
      <QuickFire
        question={question}
        onAnswer={vi.fn()}
        onTimeUp={onTimeUp}
        showFeedback={false}
        darkMode={false}
      />,
    )

    expect(screen.getByRole('timer')).toHaveTextContent('10s')
    act(() => vi.advanceTimersByTime(10_000))

    expect(screen.getByRole('timer')).toHaveTextContent('0s')
    expect(onTimeUp).toHaveBeenCalledOnce()
    expect(onTimeUp).toHaveBeenCalledWith(null, false, {
      wineName: 'Riesling',
      categoryId: 'aromatic-white',
      explanation: "Time's up! The answer was True. Riesling is listed under Aromatic White Wine.",
      note: 'Fragrant whites.',
    })

    act(() => vi.advanceTimersByTime(5_000))
    expect(onTimeUp).toHaveBeenCalledOnce()
  })

  it('stops the timer after a manual answer', () => {
    const onAnswer = vi.fn()
    const onTimeUp = vi.fn()
    render(
      <QuickFire
        question={question}
        onAnswer={onAnswer}
        onTimeUp={onTimeUp}
        showFeedback={false}
        darkMode={false}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'True' }))
    expect(onAnswer).toHaveBeenCalledWith(true, true, expect.objectContaining({
      wineName: 'Riesling',
      categoryId: 'aromatic-white',
    }))

    act(() => vi.advanceTimersByTime(12_000))
    expect(onTimeUp).not.toHaveBeenCalled()
  })

  it('does not start a new timer while feedback is visible', () => {
    const onTimeUp = vi.fn()
    render(
      <QuickFire
        question={question}
        onAnswer={vi.fn()}
        onTimeUp={onTimeUp}
        showFeedback
        darkMode={false}
      />,
    )

    act(() => vi.advanceTimersByTime(12_000))
    expect(screen.getByRole('timer')).toHaveTextContent('10s')
    expect(onTimeUp).not.toHaveBeenCalled()
  })

  it.each([
    [true, true], [true, false], [false, true], [false, false],
  ])('marks a %s statement answered %s without marking untouched choices as mistakes', (isTrue, answer) => {
    const onAnswer = vi.fn()
    const statement = isTrue ? question.statement : 'Riesling is listed under Sparkling Wine.'
    const props = { question: { ...question, isTrue, statement }, onAnswer, onTimeUp: vi.fn() }
    const { container, rerender } = render(<QuickFire {...props} />)
    const buttons = screen.getAllByRole('button')
    const choice = answer ? buttons[0] : buttons[1]
    fireEvent.click(choice)
    fireEvent.click(buttons[0])
    expect(onAnswer).toHaveBeenCalledOnce()
    expect(onAnswer).toHaveBeenCalledWith(answer, answer === isTrue, expect.objectContaining({
      explanation: `${isTrue ? 'True' : 'False'}. Riesling is listed under Aromatic White Wine.`,
    }))
    rerender(<QuickFire {...props} showFeedback lastAnswer={{ answer }} />)
    expect(container.querySelector('.correct')).toHaveTextContent(isTrue ? 'True' : 'False')
    expect(container.querySelectorAll('.incorrect')).toHaveLength(answer === isTrue ? 0 : 1)
    if (answer !== isTrue) expect(choice).toHaveClass('incorrect')
  })

  it('stops input while paused and corrects a false statement on timeout', () => {
    const onTimeUp = vi.fn()
    const onAnswer = vi.fn()
    const props = {
      question: { ...question, isTrue: false, statement: 'Riesling is listed under Sparkling Wine.' },
      onAnswer, onTimeUp,
    }
    const { container, rerender } = render(<QuickFire {...props} paused />)
    act(() => vi.advanceTimersByTime(12_000))
    expect(screen.getByRole('button', { name: 'False' })).toBeDisabled()
    expect(onTimeUp).not.toHaveBeenCalled()
    rerender(<QuickFire {...props} />)
    act(() => vi.advanceTimersByTime(10_000))
    expect(onTimeUp).toHaveBeenCalledWith(null, false, expect.objectContaining({
      explanation: "Time's up! The answer was False. Riesling is listed under Aromatic White Wine.",
    }))
    fireEvent.click(screen.getByRole('button', { name: 'False' }))
    expect(onAnswer).not.toHaveBeenCalled()
    rerender(<QuickFire {...props} showFeedback lastAnswer={{ answer: null }} />)
    expect(container.querySelector('.correct')).toHaveTextContent('False')
    expect(container.querySelector('.incorrect')).toBeNull()
  })
})
