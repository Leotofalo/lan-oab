'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ oab: '', fullName: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirm) {
      setError('As senhas não conferem')
      return
    }
    if (form.password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oab_number: form.oab,
          password: form.password,
          full_name: form.fullName,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Erro ao cadastrar')
        return
      }

      router.push('/login?registered=1')
    } catch {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    background: '#0f1320', border: '1px solid #2a3045', borderRadius: '8px',
    padding: '12px 16px', fontSize: '15px', color: '#eef0f6',
    outline: 'none', width: '100%', fontFamily: 'inherit',
    transition: 'border-color 0.2s',
  }

  const labelStyle = {
    fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
    textTransform: 'uppercase' as const, color: '#5a6080',
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0d14', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '20px',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'fixed', top: '-10%', left: '-5%',
        width: '400px', height: '400px',
        background: 'radial-gradient(circle, rgba(201,168,76,0.07) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none',
        animation: 'float 9s ease-in-out infinite',
      }} />

      <div style={{ width: '100%', maxWidth: '440px', position: 'relative', zIndex: 1 }}
           className="animate-fadeIn">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)',
            borderRadius: '20px', padding: '6px 14px', marginBottom: '16px',
            fontSize: '11px', fontWeight: 600, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: '#c9a84c',
          }}>
            <span>⚖</span> OABSP / CAASP
          </div>
          <h1 style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: '24px', fontWeight: 700, color: '#eef0f6', marginBottom: '6px',
          }}>
            Criar Cadastro
          </h1>
          <p style={{ fontSize: '14px', color: '#8b90a8' }}>
            Registre seu número OAB para acessar o sistema
          </p>
        </div>

        <div style={{
          background: '#1a1f2e', border: '1px solid #2a3045', borderRadius: '16px',
          padding: '32px', boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={labelStyle}>Número OAB <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="text"
                value={form.oab}
                onChange={e => setForm(f => ({ ...f, oab: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                placeholder="Somente dígitos (máx. 6)"
                maxLength={6}
                required
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#c9a84c'}
                onBlur={e => e.target.style.borderColor = '#2a3045'}
              />
              <span style={{ fontSize: '11px', color: '#5a6080' }}>
                Apenas números, sem letras ou símbolos
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={labelStyle}>Nome Completo</label>
              <input
                type="text"
                value={form.fullName}
                onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                placeholder="Dr(a). Nome Sobrenome"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#c9a84c'}
                onBlur={e => e.target.style.borderColor = '#2a3045'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={labelStyle}>Senha <span style={{ color: '#ef4444' }}>*</span></label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Mínimo 4 caracteres"
                  required
                  style={{ ...inputStyle, paddingRight: '44px' }}
                  onFocus={e => e.target.style.borderColor = '#c9a84c'}
                  onBlur={e => e.target.style.borderColor = '#2a3045'}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: '#5a6080', cursor: 'pointer', fontSize: '16px',
                  }}>
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={labelStyle}>Confirmar Senha <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="password"
                value={form.confirm}
                onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                placeholder="Repita a senha"
                required
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#c9a84c'}
                onBlur={e => e.target.style.borderColor = '#2a3045'}
              />
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: '8px', padding: '12px 14px', fontSize: '13px',
                color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px',
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !form.oab || !form.password}
              style={{
                background: loading || !form.oab || !form.password
                  ? 'rgba(201,168,76,0.3)'
                  : 'linear-gradient(135deg, #c9a84c 0%, #e8c878 100%)',
                color: loading || !form.oab || !form.password ? '#8b90a8' : '#0a0d14',
                border: 'none', borderRadius: '8px', padding: '13px 24px',
                fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                fontFamily: 'inherit', letterSpacing: '0.04em',
                transition: 'all 0.2s', width: '100%',
              }}>
              {loading ? 'Cadastrando...' : 'Criar Cadastro'}
            </button>
          </form>

          <div style={{
            marginTop: '20px', paddingTop: '18px',
            borderTop: '1px solid #2a3045', textAlign: 'center',
          }}>
            <span style={{ fontSize: '14px', color: '#5a6080' }}>Já tem cadastro? </span>
            <Link href="/login" style={{ fontSize: '14px', color: '#c9a84c', textDecoration: 'none', fontWeight: 500 }}>
              Entrar
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease forwards; }
      `}</style>
    </div>
  )
}
