import { describe, expect, it } from 'vitest'
import wineData from '../../public/data/wines.json'
import { generateQuizQuestions, getOptionCount } from '../quiz/generateQuizQuestions'
import { exampleLocation, originCountries, originExplanation, originQuestion } from '../quiz/wineFacts'

const { styles } = wineData
const wines = styles.flatMap(style => style.wines)
const findWine = name => wines.find(wine => wine.name === name)

function round(mode, difficulty) {
  return generateQuizQuestions({
    selectedModes: [mode],
    selectedCategories: styles.map(style => style.id),
    questionCount: wines.length,
    wineData,
    difficulty,
    rng: () => 0.4,
  })
}

describe('Wine facts', () => {
  it('gives every wine a distinct description and a specific regional example', () => {
    expect(new Set(wines.map(wine => wine.description)).size).toBe(wines.length)
    for (const wine of wines) {
      expect(wine.description, wine.name).toMatch(/\S+\.$/)
      expect(['wine', 'grape', 'blend', 'style']).toContain(wine.kind)
      expect(wine.example.region, wine.name).toMatch(/\S/)
      expect(wine.example.country, wine.name).toMatch(/\S/)
      expect(wine.origin, wine.name).not.toBe('Various')
    }
  })

  it.each([
    ['Malbec', 'France', 'Mendoza, Argentina'],
    ['Carménère', 'France', 'Colchagua Valley, Chile'],
    ['Pinot Gris', 'France', 'Veneto, Italy'],
    ['Petite Sirah', 'France', 'California, USA'],
    ['Zinfandel', 'Croatia', 'California, USA'],
    ['Mourvèdre', 'Spain', 'Jumilla, Spain'],
    ['Pinotage', 'South Africa', 'Stellenbosch, South Africa'],
  ])('keeps the origin of %s separate from a growing region', (name, country, example) => {
    const wine = findWine(name)
    expect(originCountries(wine)).toEqual([country])
    expect(originQuestion(wine)).toBe('Where did this grape originate?')
    expect(exampleLocation(wine)).toBe(example)
  })

  it.each([
    ['Albariño', 'Rías Baixas', 'Spain'],
    ['Grüner Veltliner', 'Wachau', 'Austria'],
    ['Gewürztraminer', 'Alsace', 'France'],
    ['Muscat Blanc', 'Samos', 'Greece'],
    ['Rosé', 'Provence', 'France'],
  ])('asks a regional question for %s without asserting a single birthplace', (name, region, country) => {
    const wine = findWine(name)
    expect(originQuestion(wine)).toContain(region)
    expect(originCountries(wine)).toEqual([country])
    expect(originExplanation(wine, [country])).toBe(`${region} is in ${country}.`)
  })

  it('distinguishes dry fortified wines from sweet wines made without fortification', () => {
    const style = styles.find(style => style.id === 'dessert')
    expect(style.name).toBe('Sweet or Fortified Wine')
    for (const name of ['Madeira', 'Marsala', 'Sherry']) {
      expect(style.wines.find(wine => wine.name === name).description).toMatch(/dry/i)
    }
    expect(findWine('Sauternes').description).toContain('without fortification')
    expect(findWine('Port').description).toContain('grape spirit')
  })

  it('uses the stated example when a wine comes in different styles', () => {
    const category = name => styles.find(style => style.wines.some(wine => wine.name === name)).id
    expect(category('Valpolicella Blend')).toBe('light-red')
    expect(category('Zinfandel')).toBe('full-red')
    expect(category('Pinot Gris')).toBe('light-white')
    expect(category('Chardonnay')).toBe('full-white')
    expect(styles.find(style => style.id === 'full-red').description).not.toMatch(/opaque/i)
  })

  it.each(['easy', 'medium', 'hard'])('offers only countries and one correct choice per wine on %s', difficulty => {
    const questions = round('origin-match', difficulty)
    expect(new Set(questions.map(q => q.wine.name)).size).toBe(wines.length)
    const countries = new Set([
      'Argentina', 'Austria', 'Croatia', 'France', 'Germany', 'Greece',
      'Italy', 'Portugal', 'South Africa', 'Spain',
    ])
    for (const { wine, options, correctOrigins } of questions) {
      const answer = wine.askRegion ? wine.example.country : wine.origin
      expect(correctOrigins, wine.name).toEqual([answer])
      expect(options.filter(option => option.isCorrect)).toEqual([{ origin: answer, isCorrect: true }])
      expect(new Set(options.map(option => option.origin)).size).toBe(getOptionCount(difficulty))
      expect(options.every(option => countries.has(option.origin))).toBe(true)
      expect(originExplanation(wine, correctOrigins)).toContain(answer)
    }
  })

  it('accepts earlier offline data with more than one listed country', () => {
    const cached = { name: 'Pinot Gris', origin: 'France / Italy / France' }
    expect(originCountries(cached)).toEqual(['France', 'Italy'])
    expect(originQuestion(cached)).toContain('guide')
    expect(originExplanation(cached, originCountries(cached))).toContain('France and Italy')
    expect(exampleLocation(cached)).toBeNull()
    expect(originCountries({ askRegion: true })).toEqual([])
    expect(originExplanation({ name: 'Rosé', origin: 'Various' }, ['Various'])).toContain('many countries')
  })
})
