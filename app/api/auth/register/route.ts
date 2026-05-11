import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { hashPassword } from '@/lib/crypto'

export async function POST(req: NextRequest) {
  try {
    const { oab_number, password, full_name } = await req.json()

    if (!oab_number || !password) {
      return NextResponse.json({ error: 'Dados obrigatórios faltando' }, { status: 400 })
    }

    const oab = String(oab_number).toUpperCase().trim()

    // Validate OAB format: up to 6 digits
    if (!/^\d{1,6}$/.test(oab)) {
      return NextResponse.json({ error: 'Número OAB deve conter apenas dígitos (máx. 6)' }, { status: 400 })
    }

    if (password.length < 4) {
      return NextResponse.json({ error: 'Senha deve ter ao menos 4 caracteres' }, { status: 400 })
    }

    // Check if user already exists
    const { data: existing } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('oab_number', oab)
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Número OAB já cadastrado' }, { status: 409 })
    }

    const passwordHash = await hashPassword(password)

    const { data: newUser, error } = await supabaseAdmin
      .from('users')
      .insert({
        oab_number: oab,
        password_hash: passwordHash,
        full_name: full_name?.trim() || null,
        is_admin: false,
      })
      .select('id, oab_number, full_name')
      .single()

    if (error) {
      console.error('Register error:', error)
      return NextResponse.json({ error: 'Erro ao cadastrar usuário' }, { status: 500 })
    }

    return NextResponse.json({ success: true, user: newUser })
  } catch (err) {
    console.error('Register error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
