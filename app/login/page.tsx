'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [oab, setOab] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oab_number: oab.toUpperCase().trim(), password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Erro ao fazer login')
        return
      }

      if (data.isAdmin) {
        router.push('/admin')
      } else {
        router.push('/workspace')
      }
    } catch {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a0d14',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background orbs */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-5%',
        width: '400px', height: '400px',
        background: 'radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none',
        animation: 'float 8s ease-in-out infinite',
      }} />
      <div style={{
        position: 'fixed', bottom: '-15%', left: '-10%',
        width: '500px', height: '500px',
        background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none',
        animation: 'float 10s ease-in-out infinite reverse',
      }} />

      <div style={{ width: '100%', maxWidth: '420px', position: 'relative', zIndex: 1 }}
           className="animate-fadeIn">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)',
            borderRadius: '20px', padding: '6px 14px', marginBottom: '20px',
            fontSize: '11px', fontWeight: 600, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: '#c9a84c',
          }}>
            <span>⚖</span> OABSP / CAASP
          </div>
          <h1 style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: 'clamp(22px, 5vw, 28px)',
            fontWeight: 700, color: '#eef0f6',
            lineHeight: 1.2, marginBottom: '8px',
          }}>
            Baia de Trabalho<br />
            <span style={{ color: '#c9a84c' }}>Compartilhado</span>
          </h1>
          <p style={{ fontSize: '14px', color: '#8b90a8' }}>
            Acesse com seu número OAB e senha
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: '#1a1f2e',
          border: '1px solid #2a3045',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
        }}>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{
                fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
                textTransform: 'uppercase', color: '#5a6080',
              }}>
                Número OAB
              </label>
              <input
                type="text"
                value={oab}
                onChange={e => setOab(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                required
                style={{
                  background: '#0f1320', border: '1px solid #2a3045', borderRadius: '8px',
                  padding: '12px 16px', fontSize: '15px', color: '#eef0f6',
                  outline: 'none', width: '100%', fontFamily: 'inherit',
                  letterSpacing: '0.1em',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = '#c9a84c'}
                onBlur={e => e.target.style.borderColor = '#2a3045'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{
                fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
                textTransform: 'uppercase', color: '#5a6080',
              }}>
                Senha
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{
                    background: '#0f1320', border: '1px solid #2a3045', borderRadius: '8px',
                    padding: '12px 44px 12px 16px', fontSize: '15px', color: '#eef0f6',
                    outline: 'none', width: '100%', fontFamily: 'inherit',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = '#c9a84c'}
                  onBlur={e => e.target.style.borderColor = '#2a3045'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '12px', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    color: '#5a6080', cursor: 'pointer', fontSize: '16px', padding: '2px',
                  }}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: '8px', padding: '12px 14px',
                fontSize: '13px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px',
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !oab || !password}
              style={{
                background: loading || !oab || !password
                  ? 'rgba(201,168,76,0.3)'
                  : 'linear-gradient(135deg, #c9a84c 0%, #e8c878 100%)',
                color: loading || !oab || !password ? '#8b90a8' : '#0a0d14',
                border: 'none', borderRadius: '8px', padding: '13px 24px',
                fontSize: '14px', fontWeight: 600, cursor: loading || !oab || !password ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', letterSpacing: '0.04em',
                transition: 'all 0.2s', width: '100%',
              }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <SpinnerSVG /> Entrando...
                </span>
              ) : 'Entrar'}
            </button>
          </form>

          <div style={{
            marginTop: '24px', paddingTop: '20px',
            borderTop: '1px solid #2a3045',
            textAlign: 'center',
          }}>
            <span style={{ fontSize: '14px', color: '#5a6080' }}>
              Primeiro acesso?{' '}
            </span>
            <Link href="/register" style={{
              fontSize: '14px', color: '#c9a84c', textDecoration: 'none', fontWeight: 500,
            }}>
              Cadastre-se
            </Link>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '12px', color: '#3a4060' }}>
          Sistema de Monitoramento de Baias de Coworking
        </p>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.4s ease forwards; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

function SpinnerSVG() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" style={{ animation: 'spin 0.8s linear infinite' }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="20 18" />
    </svg>
  )
}
