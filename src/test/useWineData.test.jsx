import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import wineData from '../../public/data/wines.json'
import pronunciationData from '../../public/data/pronunciations.json'
import { useWineData } from '../hooks/useWineData'

function mockData(wines = wineData) {
  vi.stubGlobal('fetch', vi.fn(async url => ({
    ok: true,
    json: async () => url === '/data/wines.json' ? wines : pronunciationData,
  })))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Wine library', () => {
  it('replaces broken caches and makes fresh study data available', async () => {
    localStorage.setItem('wineDataCache', '{broken')
    localStorage.setItem('pronunciationCache', 'malformed')
    mockData()
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.getAllWines()).toHaveLength(55)
    expect(result.current.getAllStyles()).toEqual(wineData.styles)
    expect(result.current.getStyle('rose').name).toBe('Rosé Wine')
    expect(result.current.getWinesByStyle('rose')).toHaveLength(1)
    expect(result.current.getPronunciation('Cava')).toBe('KAH-bah')
    expect(result.current.getAllOrigins()).toContain('Croatia')
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(wineData)
  })

  it('keeps a cached catalog available offline, even with a missing pronunciation cache', async () => {
    localStorage.setItem('wineDataCache', JSON.stringify(wineData))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const { result } = renderHook(useWineData)
    expect(result.current.wineData).toEqual(wineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.getAllWines()).toHaveLength(55)
    expect(result.current.getPronunciation('Cava')).toBeNull()
    mockData()
    await act(() => result.current.refresh())
    expect(result.current.getPronunciation('Cava')).toBe('KAH-bah')
    expect(result.current.error).toBeNull()
  })

  it('never replaces usable saved data with invalid new data', async () => {
    localStorage.setItem('wineDataCache', JSON.stringify(wineData))
    mockData({ styles: [{}] })
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.wineData).toEqual(wineData)
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(wineData)
  })

  it.each([
    ['a duplicate wine', ([first, second]) => { second.wines[0].name = first.wines[0].name.toLowerCase() }],
    ['two identically named choices', ([first, second]) => { second.name = first.name }],
    ['one clue with two answers', ([first, second]) => { second.description = first.description }],
    ['a missing origin', ([first]) => { first.wines[0].origin = ' / ' }],
  ])('preserves the valid answer key when a refresh contains %s', async (_, damage) => {
    localStorage.setItem('wineDataCache', JSON.stringify(wineData))
    const broken = structuredClone(wineData)
    damage(broken.styles)
    mockData(broken)
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.wineData).toEqual(wineData)
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(wineData)
  })

  it('keeps the legacy library if a regional question has no country, then updates on retry', async () => {
    const legacy = {
      styles: wineData.styles.map(style => ({
        ...style,
        wines: style.wines.map(({ name, origin }) => ({ name, origin })),
      })),
    }
    localStorage.setItem('wineDataCache', JSON.stringify(legacy))
    const broken = structuredClone(wineData)
    broken.styles.find(style => style.id === 'rose').wines[0].example.country = ''
    mockData(broken)
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.wineData).toEqual(legacy)
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(legacy)
    mockData()
    await act(() => result.current.refresh())
    expect(result.current.wineData).toEqual(wineData)
    expect(result.current.getAllOrigins()).not.toContain('Worldwide')
  })

  it('allows retry after a failed first visit and still works with a full cache', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.getAllWines()).toEqual([])
    mockData()
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full') })
    await act(() => result.current.refresh())
    expect(result.current.wineData).toEqual(wineData)
    expect(result.current.error).toBeNull()
  })
})
