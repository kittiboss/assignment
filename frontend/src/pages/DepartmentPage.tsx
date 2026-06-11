import { useEffect } from 'react'
import { Spin, Alert, Row, Col } from 'antd'
import { useDepartmentStore } from '../stores/departmentStore'
import { DepartmentCard } from '../components/DepartmentCard'

export function DepartmentPage() {
  const status = useDepartmentStore((s) => s.status)
  const data = useDepartmentStore((s) => s.data)
  const message = useDepartmentStore((s) => s.message)
  const fetchDepartments = useDepartmentStore((s) => s.fetchDepartments)

  useEffect(() => {
    fetchDepartments()
  }, [fetchDepartments])

  if (status === 'loading' || status === 'idle') {
    return (
      <div
        style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}
      >
        <Spin size="large" />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div style={{ padding: '40px 0' }}>
        <Alert
          type="error"
          title="Could not load data"
          description={
            <>
              <div>{message}</div>
              <div style={{ marginTop: 4, color: '#9ca3af', fontSize: 12 }}>
                Make sure the users-api is running on port 3001.
              </div>
            </>
          }
          showIcon
        />
      </div>
    )
  }

  const departments = Object.entries(data!).sort(([a], [b]) =>
    a.localeCompare(b),
  )

  return (
    <div style={{ padding: '24px 0' }}>
      <Row gutter={[24, 24]}>
        {departments.map(([name, summary]) => (
          <Col key={name} xs={24} sm={24} md={12} xl={8}>
            <DepartmentCard name={name} summary={summary} />
          </Col>
        ))}
      </Row>
    </div>
  )
}
