import { prisma } from '@/lib/db'
import Link from 'next/link'

async function getDashboardData() {
  const [totalCompanies, totalSubmissions, recentSubmissions, profile] =
    await Promise.all([
      prisma.company.count(),
      prisma.submission.count(),
      prisma.submission.findMany({
        take: 5,
        orderBy: { submittedAt: 'desc' },
        include: { company: true },
      }),
      prisma.senderProfile.findFirst({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ])

  const successCount = await prisma.submission.count({
    where: { status: 'SUCCESS' },
  })
  const failedCount = await prisma.submission.count({
    where: { status: 'FAILED' },
  })

  return {
    totalCompanies,
    totalSubmissions,
    successCount,
    failedCount,
    recentSubmissions,
    profile,
  }
}

export default async function DashboardPage() {
  const data = await getDashboardData()

  const statusLabel = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return { text: '成功', class: 'bg-green-100 text-green-800' }
      case 'FAILED':
        return { text: '失敗', class: 'bg-red-100 text-red-800' }
      case 'PENDING':
        return { text: '処理中', class: 'bg-yellow-100 text-yellow-800' }
      default:
        return { text: status, class: 'bg-gray-100 text-gray-800' }
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-gray-500 mt-1">フォーム自動送信の概況</p>
      </div>

      {/* プロフィール未設定の警告 */}
      {!data.profile && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start space-x-3">
          <span className="text-amber-500 text-xl">⚠️</span>
          <div>
            <p className="text-amber-800 font-medium">送信者プロフィールが未設定です</p>
            <p className="text-amber-700 text-sm mt-1">
              フォーム送信を開始するには、まず
              <Link href="/settings" className="underline font-medium mx-1">
                送信者設定
              </Link>
              でプロフィールを登録してください。
            </p>
          </div>
        </div>
      )}

      {/* 統計カード */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon="🏢"
          label="登録企業数"
          value={data.totalCompanies}
          color="blue"
          href="/companies"
        />
        <StatCard
          icon="📤"
          label="総送信数"
          value={data.totalSubmissions}
          color="purple"
          href="/history"
        />
        <StatCard
          icon="✅"
          label="送信成功"
          value={data.successCount}
          color="green"
          href="/history"
        />
        <StatCard
          icon="❌"
          label="送信失敗"
          value={data.failedCount}
          color="red"
          href="/history"
        />
      </div>

      {/* 最近の送信履歴 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">最近の送信履歴</h2>
          <Link
            href="/history"
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            すべて見る →
          </Link>
        </div>
        {data.recentSubmissions.length === 0 ? (
          <div className="p-12 text-center">
            <span className="text-4xl">📭</span>
            <p className="text-gray-500 mt-3">まだ送信履歴がありません</p>
            <Link
              href="/companies"
              className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              企業を追加して送信する
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {data.recentSubmissions.map((submission) => {
              const status = statusLabel(submission.status)
              return (
                <div
                  key={submission.id}
                  className="p-4 flex items-center justify-between hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-lg">
                      🏢
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {submission.company.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(submission.submittedAt).toLocaleString('ja-JP')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${status.class}`}
                  >
                    {status.text}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* クイックアクション */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/settings"
          className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all"
        >
          <span className="text-2xl">⚙️</span>
          <div>
            <p className="font-medium text-gray-900">送信者設定</p>
            <p className="text-sm text-gray-500">プロフィール情報を設定</p>
          </div>
        </Link>
        <Link
          href="/companies"
          className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all"
        >
          <span className="text-2xl">🏢</span>
          <div>
            <p className="font-medium text-gray-900">企業管理</p>
            <p className="text-sm text-gray-500">企業の追加・送信実行</p>
          </div>
        </Link>
        <Link
          href="/history"
          className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all"
        >
          <span className="text-2xl">📋</span>
          <div>
            <p className="font-medium text-gray-900">送信履歴</p>
            <p className="text-sm text-gray-500">送信結果を確認</p>
          </div>
        </Link>
      </div>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  color,
  href,
}: {
  icon: string
  label: string
  value: number
  color: 'blue' | 'purple' | 'green' | 'red'
  href: string
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700',
    purple: 'bg-purple-50 text-purple-700',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
  }

  return (
    <Link
      href={href}
      className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
    >
      <div className={`inline-flex p-2 rounded-lg ${colorClasses[color]}`}>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </Link>
  )
}
