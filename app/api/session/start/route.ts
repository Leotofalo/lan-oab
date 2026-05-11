import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/session'
import { createToken } from '@/lib/session'

export async function POST(req: NextRequest) {
  try {
    const sessionData = await getSession()
    if (!sessionData) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { station_number } = await req.json()

    if (!station_number || station_number < 1 || station_number > 4) {
      return NextResponse.json({ error: 'Número de estação inválido' }, { status: 400 })
    }

    // Check if user already has active session
    const { data: existingSession } = await supabaseAdmin
      .from('sessions')
      .select('id')
      .eq('user_id', sessionData.userId)
      .eq('is_active', true)
      .single()

    if (existingSession) {
      return NextResponse.json({ error: 'Você já tem uma sessão ativa' }, { status: 409 })
    }

    // Check if station is occupied
    const { data: stationSession } = await supabaseAdmin
      .from('sessions')
      .select('id')
      .eq('station_number', station_number)
      .eq('is_active', true)
      .single()

    if (stationSession) {
      return NextResponse.json({ error: 'Esta baia está ocupada' }, { status: 409 })
    }

    // Create new session
    const { data: newSession, error } = await supabaseAdmin
      .from('sessions')
      .insert({
        user_id: sessionData.userId,
        station_number,
        is_active: true,
        last_heartbeat: new Date().toISOString(),
      })
      .select()
      .single()

    if (error || !newSession) {
      return NextResponse.json({ error: 'Erro ao iniciar sessão' }, { status: 500 })
    }

    // Update auth token with session info
    const newToken = await createToken({
      ...sessionData,
      sessionId: newSession.id,
      stationNumber: station_number,
    })

    const response = NextResponse.json({ success: true, session: newSession })
    response.cookies.set('auth_token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8,
    })

    return response
  } catch (err) {
    console.error('Start session error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
