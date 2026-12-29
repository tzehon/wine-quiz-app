import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateQuizQuestions } from '../quiz/generateQuizQuestions'
import { App } from '../components/App'
import { QuizEngine } from '../components/QuizEngine'
import { QuizResults } from '../components/QuizResults'
import wineData from '../../public/data/wines.json'
import pronunciationData from '../../public/data/pronunciations.json'
import { createDefaultProgress } from '../utils/progressSchema'

const button = name => screen.getByRole('button', { name })
const wines = wineData.styles.flatMap(style => style.wines)
const expectedCountry = wine => wine.askRegion ? wine.example.country : wine.origin
const readProgress = () => JSON.parse(localStorage.getItem('wineQuizProgress'))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Practice sessions', () => {
  it('completes a daily round, saves a missed wine, and retries only its original question', async () => {
    const user = userEvent.setup()
    const progress = createDefaultProgress()
    progress.settings.enabledModes = ['origin-match']
    localStorage.setItem('wineQuizProgress', JSON.stringify(progress))
    vi.stubGlobal('fetch', vi.fn(async url => ({
      ok: true,
      json: async () => url === '/data/wines.json' ? wineData : pronunciationData,
    })))
    const { container } = render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Start daily quiz' }))
    let missed, missedPrompt
    for (let index = 0; index < 5; index++) {
      expect(screen.getByText(`${index + 1} / 5`)).toBeInTheDocument()
      const name = container.querySelector('.wine-name').textContent
      const wine = wines.find(wine => wine.name === name)
      if (index === 0) {
        missed = wine
        missedPrompt = container.querySelector('.question-prompt h2').textContent
      }
      const choice = [...container.querySelectorAll('.origin-btn')].find(option => {
        const correct = option.querySelector('.origin-name').textContent === expectedCountry(wine)
        return index === 0 ? !correct : correct
      })
      await user.click(choice)
      expect(screen.getByRole('status')).toHaveTextContent(index === 0 ? 'Incorrect' : 'Correct!')
      await user.click(button(index === 4 ? 'See Results' : 'Next Question'))
    }
    expect(screen.getByRole('heading', { name: 'Daily quiz complete' })).toBeInTheDocument()
    expect(screen.getByText('80%')).toBeInTheDocument()
    await user.click(button('Add to study list'))
    expect(button('On study list')).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('Retry Mistakes'))
    expect(screen.getByText('1 / 1')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: missedPrompt })).toBeInTheDocument()
    expect(screen.getByText(missed.name)).toBeInTheDocument()
    await user.click(button(expectedCountry(missed)))
    await user.click(button('See Results'))
    expect(screen.getByText('100%')).toBeInTheDocument()
    await user.click(button('Go Home'))
    expect(screen.getByText(/first score today was 4\/5/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Quick Fire/ })).not.toBeInTheDocument()
    await waitFor(() => expect(readProgress().stats.totalQuizzes).toBe(2))
    expect(readProgress().stats.lastDaily.score).toBe(4)
    expect(readProgress().stats.byMode['origin-match']).toEqual({ correct: 5, answered: 6 })
    expect(readProgress().wineProgress[missed.name].studyStatus).toBe('needs-study')
    await user.click(button('Progress'))
    expect(screen.getByText('5 of 6 correct')).toBeInTheDocument()
    await user.click(button('Practice Origin Match'))
    expect(screen.getByText('1 / 10')).toBeInTheDocument()
    await user.click(button('Exit'))
    await user.click(button('Study'))
    await user.click(button(/Study list/))
    await user.click(button('Quiz this wine'))
    expect(screen.getByText(missed.name)).toBeInTheDocument()
    expect(screen.getByText('Which style does the guide list for this example?')).toBeInTheDocument()
  }, 15000)

  it('retries style descriptions with fresh choices and no answer revealed in advance', async () => {
    const user = userEvent.setup()
    const onAnswer = vi.fn()
    const style = wineData.styles[0]
    const options = wineData.styles.slice(0, 3).map(candidate => ({
      ...candidate, isCorrect: candidate === style,
    }))
    render(<QuizEngine sessionKind="retry" retryQuestions={[{
      id: 'q', mode: 'description-match', description: style.description, style, options, hint: 'Think bubbles.',
    }]} onAnswer={onAnswer} />)
    await user.click(button('Show Hint'))
    expect(screen.getByText('Think bubbles.')).toBeVisible()
    await user.click(button('Hide Hint'))
    await user.click(button(options[1].name))
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: false }))
    expect(screen.getByRole('status')).toHaveTextContent('This describes Sparkling Wine.')
  })

  it('offers study links only for omitted or misclassified multi-select wines', async () => {
    const user = userEvent.setup()
    const onMarkStudyStatus = vi.fn()
    const question = {
      id: 'select', mode: 'wine-selection', style: { name: 'Sparkling' },
      options: [
        { name: 'Cava', isCorrect: true }, { name: 'Prosecco', isCorrect: true },
        { name: 'Merlot', isCorrect: false }, { name: 'Syrah', isCorrect: false },
      ],
    }
    render(<QuizResults
      results={{ total: 1, score: 0, answers: [{ question, answer: ['Merlot', 'Prosecco'], isCorrect: false }] }}
      wineProgress={{ Cava: { studyStatus: 'needs-study' } }} onMarkStudyStatus={onMarkStudyStatus} />)
    await user.click(button(/On study list · Cava/))
    expect(onMarkStudyStatus).toHaveBeenCalledWith('Cava', null)
    await user.click(button(/Add to study list · Merlot/))
    expect(onMarkStudyStatus).toHaveBeenCalledWith('Merlot', 'needs-study')
    expect(screen.getAllByRole('button', { name: /study list/i })).toHaveLength(2)
  })

  it('carries the corrected answers and original context into review for all six modes', () => {
    vi.useFakeTimers()
    const question = (mode, ...selectedCategories) => generateQuizQuestions({
      selectedModes: [mode], selectedCategories, wineData, questionCount: 1, rng: () => 0,
    })[0]
    const questions = [
      question('quick-fire', 'light-red'),
      question('wine-selection', 'sparkling'),
      question('odd-one-out', 'sparkling', 'rose'),
      question('origin-match', 'rose'),
      question('category-match', 'light-white'),
      question('description-match', 'dessert'),
    ]
    const onComplete = vi.fn()
    const onAnswer = vi.fn()
    const { container, rerender } = render(
      <QuizEngine sessionKind="retry" retryQuestions={questions} onAnswer={onAnswer} onComplete={onComplete} />,
    )
    const next = () => fireEvent.click(container.querySelector('.next-btn'))
    const choose = label => fireEvent.click(screen.getByText(label, { selector: '.answer span' }))
    act(() => vi.advanceTimersByTime(10_000))
    next()
    fireEvent.click(screen.getByLabelText('Cava'))
    const wrongPick = questions[1].options.find(o => !o.isCorrect).name
    fireEvent.click(screen.getByLabelText(wrongPick))
    fireEvent.click(screen.getByText('Submit (2 selected)'))
    const feedback = container.querySelector('.feedback-panel [role=status]')
    expect(feedback).toHaveTextContent('You missed')
    expect(feedback).toHaveTextContent(`Remove ${wrongPick}.`)
    next()
    choose(questions[2].options.find(o => !o.isOdd).name)
    next()
    choose(questions[3].options.find(o => !o.isCorrect).origin)
    next()
    for (const q of questions.slice(4)) {
      choose(q.options.find(o => !o.isCorrect).name)
      next()
    }
    expect(onAnswer).toHaveBeenCalledTimes(6)
    const [results] = onComplete.mock.calls[0]
    expect(results.score).toBe(0)
    rerender(<QuizResults results={results} sessionKind="retry" />)
    const cards = container.querySelectorAll('article')
    expect(cards).toHaveLength(6)
    expect(cards[0]).toHaveTextContent('Your answer · Out of time')
    expect(cards[0]).toHaveTextContent('False. Gamay is listed under Light-Bodied Red Wine.')
    expect(cards[1]).toHaveTextContent('The matches are')
    for (const name of ['Champagne', 'Cava', 'Lambrusco', 'Prosecco']) expect(cards[1]).toHaveTextContent(name)
    for (const option of questions[2].options) expect(cards[2]).toHaveTextContent(option.name)
    expect(cards[2]).toHaveTextContent('Rosé is the odd one out')
    expect(cards[3]).toHaveTextContent('Which country is home to Provence?')
    expect(cards[3]).toHaveTextContent('Provence is in France.')
    expect(cards[4]).toHaveTextContent('Rías Baixas, Spain')
    expect(cards[4]).toHaveTextContent('Albariño is listed under Light-Bodied White Wine.')
    expect(cards[5]).toHaveTextContent('This describes Sweet or Fortified Wine.')
  })
})
