import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'

export async function POST() {
  try {
    const sessionData = await getSession()
    if (!sessionData || !sessionData.sessionId) {
      return NextResponse.json({ error: 'Sessão inativa' }, { status: 401 })
    }

    // Check if session was terminated by admin
    const { data: session } = await supabaseAdmin
      .from('sessions')
      .select('is_active, started_at, ended_by_admin')
      .eq('id', sessionData.sessionId)
      .single()

    if (!session || !session.is_active) {
      return NextResponse.json({
        active: false,
        terminated_by_admin: session?.ended_by_admin || false
      })
    }

    // Check 2h limit
    const startedAt = new Date(session.started_at)
    const elapsed = (Date.now() - startedAt.getTime()) / 1000
    if (elapsed >= 7200) {
      await supabaseAdmin
        .from('sessions')
        .update({ is_active: false, ended_at: new Date().toISOString() })
        .eq('id', sessionData.sessionId)

      return NextResponse.json({ active: false, reason: 'timeout' })
    }

    // Update heartbeat
    await supabaseAdmin
      .from('sessions')
      .update({ last_heartbeat: new Date().toISOString() })
      .eq('id', sessionData.sessionId)

    return NextResponse.json({
      active: true,
      elapsed_seconds: Math.floor(elapsed),
      remaining_seconds: Math.floor(7200 - elapsed)
    })
  } catch (err) {
    console.error('Heartbeat error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
