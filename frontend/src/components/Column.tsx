import { Card, Space } from 'antd'
import type { Item, ItemType } from '../types'
import { TimedColumnItem } from './TimedColumnItem'

interface Props {
  title: ItemType
  items: Item[]
  onItemReturn: (item: Item) => void
}

export function Column({ title, items, onItemReturn }: Props) {
  return (
    <Card
      title={title}
      style={{ minWidth: 200, flex: 1 }}
      styles={{ body: { padding: '12px 16px' } }}
    >
      <Space orientation="vertical" style={{ width: '100%' }}>
        {items.map((item) => (
          <TimedColumnItem
            key={item.id}
            item={item}
            onReturn={() => onItemReturn(item)}
          />
        ))}
      </Space>
    </Card>
  )
}
