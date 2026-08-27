import type { AppState } from './types'

type Listener = (state: AppState, previous: AppState) => void

export class Store {
  private state: AppState
  private listeners = new Set<Listener>()

  constructor(initialState: AppState) {
    this.state = initialState
  }

  get() {
    return this.state
  }

  update(patch: Partial<AppState>) {
    const previous = this.state
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener(this.state, previous))
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}
