'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

interface Submission {
  id: number
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  errorMessage: string | null
  screenshot: string | null
  submittedAt: string
  completedAt: string | null
  company: {
    id: number
    name: string
    url: string
  }
}

export default function HistoryPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED' | 'PENDING'>('ALL')
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchSubmissions()
  }, [])

  async function fetchSubmissions() {
    try {
      const res = await fetch('/api/submissions')
      const data = await res.json()
      setSubmissions(data.submissions || [])
    } catch {
      // エラー無視
    } finally {
      setLoading(false)
    }
  }

  const filtered = submissions.filter((s) => {
    const matchesFilter = filter === 'ALL' || s.status === filter
    const matchesSearch =
      searchQuery === '' ||
      s.company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.company.url.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const counts = {
    ALL: submissions.length,
    SUCCESS: submissions.filter((s) => s.status === 'SUCCESS').length,
    FAILED: submissions.filter((s) => s.status === 'FAILED').length,
    PENDING: submissions.filter((s) => s.status === 'PENDING').length,
  }

  const statusConfig = {
    SUCCESS: { text: '送信成功', badge: 'bg-green-100 text-green-700', icon: '✅' },
    FAILED: { text: '送信失敗', badge: 'bg-red-100 text-red-700', icon: '❌' },
    PENDING: { text: '処理中', badge: 'bg-yellow-100 text-yellow-700', icon: '⏳' },
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">送信履歴</h1>
          <p className="text-gray-500 mt-1">フォーム送信の結果を確認</p>
        </div>
        <button
          onClick={fetchSubmissions}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          <span>🔄</span>
          <span>更新</span>
        </button>
      </div>

      {/* フィルタータブ */}
      <div className="flex space-x-2">
        {(
          [
            { key: 'ALL', label: 'すべて' },
            { key: 'SUCCESS', label: '成功' },
            { key: 'FAILED', label: '失敗' },
            { key: 'PENDING', label: '処理中' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === tab.key
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className="ml-1.5 text-xs bg-white bg-opacity-80 px-1.5 py-0.5 rounded-full">
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {/* 検索 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input
          type="text"
          placeholder="企業名またはURLで検索..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* 履歴一覧 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {loading ? (
          <div className="p-12 text-center text-gray-500">読み込み中...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <span className="text-4xl">📭</span>
            <p className="text-gray-500 mt-3">
              {submissions.length === 0
                ? '送信履歴がありません'
                : '条件に一致する履歴がありません'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((submission) => {
              const config = statusConfig[submission.status]
              return (
                <div key={submission.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-lg flex-shrink-0 mt-0.5">
                      🏢
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <p className="font-medium text-gray-900">
                            {submission.company.name}
                          </p>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.badge}`}
                          >
                            {config.icon} {config.text}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400 flex-shrink-0 ml-4">
                          #{submission.id}
                        </div>
                      </div>

                      <a
                        href={submission.company.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline truncate block mt-0.5"
                      >
                        {submission.company.url}
                      </a>

                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                        <span>
                          📅 送信: {new Date(submission.submittedAt).toLocaleString('ja-JP')}
                        </span>
                        {submission.completedAt && (
                          <span>
                            ✔ 完了: {new Date(submission.completedAt).toLocaleString('ja-JP')}
                          </span>
                        )}
                      </div>

                      {submission.errorMessage && (
                        <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-600 border border-red-100">
                          <span className="font-medium">エラー: </span>
                          {submission.errorMessage}
                        </div>
                      )}

                      {submission.screenshot && (
                        <button
                          onClick={() => setSelectedScreenshot(submission.screenshot)}
                          className="mt-2 flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-700"
                        >
                          <span>🖼️</span>
                          <span>スクリーンショットを表示</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* スクリーンショットモーダル */}
      {selectedScreenshot && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedScreenshot(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-white rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">スクリーンショット</h3>
              <button
                onClick={() => setSelectedScreenshot(null)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>
            <div className="overflow-auto max-h-[calc(90vh-64px)]">
              <img
                src={selectedScreenshot}
                alt="フォーム送信スクリーンショット"
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
