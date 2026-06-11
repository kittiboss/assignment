import { Button } from 'antd'

interface Props {
  name: string
  onClick: () => void
}

export function ItemButton({ name, onClick }: Props) {
  return (
    <Button onClick={onClick} style={{ width: 200, textAlign: 'left' }}>
      {name}
    </Button>
  )
}
