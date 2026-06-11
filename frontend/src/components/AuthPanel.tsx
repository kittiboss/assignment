import { useState } from 'react'
import { Card, Form, Input, Button, Tabs, Alert } from 'antd'
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons'

interface Props {
  onLogin: (email: string, password: string) => Promise<void>
  onRegister: (name: string, email: string, password: string) => Promise<void>
  loading: boolean
  error: string | null
}

export function AuthPanel({ onLogin, onRegister, loading, error }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loginForm] = Form.useForm()
  const [registerForm] = Form.useForm()

  const switchMode = (next: 'login' | 'register') => {
    setMode(next)
    loginForm.resetFields()
    registerForm.resetFields()
  }

  const handleLogin = (values: { email: string; password: string }) => {
    onLogin(values.email, values.password)
  }

  const handleRegister = (values: {
    name: string
    email: string
    password: string
  }) => {
    onRegister(values.name, values.email, values.password)
  }

  const tabItems = [
    { key: 'login', label: 'Login' },
    { key: 'register', label: 'Register' },
  ]

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        padding: '60px 16px',
      }}
    >
      <Card
        style={{ width: '100%', maxWidth: 400 }}
        styles={{ body: { padding: '24px 32px' } }}
      >
        <Tabs
          activeKey={mode}
          onChange={(k) => switchMode(k as 'login' | 'register')}
          items={tabItems}
          centered
          style={{ marginBottom: 8 }}
        />

        {error && (
          <Alert
            type="error"
            title={error}
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        {mode === 'login' ? (
          <Form
            form={loginForm}
            onFinish={handleLogin}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="email"
              rules={[
                {
                  required: true,
                  type: 'email',
                  message: 'Valid email required',
                },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="Email" />
            </Form.Item>
            <Form.Item
              name="password"
              rules={[{ required: true, message: 'Password required' }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Password"
              />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={loading} block>
                Login
              </Button>
            </Form.Item>
          </Form>
        ) : (
          <Form
            form={registerForm}
            onFinish={handleRegister}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="name"
              rules={[{ required: true, message: 'Name required' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="Your name" />
            </Form.Item>
            <Form.Item
              name="email"
              rules={[
                {
                  required: true,
                  type: 'email',
                  message: 'Valid email required',
                },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="Email" />
            </Form.Item>
            <Form.Item
              name="password"
              rules={[
                { required: true, min: 6, message: 'At least 6 characters' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="At least 6 characters"
              />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={loading} block>
                Create account
              </Button>
            </Form.Item>
          </Form>
        )}
      </Card>
    </div>
  )
}
