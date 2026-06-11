import { create } from 'zustand'
import { initialItems } from '../data'
import type { Item, ItemType } from '../types'

interface TodoState {
  mainList: Item[]
  columns: Record<ItemType, Item[]>
  moveToColumn: (item: Item) => void
  returnToMain: (item: Item) => void
}

export const useTodoStore = create<TodoState>()((set) => ({
  mainList: initialItems,
  columns: { Fruit: [], Vegetable: [] },

  moveToColumn: (item) =>
    set((state) => ({
      mainList: state.mainList.filter((i) => i.id !== item.id),
      columns: {
        ...state.columns,
        [item.type]: [...state.columns[item.type], item],
      },
    })),

  returnToMain: (item) =>
    set((state) => ({
      columns: {
        ...state.columns,
        [item.type]: state.columns[item.type].filter((i) => i.id !== item.id),
      },
      mainList: [...state.mainList, item],
    })),
}))
