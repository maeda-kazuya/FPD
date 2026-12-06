import { useSyncExternalStore } from 'react'
import type { Person } from './person'

export interface Profile extends Person {
  id: string
}

const KEY = 'shichu-uranai.profiles.v1'
const listeners = new Set<() => void>()
let cache: Profile[] | null = null

function load(): Profile[] {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(parsed) ? (parsed as Profile[]).filter((p) => p && typeof p.date === 'string') : []
  } catch {
    // 保存データが壊れている・localStorage が使えない場合は空として扱う
    cache = []
  }
  return cache
}

function save(next: Profile[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // プライベートブラウズなどで書けなくても、画面上の状態は保つ
  }
  listeners.forEach((listener) => listener())
}

const sameBirth = (a: Person, b: Person) =>
  a.date === b.date && a.time === b.time && a.pref === b.pref && a.gender === b.gender && (a.name ?? '') === (b.name ?? '')

export function addProfile(person: Person) {
  const current = load()
  if (current.some((p) => sameBirth(p, person))) return
  save([...current, { ...person, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }])
}

export function removeProfile(id: string) {
  save(load().filter((p) => p.id !== id))
}

export const isSaved = (profiles: Profile[], person: Person) => profiles.some((p) => sameBirth(p, person))

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 保存済みプロフィール（この端末の localStorage のみ） */
export const useProfiles = () => useSyncExternalStore(subscribe, load, load)
