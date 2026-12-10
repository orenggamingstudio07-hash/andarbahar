import character1 from '../assets/character-1.webp'
import character2 from '../assets/character-2.webp'
import character3 from '../assets/character-3.webp'
import character4 from '../assets/character-4.webp'

export const CHARACTER_KEY = 'andar-bahar-character'

export const CHARACTERS = [
  { id: '1', name: 'Character 1', src: character1 },
  { id: '2', name: 'Character 2', src: character2 },
  { id: '3', name: 'Character 3', src: character3 },
  { id: '4', name: 'Character 4', src: character4 },
]

export function initialCharacter(storage = localStorage) {
  const stored = storage.getItem(CHARACTER_KEY)
  if (CHARACTERS.some((character) => character.id === stored)) return stored
  const pick = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id
  storage.setItem(CHARACTER_KEY, pick)
  return storage.getItem(CHARACTER_KEY) || pick
}

export function rememberCharacter(id, storage = localStorage) {
  if (!CHARACTERS.some((character) => character.id === id)) return
  storage.setItem(CHARACTER_KEY, id)
}
