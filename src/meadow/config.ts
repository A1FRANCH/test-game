export const tiers = [
  ['Common', 47.5, 4 / 1.75, 0xffffff],
  ['Uncommon', 27, 7 / 1.75, 0x54e88b],
  ['Rare', 15, 12 / 1.75, 0x389bff],
  ['Epic', 8, 18 / 1.75, 0xae48ff],
  ['Legendary', 1.5, 25 / 1.75, 0xffb324],
  ['Mythic', 0.75, 35 / 1.75, 0xff3571],
  ['Godly', 0.25, 50 / 1.75, 0x52ffff],
] as const
export const catalog = [
  ['Cube Chick', 2],
  ['Field Sparrow', 3],
  ['Pond Duck', 8],
  ['Cotton Bunny', 10],
  ['Frost Penguin', 25],
  ['Forest Fox', 32],
  ['Night Owl', 85],
  ['Prism Chameleon', 110],
  ['Solar Phoenix', 320],
  ['Starlight Unicorn', 420],
  ['Gold Dragon', 1400],
  ['Shadow Panther', 1650],
  ['Celestial Butterfly', 8500],
  ['Silverback Gorilla', 15000],
] as const
export const upgrades = [
  ['Pen Capacity', 1500, 4.5, 7, '+1 pet slot'],
  ['Walk Speed', 250, 2.6, 8, '+0.65 m/s'],
  ['Spoon Reach', 400, 2.8, 6, '+0.16 m catch radius'],
  ['Hatch Speed', 600, 3, 6, '+25% base speed'],
  ['Egg Luck', 1000, 3.5, 8, 'Better odds for rarer tiers'],
  ['Extra Nests', 2000, 4, 3, '+1 parallel nest'],
] as const
export const nests = [
  [-1.65, 5],
  [1.65, 5],
  [-4, 8],
  [4, 8],
] as const
export const price = (i: number, l: number) =>
  Math.round(1.375 * upgrades[i][1] * upgrades[i][2] ** l)
export const money = (n: number) => '$' + n.toLocaleString('en-US')
export function odds(luck: number) {
  const a = tiers.map((t, i) => t[1] * (1 + luck * 0.06) ** i)
  const sum = a.reduce((x, y) => x + y, 0)
  return a.map((x) => (100 * x) / sum)
}
export const split = [55, 60, 65, 65, 70, 70, 75]
export function rollEgg(luck: number, random = Math.random) {
  let r = random() * 100
  const t = odds(luck).findIndex((w) => (r -= w) < 0)
  const i = t < 0 ? 6 : t
  return 2 * i + Number(random() >= split[i] / 100)
}
export const dropKind = (random = Math.random) =>
  random() < 0.22 ? (random() < 0.01 ? 'super' : 'bomb') : 'egg'
export const velocity = { egg: -4.2, bomb: -5.8, super: -8.5 }
