import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'

export async function GET() {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('id, oab_number, full_name, is_admin, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar usuários' }, { status: 500 })
    }

    return NextResponse.json({ users })
  } catch (err) {
    console.error('Admin users error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { user_id } = await req.json()

    // Can't delete self
    if (user_id === sessionData.userId) {
      return NextResponse.json({ error: 'Não é possível deletar a si mesmo' }, { status: 400 })
    }

    // End active sessions first
    await supabaseAdmin
      .from('sessions')
      .update({ is_active: false, ended_at: new Date().toISOString() })
      .eq('user_id', user_id)
      .eq('is_active', true)

    const { error } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', user_id)

    if (error) {
      return NextResponse.json({ error: 'Erro ao deletar usuário' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Delete user error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
