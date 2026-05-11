import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { verifyPassword } from '@/lib/crypto'
import { createToken } from '@/lib/session'

export async function POST(req: NextRequest) {
  try {
    const { oab_number, password } = await req.json()

    if (!oab_number || !password) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })
    }

    const oab = String(oab_number).toUpperCase().trim()

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('oab_number', oab)
      .single()

    if (error || !user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 401 })
    }

    const valid = await verifyPassword(password, user.password_hash)
    if (!valid) {
      return NextResponse.json({ error: 'Senha incorreta' }, { status: 401 })
    }

    const token = await createToken({
      userId: user.id,
      oabNumber: user.oab_number,
      isAdmin: user.is_admin,
      fullName: user.full_name,
    })

    const response = NextResponse.json({
      success: true,
      isAdmin: user.is_admin,
      user: {
        id: user.id,
        oab_number: user.oab_number,
        full_name: user.full_name,
        is_admin: user.is_admin,
      }
    })

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8 // 8 hours
    })

    return response
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
