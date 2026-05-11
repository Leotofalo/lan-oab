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

    const body = await req.json().catch(() => ({}))
    const sessionId = body.session_id || sessionData.sessionId

    if (!sessionId) {
      return NextResponse.json({ error: 'Sessão não encontrada' }, { status: 400 })
    }

    const { error } = await supabaseAdmin
      .from('sessions')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .eq('is_active', true)

    if (error) {
      return NextResponse.json({ error: 'Erro ao encerrar sessão' }, { status: 500 })
    }

    // Update token removing session info
    const newToken = await createToken({
      userId: sessionData.userId,
      oabNumber: sessionData.oabNumber,
      isAdmin: sessionData.isAdmin,
      fullName: sessionData.fullName,
    })

    const response = NextResponse.json({ success: true })
    response.cookies.set('auth_token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8,
    })

    return response
  } catch (err) {
    console.error('End session error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
