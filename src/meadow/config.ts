export const rules = {
  capacity: 1,
  spawnSeconds: 2.25,
  speed: 4.5,
  nestZ: -15,
  reach: 3.4,
  catchRadius: 0.76,
  fieldWidth: 18,
  shells: [0xffffff, 0x319afa, 0xb554ff],
  animals: ['chick', 'duck', 'bunny'],
} as const
export const catalog = [
  { kind: rules.animals[0], rarity: 'Common', color: rules.shells[0], rate: 1, chance: 65, hatchSeconds: 5 },
  { kind: rules.animals[1], rarity: 'Rare', color: rules.shells[1], rate: 5, chance: 25, hatchSeconds: 10 },
  { kind: rules.animals[2], rarity: 'Epic', color: rules.shells[2], rate: 15, chance: 10, hatchSeconds: 15 },
] as const
export type Breed = (typeof catalog)[number]
export function rollEgg() {
  let roll = Math.random() * 100
  for (const breed of catalog) {
    roll -= breed.chance
    if (roll < 0) return breed
  }
  return catalog[0]
}
export type Animal = (typeof rules.animals)[number]
