import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// DELETE: 企業削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id)
    if (isNaN(id)) {
      return NextResponse.json({ error: '無効なIDです' }, { status: 400 })
    }

    await prisma.company.delete({ where: { id } })
    return NextResponse.json({ message: '企業を削除しました' })
  } catch (error) {
    return NextResponse.json(
      { error: '企業の削除に失敗しました' },
      { status: 500 }
    )
  }
}

// PUT: 企業更新
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id)
    if (isNaN(id)) {
      return NextResponse.json({ error: '無効なIDです' }, { status: 400 })
    }

    const body = await request.json()
    const { name, url, notes } = body

    if (!name || !url) {
      return NextResponse.json(
        { error: '企業名とURLは必須です' },
        { status: 400 }
      )
    }

    const company = await prisma.company.update({
      where: { id },
      data: { name, url, notes: notes || null },
    })

    return NextResponse.json({ company })
  } catch (error) {
    return NextResponse.json(
      { error: '企業情報の更新に失敗しました' },
      { status: 500 }
    )
  }
}
