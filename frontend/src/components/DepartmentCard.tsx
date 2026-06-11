import { Card, Row, Col, Statistic, Tag, List, Typography, Divider } from 'antd'
import { UserOutlined, ManOutlined, WomanOutlined } from '@ant-design/icons'
import type { DepartmentSummary } from '../types'

interface Props {
  name: string
  summary: DepartmentSummary
}

export function DepartmentCard({ name, summary }: Props) {
  const hairEntries = Object.entries(summary.hair).sort(([, a], [, b]) => b - a)
  const userEntries = Object.entries(summary.addressUser)

  return (
    <Card
      title={
        <Typography.Text strong style={{ fontSize: 15 }}>
          {name}
        </Typography.Text>
      }
      style={{ height: '100%' }}
    >
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Statistic
            title={<span style={{ color: '#3b82f6' }}>Male</span>}
            value={summary.male}
            prefix={<ManOutlined />}
            styles={{ value: { color: '#3b82f6', fontSize: 20 } }}
          />
        </Col>
        <Col span={8}>
          <Statistic
            title={<span style={{ color: '#ec4899' }}>Female</span>}
            value={summary.female}
            prefix={<WomanOutlined />}
            styles={{ value: { color: '#ec4899', fontSize: 20 } }}
          />
        </Col>
        <Col span={8}>
          <Statistic
            title="Age range"
            value={summary.ageRange}
            styles={{ value: { fontSize: 16 } }}
          />
        </Col>
      </Row>

      <Divider style={{ margin: '12px 0' }} />

      <Typography.Text
        type="secondary"
        style={{
          fontSize: 11,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        Hair colors
      </Typography.Text>
      <div
        style={{
          marginTop: 8,
          marginBottom: 16,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
        }}
      >
        {hairEntries.map(([color, count]) => (
          <Tag key={color} color="default">
            {color} <strong>{count}</strong>
          </Tag>
        ))}
      </div>

      <Typography.Text
        type="secondary"
        style={{
          fontSize: 11,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        Users
      </Typography.Text>
      <List
        style={{ marginTop: 8 }}
        size="small"
        dataSource={userEntries}
        renderItem={([fullName, postal]) => (
          <List.Item
            style={{ padding: '4px 0' }}
            extra={
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {postal}
              </Typography.Text>
            }
          >
            <List.Item.Meta
              avatar={
                <UserOutlined style={{ color: '#9ca3af', marginTop: 2 }} />
              }
              title={
                <Typography.Text style={{ fontSize: 13 }}>
                  {fullName}
                </Typography.Text>
              }
            />
          </List.Item>
        )}
      />
    </Card>
  )
}
