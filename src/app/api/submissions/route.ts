import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET: 送信履歴一覧取得
export async function GET() {
  try {
    const submissions = await prisma.submission.findMany({
      orderBy: { submittedAt: 'desc' },
      include: {
        company: true,
      },
    })
    return NextResponse.json({ submissions })
  } catch (error) {
    return NextResponse.json(
      { error: '送信履歴の取得に失敗しました' },
      { status: 500 }
    )
  }
}
