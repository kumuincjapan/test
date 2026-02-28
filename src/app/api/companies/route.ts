import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET: 企業一覧取得
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        submissions: {
          orderBy: { submittedAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { submissions: true },
        },
      },
    })
    return NextResponse.json({ companies })
  } catch (error) {
    return NextResponse.json(
      { error: '企業一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// POST: 企業追加
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, url, notes } = body

    if (!name || !url) {
      return NextResponse.json(
        { error: '企業名とURLは必須です' },
        { status: 400 }
      )
    }

    // URL形式の簡易バリデーション
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: '有効なURLを入力してください' },
        { status: 400 }
      )
    }

    const company = await prisma.company.create({
      data: {
        name,
        url,
        notes: notes || null,
      },
    })

    return NextResponse.json({ company }, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: '企業の追加に失敗しました' },
      { status: 500 }
    )
  }
}
