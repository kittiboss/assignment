import { useEffect, useLayoutEffect, useRef } from 'react'
import { ItemButton } from './ItemButton'
import type { Item } from '../types'

const AUTO_RETURN_DELAY = 5000

interface Props {
  item: Item
  onReturn: () => void
}

export function TimedColumnItem({ item, onReturn }: Props) {
  const onReturnRef = useRef(onReturn)
  useLayoutEffect(() => {
    onReturnRef.current = onReturn
  })

  useEffect(() => {
    const timer = setTimeout(() => onReturnRef.current(), AUTO_RETURN_DELAY)
    return () => clearTimeout(timer)
  }, [])

  return <ItemButton name={item.name} onClick={onReturn} />
}
