import { describe, expect, test } from 'bun:test'
import { isValidEmail, sanitizePersonName, validatePersonName } from './inputValidation.ts'

describe('person names', () => {
  test('accepts plain letters and separators between letters', () => {
    for (const name of ['Alex', 'Mary-Ann', "O'Neil", 'De Souza', 'Li']) expect(validatePersonName(name)).toBe('')
  })
  test('rejects numbers, symbols and stray separators', () => {
    for (const name of ['Alex2', '123', 'A', 'Al3x', 'Jo@n', '-Alex', 'Alex-', "Al''ex", 'Zoë', '']) expect(validatePersonName(name)).not.toBe('')
  })
  test('sanitizer strips everything except letters, space, hyphen and apostrophe', () => {
    expect(sanitizePersonName('Al3x_99!')).toBe('Alx')
    expect(sanitizePersonName('Mary  Ann')).toBe('Mary Ann')
    expect(sanitizePersonName('O’Neil')).toBe("O'Neil")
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
