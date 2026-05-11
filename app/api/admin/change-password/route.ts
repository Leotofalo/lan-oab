import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'
import { hashPassword } from '@/lib/crypto'

export async function POST(req: NextRequest) {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { user_id, new_password } = await req.json()

    if (!user_id || !new_password || new_password.length < 4) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })
    }

    const passwordHash = await hashPassword(new_password)

    const { error } = await supabaseAdmin
      .from('users')
      .update({ password_hash: passwordHash })
      .eq('id', user_id)

    if (error) {
      return NextResponse.json({ error: 'Erro ao atualizar senha' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Change password error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
