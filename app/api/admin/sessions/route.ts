import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'

export async function GET() {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { data, error } = await supabaseAdmin
      .from('sessions')
      .select(`
        id,
        station_number,
        started_at,
        last_heartbeat,
        is_active,
        ended_at,
        ended_by_admin,
        users (
          id,
          oab_number,
          full_name
        )
      `)
      .eq('is_active', true)
      .order('station_number')

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar sessões' }, { status: 500 })
    }

    return NextResponse.json({ sessions: data })
  } catch (err) {
    console.error('Admin sessions error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const sessionData = await getSession()
    if (!sessionData?.isAdmin) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { session_id } = await req.json()

    const { error } = await supabaseAdmin
      .from('sessions')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
        ended_by_admin: true,
      })
      .eq('id', session_id)
      .eq('is_active', true)

    if (error) {
      return NextResponse.json({ error: 'Erro ao encerrar sessão' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Admin end session error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
