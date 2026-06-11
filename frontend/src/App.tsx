import { ConfigProvider, Tabs, Layout, Space, App as AntApp } from 'antd'
import { useTodoStore } from './stores/todoStore'
import { ItemButton } from './components/ItemButton'
import { Column } from './components/Column'
import { DepartmentPage } from './pages/DepartmentPage'
import { UsersPage } from './pages/UsersPage'
import { LotteryPage } from './pages/LotteryPage'
import type { Item } from './types'

const { Content } = Layout

export default function App() {
  const mainList = useTodoStore((s) => s.mainList)
  const columns = useTodoStore((s) => s.columns)
  const moveToColumn = useTodoStore((s) => s.moveToColumn)
  const returnToMain = useTodoStore((s) => s.returnToMain)

  const todoTab = (
    <div
      style={{
        display: 'flex',
        gap: 24,
        padding: '24px 0',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
      }}
    >
      <Space orientation="vertical" style={{ minWidth: 200 }}>
        {mainList.map((item) => (
          <ItemButton
            key={item.id}
            name={item.name}
            onClick={() => moveToColumn(item)}
          />
        ))}
      </Space>
      <Column
        title="Fruit"
        items={columns.Fruit}
        onItemReturn={(item: Item) => returnToMain(item)}
      />
      <Column
        title="Vegetable"
        items={columns.Vegetable}
        onItemReturn={(item: Item) => returnToMain(item)}
      />
    </div>
  )

  const tabItems = [
    { key: 'todo', label: 'Todo List', children: todoTab },
    {
      key: 'departments',
      label: 'Department Summary',
      children: <DepartmentPage />,
    },
    { key: 'users', label: 'Users', children: <UsersPage /> },
    { key: 'lottery', label: 'Lottery Design', children: <LotteryPage /> },
  ]

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#306D29',
          colorBgLayout: '#FBF5DD',
          colorBgContainer: '#FFFEF5',
          colorBgElevated: '#FFFEF5',
          colorBorder: '#C8C18A',
          colorBorderSecondary: '#E7E1B1',
          colorSplit: '#E7E1B1',
          colorFillAlter: '#F0E8B0',
          borderRadius: 6,
        },
        components: {
          Table: {
            headerBg: '#E7E1B1',
            headerColor: '#306D29',
            rowHoverBg: '#F5EEC8',
          },
          Tabs: {
            inkBarColor: '#306D29',
            itemActiveColor: '#306D29',
            itemSelectedColor: '#306D29',
            itemHoverColor: '#0D530E',
          },
          Card: {
            colorBgContainer: '#FFFEF5',
          },
          Modal: {
            contentBg: '#FFFEF5',
            headerBg: '#FFFEF5',
          },
        },
      }}
    >
      <AntApp>
        <Layout style={{ minHeight: '100vh', background: '#FBF5DD' }}>
          <Content
            style={{
              padding: '0 32px',
              maxWidth: 1200,
              margin: '0 auto',
              width: '100%',
            }}
          >
            <Tabs items={tabItems} size="large" />
          </Content>
        </Layout>
      </AntApp>
    </ConfigProvider>
  )
}
