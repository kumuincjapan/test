import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { submitContactForm } from '@/lib/formAutomation'

// POST: フォーム送信実行
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { companyIds } = body

    if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
      return NextResponse.json(
        { error: '送信先企業を選択してください' },
        { status: 400 }
      )
    }

    // アクティブなプロフィールを取得
    const profile = await prisma.senderProfile.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    })

    if (!profile) {
      return NextResponse.json(
        { error: '送信者プロフィールが設定されていません。設定画面でプロフィールを登録してください。' },
        { status: 400 }
      )
    }

    // 企業情報を取得
    const companies = await prisma.company.findMany({
      where: { id: { in: companyIds } },
    })

    if (companies.length === 0) {
      return NextResponse.json(
        { error: '選択された企業が見つかりません' },
        { status: 404 }
      )
    }

    // 送信処理を非同期で実行
    const results = await Promise.allSettled(
      companies.map(async (company) => {
        // 送信記録を作成（PENDING状態）
        const submission = await prisma.submission.create({
          data: {
            companyId: company.id,
            status: 'PENDING',
          },
        })

        try {
          const result = await submitContactForm(
            company.url,
            {
              name: profile.name,
              email: profile.email,
              company: profile.company,
              phone: profile.phone,
              department: profile.department,
              message: profile.message,
            },
            submission.id
          )

          // 結果を更新
          await prisma.submission.update({
            where: { id: submission.id },
            data: {
              status: result.success ? 'SUCCESS' : 'FAILED',
              errorMessage: result.errorMessage || null,
              screenshot: result.screenshotPath || null,
              completedAt: new Date(),
            },
          })

          return {
            companyId: company.id,
            companyName: company.name,
            submissionId: submission.id,
            success: result.success,
            errorMessage: result.errorMessage,
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : '不明なエラー'

          await prisma.submission.update({
            where: { id: submission.id },
            data: {
              status: 'FAILED',
              errorMessage,
              completedAt: new Date(),
            },
          })

          return {
            companyId: company.id,
            companyName: company.name,
            submissionId: submission.id,
            success: false,
            errorMessage,
          }
        }
      })
    )

    const processedResults = results.map((result) => {
      if (result.status === 'fulfilled') {
        return result.value
      }
      return {
        success: false,
        errorMessage: '処理中にエラーが発生しました',
      }
    })

    const successCount = processedResults.filter((r) => r.success).length
    const failCount = processedResults.filter((r) => !r.success).length

    return NextResponse.json({
      message: `送信完了: 成功 ${successCount}件、失敗 ${failCount}件`,
      results: processedResults,
      summary: { successCount, failCount, total: processedResults.length },
    })
  } catch (error) {
    return NextResponse.json(
      { error: '送信処理に失敗しました' },
      { status: 500 }
    )
  }
}
