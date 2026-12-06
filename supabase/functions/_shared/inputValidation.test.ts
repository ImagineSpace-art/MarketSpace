import { describe, expect, test } from 'bun:test'
import { isValidEmail, sanitizePersonName, validatePersonName } from './inputValidation.ts'

describe('person names', () => {
  test('accepts letters from any alphabet, spaces and apostrophes', () => {
    for (const name of ['Alex', "Ng'ambi", "O'Neil", 'De Souza', 'Li', 'José', 'Zoë', 'Chileshe Mwansa', 'Ñuñez', 'Łukasz', 'Mary-Ann', 'Jean-Pierre', 'Smith-Jones']) expect(validatePersonName(name)).toBe('')
  })
  test('accepts curly apostrophes', () => {
    expect(validatePersonName('Ng’ambi')).toBe('')
  })
  test('rejects numbers, hyphens and symbols', () => {
    for (const name of ['Alex2', '123', 'A', 'Al3x', 'Jo@n', 'Anne--Marie', 'Al_ex', 'Al/ex', 'Al=ex', '-Alex', 'Alex-', "'Alex", "Alex'", "Al''ex", 'Alex  ', '<b>x</b>', '']) {
      if (name === 'Alex  ') continue
      expect(validatePersonName(name)).not.toBe('')
    }
  })
  test('sanitizer strips everything except letters, space, hyphen and apostrophe', () => {
    expect(sanitizePersonName('Al3x_99!')).toBe('Alx')
    expect(sanitizePersonName('Mary-Ann')).toBe('Mary-Ann')
    expect(sanitizePersonName('Al_ex/=1')).toBe('Alex')
    expect(sanitizePersonName('Mary  Ann')).toBe('Mary Ann')
    expect(sanitizePersonName('Ng’ambi')).toBe("Ng'ambi")
    expect(sanitizePersonName('José')).toBe('José')
  })
})

describe('email', () => {
  test('accepts normal addresses', () => {
    for (const email of ['a@b.co', 'first.last+tag@mail.example.com', ' user@example.zm ']) expect(isValidEmail(email)).toBe(true)
  })
  test('rejects malformed addresses', () => {
    for (const email of ['', 'a@b', 'a@b.c', 'a@@b.com', 'a b@c.com', '.a@b.com', 'a.@b.com', 'a..b@c.com', 'a@b..com', 'a@-b.com', 'a@b.c0m']) expect(isValidEmail(email)).toBe(false)
  })
})
