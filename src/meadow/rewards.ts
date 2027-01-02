import { catalog } from './config'
export const quests = [
  { key: 'catch', label: 'Catch eggs', goal: 5, bonus: 1000 },
  { key: 'hatch', label: 'Hatch pets', goal: 10, bonus: 25000 },
  { key: 'sell', label: 'Sell to Tom', goal: 25, bonus: 1000000 },
] as const
type Event = (typeof quests)[number]['key']
type Progress = {
  day: string
  counts: number[]
  paid: boolean[]
  discoveries: number[]
}
export function rewardBook(
  seen: Set<number>,
  credit: (amount: number) => void,
  today = () => new Date().toDateString(),
) {
  let day = today(),
    counts = quests.map(() => 0),
    paid = quests.map(() => false)
  const discoveries = new Set<number>()
  let revision = 0
  function refresh() {
    const now = today()
    if (now === day) return
    day = now
    counts.fill(0)
    paid.fill(false)
    revision++
  }
  function discovery(id: number) {
    return seen.has(id) && catalog[id] && !discoveries.has(id)
      ? catalog[id][1] * 20
      : 0
  }
  return {
    get revision() {
      return revision
    },
    refresh,
    discovery,
    record(key: Event) {
      refresh()
      const i = quests.findIndex((q) => q.key === key)
      if (i >= 0 && counts[i] < quests[i].goal) {
        counts[i]++
        revision++
      }
    },
    status(i: number) {
      return { count: counts[i], claimed: paid[i] }
    },
    collect(i: number) {
      refresh()
      const q = quests[i]
      if (!q || paid[i] || counts[i] !== q.goal) return 0
      paid[i] = true
      revision++
      credit(q.bonus)
      return q.bonus
    },
    discover(id: number) {
      const amount = discovery(id)
      if (!amount) return 0
      discoveries.add(id)
      credit(amount)
      revision++
      return amount
    },
    snapshot(): Progress {
      return {
        day,
        counts: [...counts],
        paid: [...paid],
        discoveries: [...discoveries],
      }
    },
    restore(data?: Progress) {
      day = today()
      discoveries.clear()
      if (Array.isArray(data?.discoveries))
        for (const id of data.discoveries)
          if (Number.isInteger(id) && catalog[id]) discoveries.add(id)
      quests.forEach((q, i) => {
        const count = data?.day === day ? data.counts?.[i] : 0
        counts[i] =
          Number.isInteger(count) && count >= 0 && count <= q.goal ? count : 0
        // A reward claimed before a goal increase stays complete until midnight.
        paid[i] = data?.day === day && data.paid?.[i] === true
        if (paid[i]) counts[i] = q.goal
      })
      revision++
    },
  }
}
