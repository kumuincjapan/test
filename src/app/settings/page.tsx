'use client'

import { useState, useEffect } from 'react'

interface Profile {
  id: number
  name: string
  email: string
  company: string | null
  phone: string | null
  department: string | null
  message: string
  updatedAt: string
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    department: '',
    message: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    fetchProfile()
  }, [])

  async function fetchProfile() {
    try {
      const res = await fetch('/api/profile')
      const data = await res.json()
      if (data.profile) {
        setProfile(data.profile)
        setForm({
          name: data.profile.name || '',
          email: data.profile.email || '',
          company: data.profile.company || '',
          phone: data.profile.phone || '',
          department: data.profile.department || '',
          message: data.profile.message || '',
        })
      }
    } catch {
      setMessage({ type: 'error', text: 'プロフィールの読み込みに失敗しました' })
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '保存に失敗しました')
      }

      setProfile(data.profile)
      setMessage({ type: 'success', text: 'プロフィールを保存しました' })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '保存に失敗しました',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">読み込み中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">送信者設定</h1>
        <p className="text-gray-500 mt-1">
          お問い合わせフォームに自動入力する情報を設定します
        </p>
      </div>

      {/* 最終更新日時 */}
      {profile && (
        <div className="mb-6 text-sm text-gray-500">
          最終更新: {new Date(profile.updatedAt).toLocaleString('ja-JP')}
        </div>
      )}

      {/* メッセージ */}
      {message && (
        <div
          className={`mb-6 p-4 rounded-lg flex items-start space-x-2 ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <span>{message.type === 'success' ? '✅' : '❌'}</span>
          <p>{message.text}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
        {/* 必須項目 */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">
            基本情報 <span className="text-red-500 text-sm font-normal">* 必須</span>
          </h2>
          <div className="space-y-4">
            <FormField
              label="氏名"
              required
              id="name"
              type="text"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
              placeholder="山田 太郎"
            />
            <FormField
              label="メールアドレス"
              required
              id="email"
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
              placeholder="yamada@example.com"
            />
          </div>
        </div>

        {/* 任意項目 */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">
            追加情報 <span className="text-gray-400 text-sm font-normal">任意</span>
          </h2>
          <div className="space-y-4">
            <FormField
              label="会社名"
              id="company"
              type="text"
              value={form.company}
              onChange={(v) => setForm({ ...form, company: v })}
              placeholder="株式会社サンプル"
            />
            <FormField
              label="部署名"
              id="department"
              type="text"
              value={form.department}
              onChange={(v) => setForm({ ...form, department: v })}
              placeholder="営業部"
            />
            <FormField
              label="電話番号"
              id="phone"
              type="tel"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
              placeholder="03-1234-5678"
            />
          </div>
        </div>

        {/* メッセージ */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">
            メッセージテンプレート <span className="text-red-500 text-sm font-normal">* 必須</span>
          </h2>
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
              お問い合わせ内容
            </label>
            <textarea
              id="message"
              required
              rows={6}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="お問い合わせ内容を入力してください..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
            />
            <p className="mt-1 text-xs text-gray-400">
              このメッセージがお問い合わせフォームのメッセージ欄に入力されます
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition-colors text-sm"
        >
          {saving ? '保存中...' : 'プロフィールを保存'}
        </button>
      </form>
    </div>
  )
}

function FormField({
  label,
  required,
  id,
  type,
  value,
  onChange,
  placeholder,
}: {
  label: string
  required?: boolean
  id: string
  type: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
      />
    </div>
  )
}
