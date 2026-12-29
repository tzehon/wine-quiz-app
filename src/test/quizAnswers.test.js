import { describe, expect, it } from 'vitest'
import answerKey from '../../docs/quiz-answer-key.tsv?raw'
import wineData from '../../public/data/wines.json'
import { generateQuizQuestions, generateReviewQuestions } from '../quiz/generateQuizQuestions'
import { dailyRandom } from '../quiz/daily'
import { gradeSelection } from '../quiz/answers'
import { originExplanation, originQuestion } from '../quiz/wineFacts'

// Keep these expectations independent of the catalog used to build the questions.
const rows = answerKey.trimEnd().split(/\r?\n/).slice(1)
const answers = new Map(rows.map(row => {
  const [name, style, prompt, country] = row.split('\t')
  return [name, { style, prompt, country }]
}))
const clues = [
  ['Sparkling Wine', /bubbles/i],
  ['Light-Bodied White Wine', /whites feel light/i],
  ['Full-Bodied White Wine', /whites.*weighty/i],
  ['Aromatic White Wine', /pronounced aromas/i],
  ['Rosé Wine', /pink wines/i],
  ['Light-Bodied Red Wine', /reds feel light/i],
  ['Medium-Bodied Red Wine', /reds.*moderate weight/i],
  ['Full-Bodied Red Wine', /reds feel rich and substantial/i],
  ['Sweet or Fortified Wine', /sweetness.*grape spirit/i],
]
const names = [...answers.keys()]
const allCategoryIds = wineData.styles.map(style => style.id)
const round = (mode, questionCount, difficulty = 'medium', rng = dailyRandom('2026-12-29')) =>
  generateQuizQuestions({ wineData, selectedCategories: allCategoryIds, selectedModes: [mode], questionCount, difficulty, rng })

function checkOptions(question, count, correctName) {
  const { options } = question
  expect(new Set(options.map(o => o.name ?? o.origin)).size).toBe(count)
  expect(options.filter(o => o.isCorrect).map(o => o.name ?? o.origin)).toEqual([correctName])
  if (question.mode !== 'origin-match') {
    expect(options.find(o => o.id === question.correctAnswer)?.name).toBe(correctName)
  }
}

describe('Quiz answer key', () => {
  it('has exactly one entry per wine and one clue per style', () => {
    const catalog = wineData.styles.flatMap(style => style.wines.map(wine => wine.name))
    expect(rows).toHaveLength(answers.size)
    expect([...names].sort()).toEqual(catalog.sort())
    expect(clues.map(([name]) => name).sort()).toEqual(wineData.styles.map(s => s.name).sort())
  })

  it.each([['easy', 3], ['medium', 4], ['hard', 5]])('checks every single-choice question on %s', (difficulty, count) => {
    const review = generateReviewQuestions({ wineData, wineNames: names, difficulty })
    const categories = round('category-match', names.length, difficulty)
    const origins = round('origin-match', names.length, difficulty)
    for (const set of [review, categories, origins]) {
      expect(set.map(q => q.wine.name).sort()).toEqual([...names].sort())
    }
    for (const q of [...categories, ...review]) {
      checkOptions(q, count, answers.get(q.wine.name).style)
    }
    for (const q of origins) {
      const { country, prompt } = answers.get(q.wine.name)
      checkOptions(q, count, country)
      expect(q.correctOrigins).toEqual([country])
      expect(originQuestion(q.wine), q.wine.name).toBe(prompt)
      expect(originExplanation(q.wine, q.correctOrigins)).toContain(country)
    }
    const descriptions = round('description-match', clues.length, difficulty)
    expect(new Set(descriptions.map(q => q.style.name)).size).toBe(clues.length)
    for (const q of descriptions) {
      const matches = clues.filter(([, clue]) => clue.test(q.description))
      expect(matches).toHaveLength(1)
      checkOptions(q, count, matches[0][0])
      expect(q.style.name).toBe(matches[0][0])
    }
  })

  it('identifies the specific Torrontés variety before asking for its origin', () => {
    const q = round('origin-match', names.length).find(q => q.wine.name === 'Torrontés')
    expect(originQuestion(q.wine)).toContain('Torrontés Riojano')
    expect(originExplanation(q.wine, q.correctOrigins)).toContain('Torrontés Riojano grape originated in Argentina')
  })

  it('checks all true and false Quick Fire statements for each wine and style', () => {
    const statements = new Map()
    const rng = dailyRandom('2026-12-29')
    // Draw from the real generator, including its random false categories.
    for (let i = 0; i < 300 && statements.size < names.length * clues.length; i++) {
      for (const q of round('quick-fire', names.length, 'medium', rng)) {
        statements.set(q.statement, q)
      }
    }
    for (const [name, { style }] of answers) {
      for (const [candidate] of clues) {
        const text = `${name} is listed under ${candidate}.`
        const q = statements.get(text)
        expect(q?.isTrue, text).toBe(candidate === style)
        expect(q.correctStyle.name).toBe(style)
      }
    }
  })

  it('checks each Wine Selection group and every possible subset of its choices', () => {
    const questions = round('wine-selection', clues.length)
    expect(new Set(questions.map(q => q.style.name)).size).toBe(clues.length)
    for (const q of questions) {
      const choices = q.options.map(o => o.name)
      const matches = choices.filter(name => answers.get(name).style === q.style.name)
      expect(new Set(choices).size).toBe(choices.length)
      expect(q.correctCount).toBeGreaterThan(0)
      expect(q.correctCount).toBeLessThan(choices.length)
      expect(q.correctCount).toBe(matches.length)
      expect(q.correctWines).toEqual(matches)
      expect(q.options.filter(o => o.isCorrect).map(o => o.name)).toEqual(matches)
      for (let mask = 0; mask < 2 ** choices.length; mask++) {
        const picks = choices.filter((_, i) => mask & (1 << i)).reverse()
        const expected = picks.length === matches.length && picks.every(name => matches.includes(name))
        expect(gradeSelection(q.correctWines, new Set(picks)).isCorrect).toBe(expected)
      }
    }
  })

  it('identifies a unique exception in every eligible Odd One Out group', () => {
    const groups = clues.filter(([style]) => names.filter(name => answers.get(name).style === style).length >= 3)
    const questions = round('odd-one-out', groups.length)
    expect(new Set(questions.map(q => q.mainStyle.name)).size).toBe(groups.length)
    for (const q of questions) {
      const options = q.options.map(o => o.name)
      expect(new Set(options).size).toBe(4)
      const others = options.filter(name => answers.get(name).style !== q.mainStyle.name)
      expect(others).toEqual([q.oddWine])
      expect(answers.get(q.oddWine).style).toBe(q.oddStyle.name)
      expect(q.options.filter(o => o.isOdd).map(o => o.name)).toEqual(others)
      for (const o of q.options) expect(o.styleName).toBe(answers.get(o.name).style)
    }
  })
})
