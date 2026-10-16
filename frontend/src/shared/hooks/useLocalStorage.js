import { useState } from 'react'

// Preview data stays on this browser. No server requests or real account changes.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key)
      return saved ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  function update(next) {
    setValue(previous => {
      const result = typeof next === 'function' ? next(previous) : next
      try {
        window.localStorage.setItem(key, JSON.stringify(result))
      } catch {
        // The preview remains usable when browser storage is unavailable.
      }
      return result
    })
  }
  return [value, update]
}
