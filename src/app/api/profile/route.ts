import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET: プロフィール取得（最新の1件）
export async function GET() {
  try {
    const profile = await prisma.senderProfile.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    })
    return NextResponse.json({ profile })
  } catch (error) {
    return NextResponse.json(
      { error: 'プロフィールの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// POST: プロフィール作成または更新
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, company, phone, department, message } = body

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: '氏名、メールアドレス、メッセージは必須です' },
        { status: 400 }
      )
    }

    // 既存のプロフィールを無効化
    await prisma.senderProfile.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    // 新しいプロフィールを作成
    const profile = await prisma.senderProfile.create({
      data: {
        name,
        email,
        company: company || null,
        phone: phone || null,
        department: department || null,
        message,
        isActive: true,
      },
    })

    return NextResponse.json({ profile }, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'プロフィールの保存に失敗しました' },
      { status: 500 }
    )
  }
}
