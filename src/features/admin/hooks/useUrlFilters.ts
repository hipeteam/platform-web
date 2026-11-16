import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo(() => {
    const result = { ...defaults }
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      const val = searchParams.get(String(key))
      if (val !== null) {
        result[key] = val as T[keyof T]
      }
    }
    return result
  }, [searchParams, defaults])

  const setFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (!value || value === defaults[key]) {
            next.delete(String(key))
          } else {
            next.set(String(key), String(value))
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams, defaults],
  )

  const resetFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const key of Object.keys(defaults)) {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }, [setSearchParams, defaults])

  return { filters, setFilter, resetFilters }
}
