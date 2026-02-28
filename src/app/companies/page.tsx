'use client'

import { useState, useEffect } from 'react'

interface Company {
  id: number
  name: string
  url: string
  notes: string | null
  createdAt: string
  submissions: Array<{ status: string; submittedAt: string }>
  _count: { submissions: number }
}

interface SubmitResult {
  companyId: number
  companyName: string
  success: boolean
  errorMessage?: string
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [submitResults, setSubmitResults] = useState<SubmitResult[] | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingCompany, setEditingCompany] = useState<Company | null>(null)
  const [formData, setFormData] = useState({ name: '', url: '', notes: '' })
  const [formError, setFormError] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  useEffect(() => {
    fetchCompanies()
  }, [])

  async function fetchCompanies() {
    try {
      const res = await fetch('/api/companies')
      const data = await res.json()
      setCompanies(data.companies || [])
    } catch {
      // エラー無視
    } finally {
      setLoading(false)
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (selectedIds.size === companies.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(companies.map((c) => c.id)))
    }
  }

  async function handleSubmit() {
    if (selectedIds.size === 0) return
    setSubmitting(true)
    setSubmitResults(null)

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyIds: Array.from(selectedIds) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSubmitResults(data.results)
      fetchCompanies()
    } catch (err) {
      setSubmitResults([
        {
          companyId: 0,
          companyName: '',
          success: false,
          errorMessage: err instanceof Error ? err.message : '送信に失敗しました',
        },
      ])
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddOrEdit(e: React.FormEvent) {
    e.preventDefault()
    setFormLoading(true)
    setFormError('')

    try {
      const url = editingCompany
        ? `/api/companies/${editingCompany.id}`
        : '/api/companies'
      const method = editingCompany ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setShowAddForm(false)
      setEditingCompany(null)
      setFormData({ name: '', url: '', notes: '' })
      fetchCompanies()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '保存に失敗しました')
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(id: number) {
    try {
      await fetch(`/api/companies/${id}`, { method: 'DELETE' })
      setDeleteConfirm(null)
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      fetchCompanies()
    } catch {
      // エラー無視
    }
  }

  function openEdit(company: Company) {
    setEditingCompany(company)
    setFormData({
      name: company.name,
      url: company.url,
      notes: company.notes || '',
    })
    setShowAddForm(true)
  }

  function closeForm() {
    setShowAddForm(false)
    setEditingCompany(null)
    setFormData({ name: '', url: '', notes: '' })
    setFormError('')
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return 'bg-green-100 text-green-700'
      case 'FAILED':
        return 'bg-red-100 text-red-700'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const statusText = (status: string) => {
    switch (status) {
      case 'SUCCESS': return '成功'
      case 'FAILED': return '失敗'
      case 'PENDING': return '処理中'
      default: return status
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">企業管理</h1>
          <p className="text-gray-500 mt-1">送信先企業の管理とフォーム送信</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <span>+</span>
          <span>企業を追加</span>
        </button>
      </div>

      {/* 送信結果 */}
      {submitResults && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">送信結果</h3>
            <button
              onClick={() => setSubmitResults(null)}
              className="text-gray-400 hover:text-gray-600 text-sm"
            >
              閉じる
            </button>
          </div>
          <div className="space-y-2">
            {submitResults.map((result, i) => (
              <div
                key={i}
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  result.success ? 'bg-green-50' : 'bg-red-50'
                }`}
              >
                <span>{result.success ? '✅' : '❌'}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {result.companyName || result.errorMessage}
                  </p>
                  {!result.success && result.errorMessage && result.companyName && (
                    <p className="text-xs text-red-600 mt-0.5">{result.errorMessage}</p>
                  )}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${result.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {result.success ? '送信成功' : '送信失敗'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 選択中の操作バー */}
      {selectedIds.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
          <p className="text-blue-700 text-sm font-medium">
            {selectedIds.size}件の企業を選択中
          </p>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <span>📤</span>
            <span>{submitting ? '送信中...' : 'フォームを送信'}</span>
          </button>
        </div>
      )}

      {/* 企業一覧 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {loading ? (
          <div className="p-12 text-center text-gray-500">読み込み中...</div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center">
            <span className="text-4xl">🏢</span>
            <p className="text-gray-500 mt-3">企業が登録されていません</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              最初の企業を追加する
            </button>
          </div>
        ) : (
          <>
            {/* テーブルヘッダー */}
            <div className="p-4 border-b border-gray-100 flex items-center space-x-3">
              <input
                type="checkbox"
                checked={selectedIds.size === companies.length}
                onChange={toggleAll}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm font-medium text-gray-500">
                すべて選択 ({companies.length}件)
              </span>
            </div>
            <div className="divide-y divide-gray-100">
              {companies.map((company) => {
                const latestSubmission = company.submissions[0]
                return (
                  <div
                    key={company.id}
                    className={`p-4 flex items-center space-x-4 hover:bg-gray-50 ${
                      selectedIds.has(company.id) ? 'bg-blue-50' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.has(company.id)}
                      onChange={() => toggleSelect(company.id)}
                      className="w-4 h-4 text-blue-600 rounded flex-shrink-0"
                    />
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-lg flex-shrink-0">
                      🏢
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{company.name}</p>
                      <a
                        href={company.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline truncate block"
                      >
                        {company.url}
                      </a>
                      {company.notes && (
                        <p className="text-xs text-gray-400 mt-0.5 truncate">{company.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center space-x-3 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-xs text-gray-400">
                          送信数: {company._count.submissions}
                        </p>
                        {latestSubmission && (
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(latestSubmission.status)}`}
                          >
                            {statusText(latestSubmission.status)}
                          </span>
                        )}
                      </div>
                      <div className="flex space-x-1">
                        <button
                          onClick={() => openEdit(company)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="編集"
                        >
                          ✏️
                        </button>
                        {deleteConfirm === company.id ? (
                          <div className="flex space-x-1">
                            <button
                              onClick={() => handleDelete(company.id)}
                              className="px-2 py-1 text-xs bg-red-600 text-white rounded"
                            >
                              削除
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(company.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="削除"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* 追加/編集モーダル */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingCompany ? '企業を編集' : '企業を追加'}
                </h2>
                <button
                  onClick={closeForm}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ×
                </button>
              </div>

              {formError && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
                  {formError}
                </div>
              )}

              <form onSubmit={handleAddOrEdit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    企業名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="株式会社サンプル"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    お問い合わせフォームURL <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://example.com/contact"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    メモ（任意）
                  </label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="このフォームに関するメモ..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                  />
                </div>
                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
                  >
                    キャンセル
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    {formLoading ? '保存中...' : editingCompany ? '更新する' : '追加する'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
