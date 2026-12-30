export const rules = {
  capacity: 3,
  hatchSeconds: 5.5,
  spawnSeconds: 2.25,
  speed: 4.5,
  nestZ: -15,
  reach: 3.4,
  catchRadius: 0.76,
  fieldWidth: 18,
  shells: [0xffefcf, 0xffc68b, 0xa4e2d6],
  animals: ['chick', 'duck', 'bunny'],
} as const
export type Animal = (typeof rules.animals)[number]
