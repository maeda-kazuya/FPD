import { describe, expect, it } from 'vitest'
import { personToInput, readPerson, writePerson } from '../person'

describe('URL の人', () => {
  it('既定は 0 時切替。z=1 なら 23 時切替', () => {
    const plain = readPerson(new URLSearchParams('d=2000-01-01&t=23:30'))!
    expect(personToInput(plain).lateZiNextDay).toBe(false)
    const late = readPerson(new URLSearchParams('d=2000-01-01&t=23:30&z=1'))!
    expect(late.late).toBe(true)
    expect(personToInput(late).lateZiNextDay).toBe(true)
    expect(writePerson(new URLSearchParams(), late).get('z')).toBe('1')
  })

  it('以前の URL の z=0（0 時切替）は、いまの既定として読める', () => {
    const old = readPerson(new URLSearchParams('d=2000-01-01&t=23:30&z=0'))!
    expect(old.late).toBeUndefined()
    expect(personToInput(old).lateZiNextDay).toBe(false)
    expect(writePerson(new URLSearchParams(), old).has('z')).toBe(false)
  })
})
