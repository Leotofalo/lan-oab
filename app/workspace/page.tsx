'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'

const MAX_SECONDS = 7200 // 2 hours

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function WorkspacePage() {
  const router = useRouter()
  const [step, setStep] = useState<'select' | 'running'>('select')
  const [station, setStation] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [userData, setUserData] = useState<{ oab: string; name: string | null } | null>(null)
  const [terminated, setTerminated] = useState(false)
  const [showLogout, setShowLogout] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null)

  // Load user info from cookie / API
  useEffect(() => {
    fetch('/api/session/heartbeat', { method: 'POST' })
      .then(r => r.json())
      .then(data => {
        if (data.active) {
          setElapsed(data.elapsed_seconds || 0)
          setStep('running')
        }
      })
      .catch(() => {})
  }, [])

  const startHeartbeat = useCallback(() => {
    heartbeatRef.current = setInterval(async () => {
      try {
        const res = await fetch('/api/session/heartbeat', { method: 'POST' })
        const data = await res.json()
        if (!data.active) {
          clearInterval(heartbeatRef.current!)
          clearInterval(timerRef.current!)
          if (data.terminated_by_admin) {
            setTerminated(true)
          } else {
            setStep('select')
            setElapsed(0)
          }
        } else {
          setElapsed(data.elapsed_seconds)
        }
      } catch { /* ignore */ }
    }, 10000)
  }, [])

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      setElapsed(prev => {
        if (prev >= MAX_SECONDS - 1) {
          clearInterval(timerRef.current!)
          return MAX_SECONDS
        }
        return prev + 1
      })
    }, 1000)
  }, [])

  const handleSelectStation = async (num: number) => {
    setStation(num)
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ station_number: num }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Erro ao iniciar')
        setStation(null)
        return
      }

      setStep('running')
      setElapsed(0)
      startTimer()
      startHeartbeat()
    } catch {
      setError('Erro de conexão')
      setStation(null)
    } finally {
      setLoading(false)
    }
  }

  const handleEndSession = async () => {
    if (!confirm('Deseja encerrar o uso da baia?')) return
    setLoading(true)
    clearInterval(timerRef.current!)
    clearInterval(heartbeatRef.current!)

    await fetch('/api/session/end', { method: 'POST' })
    setStep('select')
    setElapsed(0)
    setStation(null)
    setLoading(false)
  }

  const handleLogout = async () => {
    if (step === 'running') {
      await fetch('/api/session/end', { method: 'POST' })
    }
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const remaining = MAX_SECONDS - elapsed
  const pct = (elapsed / MAX_SECONDS) * 100
  const isWarning = remaining <= 1800 // 30 min
  const isCritical = remaining <= 300  // 5 min

  const timerColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#eef0f6'
  const timerShadow = isCritical
    ? '0 0 40px rgba(239,68,68,0.3)'
    : isWarning
    ? '0 0 40px rgba(245,158,11,0.25)'
    : '0 0 40px rgba(201,168,76,0.2)'

  const barColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#c9a84c'

  // Terminated by admin screen
  if (terminated) {
    return (
      <div style={fullScreenCenter}>
        <div style={{ textAlign: 'center', maxWidth: '400px' }} className="animate-fadeIn">
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔴</div>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '24px', color: '#eef0f6', marginBottom: '12px' }}>
            Sessão Encerrada
          </h2>
          <p style={{ color: '#8b90a8', marginBottom: '28px' }}>
            O administrador encerrou sua sessão nesta baia.
          </p>
          <button onClick={() => { setTerminated(false); setStep('select'); setElapsed(0); setStation(null) }}
            style={btnGold}>
            OK, Entendido
          </button>
        </div>
        <FadeInStyle />
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0d14',
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* BG Orb */}
      <div style={{
        position: 'fixed', top: '20%', right: '-5%', width: '350px', height: '350px',
        background: step === 'running'
          ? `radial-gradient(circle, ${isCritical ? 'rgba(239,68,68,0.06)' : isWarning ? 'rgba(245,158,11,0.06)' : 'rgba(34,197,94,0.06)'} 0%, transparent 70%)`
          : 'radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none', transition: 'background 1s',
        animation: 'float 8s ease-in-out infinite',
      }} />

      {/* Top bar */}
      <div style={{
        padding: '16px 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', borderBottom: '1px solid #1a1f2e',
        position: 'relative', zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{
            background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)',
            borderRadius: '20px', padding: '4px 12px',
            fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: '#c9a84c',
          }}>
            ⚖ OABSP/CAASP
          </span>
          {step === 'running' && station && (
            <span style={{
              background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)',
              borderRadius: '20px', padding: '4px 12px',
              fontSize: '11px', fontWeight: 600, color: '#22c55e',
            }}>
              ● Baia {station}
            </span>
          )}
        </div>
        <button onClick={() => setShowLogout(true)} style={{
          background: 'transparent', border: '1px solid #2a3045', borderRadius: '8px',
          padding: '7px 14px', fontSize: '13px', color: '#8b90a8', cursor: 'pointer',
          fontFamily: 'inherit', transition: 'all 0.2s',
        }}
          onMouseOver={e => { (e.target as HTMLElement).style.borderColor = '#ef4444'; (e.target as HTMLElement).style.color = '#ef4444' }}
          onMouseOut={e => { (e.target as HTMLElement).style.borderColor = '#2a3045'; (e.target as HTMLElement).style.color = '#8b90a8' }}
        >
          Sair
        </button>
      </div>

      {/* Main content */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px', position: 'relative', zIndex: 1,
      }}>
        {step === 'select' ? (
          <div style={{ width: '100%', maxWidth: '480px', textAlign: 'center' }} className="animate-fadeIn">
            <h1 style={{
              fontFamily: '"Playfair Display", serif',
              fontSize: 'clamp(24px, 5vw, 32px)',
              color: '#eef0f6', marginBottom: '8px',
            }}>
              Selecione sua Baia
            </h1>
            <p style={{ color: '#8b90a8', marginBottom: '36px', fontSize: '15px' }}>
              Escolha qual computador você está usando
            </p>

            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px',
              marginBottom: '20px',
            }}>
              {[1, 2, 3, 4].map(num => (
                <button
                  key={num}
                  onClick={() => handleSelectStation(num)}
                  disabled={loading}
                  style={{
                    background: station === num ? 'rgba(201,168,76,0.15)' : '#1a1f2e',
                    border: `1px solid ${station === num ? 'rgba(201,168,76,0.4)' : '#2a3045'}`,
                    borderRadius: '12px', padding: '24px 16px',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s', textAlign: 'center',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                  }}
                  onMouseOver={e => {
                    if (!loading) {
                      (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,168,76,0.4)'
                      ;(e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.08)'
                    }
                  }}
                  onMouseOut={e => {
                    if (station !== num) {
                      (e.currentTarget as HTMLElement).style.borderColor = '#2a3045'
                      ;(e.currentTarget as HTMLElement).style.background = '#1a1f2e'
                    }
                  }}
                >
                  <span style={{ fontSize: '28px' }}>💻</span>
                  <span style={{ fontFamily: '"Playfair Display", serif', fontSize: '18px', color: '#eef0f6' }}>
                    Baia {num}
                  </span>
                  <span style={{ fontSize: '12px', color: '#5a6080' }}>PC {num}</span>
                </button>
              ))}
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: '8px', padding: '12px 14px', fontSize: '13px', color: '#ef4444',
                marginTop: '8px',
              }}>
                {error}
              </div>
            )}

            {loading && (
              <p style={{ color: '#8b90a8', fontSize: '14px', marginTop: '12px' }}>
                Iniciando sessão...
              </p>
            )}
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '520px', textAlign: 'center' }} className="animate-fadeIn">
            {/* Session card */}
            <div style={{
              background: '#1a1f2e', border: '1px solid #2a3045', borderRadius: '20px',
              padding: 'clamp(24px, 5vw, 48px)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)',
            }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{
                  fontSize: '12px', fontWeight: 600, letterSpacing: '0.12em',
                  textTransform: 'uppercase', color: '#5a6080',
                }}>
                  TEMPO DE USO
                </span>
              </div>

              {/* Timer */}
              <div style={{
                fontFamily: '"Playfair Display", serif',
                fontSize: 'clamp(52px, 14vw, 88px)',
                fontWeight: 700, color: timerColor,
                letterSpacing: '-0.02em', lineHeight: 1,
                textShadow: timerShadow,
                marginBottom: '24px',
                animation: isCritical ? 'timerPulse 1s ease-in-out infinite' : 'none',
              }}>
                {formatTime(elapsed)}
              </div>

              {/* Progress bar */}
              <div style={{
                width: '100%', height: '4px', background: '#2a3045',
                borderRadius: '2px', overflow: 'hidden', marginBottom: '12px',
              }}>
                <div style={{
                  width: `${pct}%`, height: '100%', borderRadius: '2px',
                  background: barColor, transition: 'width 1s linear, background 0.3s',
                }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '28px' }}>
                <span style={{ fontSize: '13px', color: '#5a6080' }}>0:00:00</span>
                <span style={{
                  fontSize: '13px', fontWeight: 500,
                  color: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#8b90a8'
                }}>
                  {isWarning ? `⚠ ${formatTime(remaining)} restante` : `Limite: 2:00:00`}
                </span>
                <span style={{ fontSize: '13px', color: '#5a6080' }}>2:00:00</span>
              </div>

              {/* Info row */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: '20px', marginBottom: '28px', flexWrap: 'wrap',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '10px', height: '10px', borderRadius: '50%',
                    background: '#22c55e',
                    boxShadow: '0 0 0 3px rgba(34,197,94,0.15)',
                    animation: 'statusPulse 2s ease-in-out infinite',
                  }} />
                  <span style={{ fontSize: '14px', color: '#8b90a8' }}>Baia {station} — Em uso</span>
                </div>
              </div>

              {/* End session button */}
              <button
                onClick={handleEndSession}
                disabled={loading}
                style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: '10px', padding: '13px 28px',
                  color: '#ef4444', fontSize: '14px', fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  letterSpacing: '0.02em', transition: 'all 0.2s', width: '100%',
                }}
                onMouseOver={e => (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.18)'}
                onMouseOut={e => (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)'}
              >
                {loading ? 'Encerrando...' : '■ Encerrar uso da baia'}
              </button>
            </div>

            {isCritical && (
              <div style={{
                marginTop: '16px', background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px',
                padding: '12px 16px', fontSize: '13px', color: '#ef4444',
              }}>
                ⏰ Atenção! Seu tempo está prestes a expirar. Salve seu trabalho.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Logout confirm modal */}
      {showLogout && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 100, padding: '20px',
        }}>
          <div style={{
            background: '#1a1f2e', border: '1px solid #2a3045', borderRadius: '16px',
            padding: '32px', maxWidth: '360px', width: '100%', textAlign: 'center',
          }} className="animate-fadeIn">
            <div style={{ fontSize: '36px', marginBottom: '12px' }}>🚪</div>
            <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '20px', color: '#eef0f6', marginBottom: '8px' }}>
              Sair do sistema?
            </h3>
            <p style={{ color: '#8b90a8', fontSize: '14px', marginBottom: '24px' }}>
              {step === 'running'
                ? 'Sua sessão na baia será encerrada.'
                : 'Você será desconectado.'}
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowLogout(false)} style={{
                flex: 1, background: 'transparent', border: '1px solid #2a3045',
                borderRadius: '8px', padding: '11px', color: '#8b90a8',
                fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
              }}>
                Cancelar
              </button>
              <button onClick={handleLogout} style={{
                flex: 1, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)',
                borderRadius: '8px', padding: '11px', color: '#ef4444',
                fontSize: '14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      <FadeInStyle />
    </div>
  )
}

const fullScreenCenter: React.CSSProperties = {
  minHeight: '100vh', background: '#0a0d14',
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
}

const btnGold: React.CSSProperties = {
  background: 'linear-gradient(135deg, #c9a84c 0%, #e8c878 100%)',
  color: '#0a0d14', border: 'none', borderRadius: '8px',
  padding: '13px 28px', fontSize: '14px', fontWeight: 600,
  cursor: 'pointer', fontFamily: 'inherit',
}

function FadeInStyle() {
  return (
    <style>{`
      @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
      @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes statusPulse { 0%, 100% { box-shadow: 0 0 0 3px rgba(34,197,94,0.15); } 50% { box-shadow: 0 0 0 7px rgba(34,197,94,0.04); } }
      @keyframes timerPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
      .animate-fadeIn { animation: fadeIn 0.4s ease forwards; }
    `}</style>
  )
}
