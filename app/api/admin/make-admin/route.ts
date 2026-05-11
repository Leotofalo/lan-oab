import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'

export async function POST(req: NextRequest) {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { user_id, is_admin } = await req.json()

    if (user_id === sessionData.userId) {
      return NextResponse.json({ error: 'Não pode alterar o próprio status de admin' }, { status: 400 })
    }

    const { error } = await supabaseAdmin
      .from('users')
      .update({ is_admin: Boolean(is_admin) })
      .eq('id', user_id)

    if (error) {
      return NextResponse.json({ error: 'Erro ao atualizar permissão' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Make admin error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
