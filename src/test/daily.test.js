import { describe, expect, it } from 'vitest'
import { generateQuizQuestions } from '../quiz/generateQuizQuestions'
import { dailyRandom, DAILY_COUNT } from '../quiz/daily'
import { QUIZ_MODE_IDS } from '../quiz/quizModes'
import wineData from '../../public/data/wines.json'

function questions(day, modes = QUIZ_MODE_IDS, count = DAILY_COUNT) {
  return generateQuizQuestions({
    selectedModes: modes,
    selectedCategories: wineData.styles.map(style => style.id),
    questionCount: count,
    wineData,
    rng: dailyRandom(day),
  })
}

describe('Daily questions and variety', () => {
  it('reproduces the daily set on reload and rotates it on a new day', () => {
    const today = questions('2026-12-31')
    expect(today).toHaveLength(5)
    expect(today).toEqual(questions('2026-12-31'))
    expect(today).not.toEqual(questions('2027-01-01'))
    expect(new Set(today.map(question => question.mode)).size).toBe(5)
  })

  it('honors enabled modes and uses all eligible wines before repeating a target', () => {
    const modes = ['category-match', 'origin-match', 'quick-fire']
    const round = questions('2026-12-31', modes, 60)
    expect(round.every(question => modes.includes(question.mode))).toBe(true)
    expect(new Set(round.slice(0, 55).map(question => question.wine.name)).size).toBe(55)
    expect(new Set(round.slice(55).map(question => question.wine.name)).size).toBe(5)
  })

  it('cycles through style clues without repeats in short sessions', () => {
    const round = questions('2026-12-31', ['description-match'], 10)
    expect(new Set(round.slice(0, 9).map(question => question.description)).size).toBe(9)
  })
})
