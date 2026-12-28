import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import wines from '../../public/data/wines.json'
import { pronunciations } from '../../public/data/pronunciations.json'

const names = wines.styles.flatMap(style => style.wines.map(wine => wine.name))

describe('Wine pronunciations', () => {
  it('matches each wine to its own named MP3 and leaves no orphaned files', () => {
    expect(Object.keys(pronunciations).sort()).toEqual([...names].sort())
    const files = names.map(name => pronunciations[name].audio)
    expect(new Set(files).size).toBe(names.length)
    expect(files.sort()).toEqual(readdirSync('public/audio').filter(file => file.endsWith('.mp3')).sort())
    const clips = new Set()
    for (const name of names) {
      const { simple, audio, lang } = pronunciations[name]
      expect(simple, name).toMatch(/[A-Z]/)
      expect(lang, name).toMatch(/^[a-z]{2}-[A-Z]{2}$/)
      const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
        .replaceAll("'", '').replace(/[^a-z0-9]+/g, '-')
      expect(audio, name).toBe(slug + '.mp3')
      const clip = readFileSync('public/audio/' + audio)
      const hasTag = clip.toString('ascii', 0, 3) === 'ID3'
      const hasFrame = clip[0] === 0xff && (clip[1] & 0xe0) === 0xe0
      expect(hasTag || hasFrame, name).toBe(true)
      clips.add(clip.toString('base64'))
    }
    expect(clips.size).toBe(names.length)
  })

  it('uses the name rather than the catalog country to select backup speech', () => {
    expect(pronunciations['Pinot Gris'].lang).toBe('fr-FR')
    expect(pronunciations['Carménère'].lang).toBe('fr-FR')
    expect(pronunciations['Grüner Veltliner'].lang).toBe('de-AT')
    expect(pronunciations['Touriga Nacional'].lang).toBe('pt-PT')
    expect(pronunciations['Torrontés'].lang).toBe('es-AR')
    expect(pronunciations['Sherry'].lang).toBe('en-US')
    expect(pronunciations['Mencía'].lang).toBe('es-ES')
    expect(pronunciations['Soave'].lang).toBe('it-IT')
    expect(pronunciations['Riesling'].lang).toBe('de-DE')
    expect(pronunciations['Pinotage'].lang).toBe('en-ZA')
  })

  it('explains nasal vowels instead of sounding the c in French Blanc and Franc', () => {
    for (const name of names.filter(name => / (Blanc|Franc)$/.test(name))) {
      expect(pronunciations[name].simple).toMatch(/AH\(n\)$/)
      expect(pronunciations[name].tip).toMatch(/nasal/)
    }
  })
})
