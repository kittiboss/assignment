import { useState } from 'react'
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Popconfirm,
  Alert,
  Typography,
  Descriptions,
  App,
} from 'antd'
import {
  PlusOutlined,
  LogoutOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { BackendUser } from '../types'

interface Props {
  users: BackendUser[]
  loading: boolean
  error: string | null
  onUpdate: (id: string, name: string, email: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onCreate: (name: string, email: string, password: string) => Promise<void>
  onView: (id: string) => Promise<BackendUser>
  onLogout: () => void
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function UserTable({
  users,
  loading,
  error,
  onUpdate,
  onDelete,
  onCreate,
  onView,
  onLogout,
}: Props) {
  const { message } = App.useApp()

  const [editOpen, setEditOpen] = useState(false)
  const [editUser, setEditUser] = useState<BackendUser | null>(null)
  const [editLoading, setEditLoading] = useState(false)
  const [editForm] = Form.useForm()

  const [addOpen, setAddOpen] = useState(false)
  const [addLoading, setAddLoading] = useState(false)
  const [addForm] = Form.useForm()

  const [viewOpen, setViewOpen] = useState(false)
  const [viewUser, setViewUser] = useState<BackendUser | null>(null)
  const [viewLoading, setViewLoading] = useState(false)

  const openEdit = (user: BackendUser) => {
    setEditUser(user)
    editForm.setFieldsValue({ name: user.name, email: user.email })
    setEditOpen(true)
  }

  const handleEditSave = async (values: { name: string; email: string }) => {
    if (!editUser) return
    setEditLoading(true)
    try {
      await onUpdate(editUser.id, values.name, values.email)
      setEditOpen(false)
      message.success('User updated')
    } catch (err) {
      message.error((err as Error).message)
    } finally {
      setEditLoading(false)
    }
  }

  const handleAddSave = async (values: {
    name: string
    email: string
    password: string
  }) => {
    setAddLoading(true)
    try {
      await onCreate(values.name, values.email, values.password)
      setAddOpen(false)
      addForm.resetFields()
      message.success('User created')
    } catch (err) {
      message.error((err as Error).message)
    } finally {
      setAddLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await onDelete(id)
      message.success('User deleted')
    } catch (err) {
      message.error((err as Error).message)
    }
  }

  const openView = async (id: string) => {
    setViewOpen(true)
    setViewUser(null)
    setViewLoading(true)
    try {
      const user = await onView(id)
      setViewUser(user)
    } catch {
      setViewOpen(false)
    } finally {
      setViewLoading(false)
    }
  }

  const columns: ColumnsType<BackendUser> = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (v: string) => <Typography.Text strong>{v}</Typography.Text>,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (v: string) => (
        <Typography.Text type="secondary">{v}</Typography.Text>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {formatDate(v)}
        </Typography.Text>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, user) => (
        <Space size="small">
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openView(user.id)}
          >
            View
          </Button>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(user)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete user"
            description="This cannot be undone."
            onConfirm={() => handleDelete(user.id)}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: '24px 0' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          User Management
        </Typography.Title>
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAddOpen(true)}
          >
            Add User
          </Button>
          <Button icon={<LogoutOutlined />} onClick={onLogout}>
            Logout
          </Button>
        </Space>
      </div>

      {error && (
        <Alert
          type="error"
          title={error}
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        rowKey="id"
        columns={columns}
        dataSource={users}
        loading={loading}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        size="middle"
      />

      {/* Edit modal */}
      <Modal
        title="Edit User"
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={() => editForm.submit()}
        okText="Save"
        confirmLoading={editLoading}
        destroyOnHidden
      >
        <Form
          form={editForm}
          onFinish={handleEditSave}
          layout="vertical"
          style={{ marginTop: 16 }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: 'email' }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      {/* Add modal */}
      <Modal
        title="Add User"
        open={addOpen}
        onCancel={() => {
          setAddOpen(false)
          addForm.resetFields()
        }}
        onOk={() => addForm.submit()}
        okText="Create"
        confirmLoading={addLoading}
        destroyOnHidden
      >
        <Form
          form={addForm}
          onFinish={handleAddSave}
          layout="vertical"
          style={{ marginTop: 16 }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: 'email' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            rules={[
              { required: true, min: 6, message: 'At least 6 characters' },
            ]}
          >
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>

      {/* View modal */}
      <Modal
        title="User Detail"
        open={viewOpen}
        onCancel={() => setViewOpen(false)}
        footer={<Button onClick={() => setViewOpen(false)}>Close</Button>}
        loading={viewLoading}
      >
        {viewUser && (
          <Descriptions
            column={1}
            bordered
            size="small"
            style={{ marginTop: 8 }}
          >
            <Descriptions.Item label="ID">
              <Typography.Text code style={{ fontSize: 12 }}>
                {viewUser.id}
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Name">{viewUser.name}</Descriptions.Item>
            <Descriptions.Item label="Email">
              {viewUser.email}
            </Descriptions.Item>
            <Descriptions.Item label="Created">
              {formatDate(viewUser.created_at)}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  )
}
