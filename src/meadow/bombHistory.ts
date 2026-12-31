type StorageLike = Pick<Storage, 'getItem' | 'setItem'>
export function bombHistory(store?: StorageLike) {
  const hits = [0, 0]
  const key = (i: number) => 'catch-egg.bomb-hits.v1.' + i
  try {
    store ??= window.localStorage
    for (const i of [0, 1]) {
      const count = Number(store.getItem(key(i)))
      if (Number.isSafeInteger(count) && count >= 0) hits[i] = count
    }
  } catch {
    store = undefined
  }
  function record(big: boolean) {
    const i = Number(big)
    hits[i]++
    try {
      store?.setItem(key(i), String(hits[i]))
    } catch {
      store = undefined
    }
  }
  return {
    hits,
    record,
    get persistent() {
      return !!store
    },
  }
}
