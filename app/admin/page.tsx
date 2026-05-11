'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

type UserRow = {
  id: string
  oab_number: string
  full_name: string | null
  is_admin: boolean
  created_at: string
}

type SessionRow = {
  id: string
  station_number: number
  started_at: string
  last_heartbeat: string
  is_active: boolean
  users: { id: string; oab_number: string; full_name: string | null }
}

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function elapsedSeconds(startedAt: string) {
  return Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
}

export default function AdminPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'stations' | 'users'>('stations')
  const [users, setUsers] = useState<UserRow[]>([])
  const [sessions, setSessions] = useState<SessionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)

  // Modal states
  const [modal, setModal] = useState<
    | { type: 'changePass'; user: UserRow }
    | { type: 'makeAdmin'; user: UserRow; toAdmin: boolean }
    | { type: 'endSession'; session: SessionRow }
    | { type: 'deleteUser'; user: UserRow }
    | null
  >(null)
  const [modalInput, setModalInput] = useState('')
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState('')
  const [toast, setToast] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const loadData = useCallback(async () => {
    const [usersRes, sessionsRes] = await Promise.all([
      fetch('/api/admin/users'),
      fetch('/api/admin/sessions'),
    ])

    if (usersRes.status === 403 || sessionsRes.status === 403) {
      router.push('/login')
      return
    }

    const usersData = await usersRes.json()
    const sessionsData = await sessionsRes.json()

    if (usersData.users) setUsers(usersData.users)
    if (sessionsData.sessions) setSessions(sessionsData.sessions)
    setLoading(false)
  }, [router])

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 15000)
    const tickInterval = setInterval(() => setTick(t => t + 1), 1000)
    return () => { clearInterval(interval); clearInterval(tickInterval) }
  }, [loadData])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const handleEndSession = async (sessionId: string) => {
    setModalLoading(true)
    const res = await fetch('/api/admin/sessions', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    })
    if (res.ok) {
      showToast('Sessão encerrada com sucesso')
      setModal(null)
      await loadData()
    } else {
      setModalError('Erro ao encerrar sessão')
    }
    setModalLoading(false)
  }

  const handleChangePassword = async () => {
    if (!modal || modal.type !== 'changePass') return
    if (!modalInput || modalInput.length < 4) {
      setModalError('Senha deve ter pelo menos 4 caracteres')
      return
    }
    setModalLoading(true)
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: modal.user.id, new_password: modalInput }),
    })
    if (res.ok) {
      showToast('Senha alterada com sucesso')
      setModal(null)
      setModalInput('')
    } else {
      const d = await res.json()
      setModalError(d.error || 'Erro')
    }
    setModalLoading(false)
  }

  const handleToggleAdmin = async () => {
    if (!modal || modal.type !== 'makeAdmin') return
    setModalLoading(true)
    const res = await fetch('/api/admin/make-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: modal.user.id, is_admin: modal.toAdmin }),
    })
    if (res.ok) {
      showToast(modal.toAdmin ? 'Usuário promovido a admin' : 'Permissão de admin removida')
      setModal(null)
      await loadData()
    } else {
      setModalError('Erro ao alterar permissão')
    }
    setModalLoading(false)
  }

  const handleDeleteUser = async () => {
    if (!modal || modal.type !== 'deleteUser') return
    setModalLoading(true)
    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: modal.user.id }),
    })
    if (res.ok) {
      showToast('Usuário removido')
      setModal(null)
      await loadData()
    } else {
      setModalError('Erro ao remover')
    }
    setModalLoading(false)
  }

  const openModal = (m: typeof modal) => {
    setModal(m)
    setModalInput('')
    setModalError('')
    setModalLoading(false)
  }

  // Get active session for a station
  const getStationSession = (num: number) =>
    sessions.find(s => s.station_number === num && s.is_active)

  const totalActive = sessions.filter(s => s.is_active).length

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0a0d14', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '2px solid #2a3045', borderTopColor: '#c9a84c', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#8b90a8', fontSize: '14px' }}>Carregando painel...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0d14', fontFamily: '"DM Sans", sans-serif' }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: '20px', right: '20px', zIndex: 1000,
          background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)',
          borderRadius: '10px', padding: '12px 20px', color: '#22c55e',
          fontSize: '14px', fontWeight: 500,
          animation: 'fadeIn 0.3s ease',
        }}>
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <header style={{
        background: '#0f1320', borderBottom: '1px solid #1a1f2e',
        padding: '14px 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{
            background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)',
            borderRadius: '20px', padding: '4px 12px',
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: '#c9a84c',
          }}>
            ⚖ OABSP/CAASP
          </span>
          <span style={{
            background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
            borderRadius: '20px', padding: '4px 12px',
            fontSize: '11px', fontWeight: 600, color: '#60a5fa',
          }}>
            ADMIN
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', color: '#5a6080' }}>
            {totalActive} / 4 baias ativas
          </span>
          <button onClick={loadData} style={{
            background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.15)',
            borderRadius: '8px', padding: '7px 12px', color: '#c9a84c',
            fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit',
          }}>
            ↻ Atualizar
          </button>
          <button onClick={handleLogout} style={{
            background: 'transparent', border: '1px solid #2a3045', borderRadius: '8px',
            padding: '7px 14px', fontSize: '13px', color: '#8b90a8', cursor: 'pointer',
            fontFamily: 'inherit',
          }}>
            Sair
          </button>
        </div>
      </header>

      {/* Title */}
      <div style={{ padding: '28px 24px 0' }}>
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: '26px', color: '#eef0f6', marginBottom: '4px' }}>
          Painel de Monitoramento
        </h1>
        <p style={{ color: '#5a6080', fontSize: '14px' }}>
          Baia de Trabalho Compartilhado — Monitoramento em tempo real
        </p>
      </div>

      {/* Tabs */}
      <div style={{ padding: '20px 24px 0', display: 'flex', gap: '4px', borderBottom: '1px solid #1a1f2e', marginTop: '16px' }}>
        {([['stations', '💻 Baias em Tempo Real'], ['users', '👥 Usuários Cadastrados']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            background: tab === key ? '#1a1f2e' : 'transparent',
            border: 'none', borderBottom: tab === key ? '2px solid #c9a84c' : '2px solid transparent',
            padding: '10px 18px', fontSize: '14px', fontWeight: tab === key ? 600 : 400,
            color: tab === key ? '#eef0f6' : '#5a6080', cursor: 'pointer',
            fontFamily: 'inherit', transition: 'all 0.2s', borderRadius: '8px 8px 0 0',
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        {tab === 'stations' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {[1, 2, 3, 4].map(num => {
                const sess = getStationSession(num)
                const isActive = !!sess
                const secs = sess ? elapsedSeconds(sess.started_at) + tick * 0 : 0
                // Use tick to force re-render but compute from start time
                const liveSecs = sess ? elapsedSeconds(sess.started_at) : 0
                const pct = Math.min((liveSecs / 7200) * 100, 100)
                const remaining = Math.max(7200 - liveSecs, 0)
                const isWarn = remaining <= 1800
                const isCrit = remaining <= 300

                return (
                  <div key={num} style={{
                    background: isActive ? '#1a1f2e' : '#141825',
                    border: `1px solid ${isActive ? (isCrit ? 'rgba(239,68,68,0.3)' : isWarn ? 'rgba(245,158,11,0.3)' : 'rgba(34,197,94,0.2)') : '#1f2536'}`,
                    borderRadius: '14px', padding: '22px',
                    transition: 'all 0.3s',
                    boxShadow: isActive ? '0 8px 32px rgba(0,0,0,0.3)' : 'none',
                  }}>
                    {/* Station header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0,
                          background: isActive ? '#22c55e' : '#3a4060',
                          boxShadow: isActive ? '0 0 0 3px rgba(34,197,94,0.15)' : 'none',
                          animation: isActive ? 'statusPulse 2s ease-in-out infinite' : 'none',
                        }} />
                        <span style={{ fontFamily: '"Playfair Display", serif', fontSize: '18px', color: '#eef0f6' }}>
                          Baia {num}
                        </span>
                      </div>
                      <span style={{
                        fontSize: '12px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                        background: isActive
                          ? (isCrit ? 'rgba(239,68,68,0.1)' : isWarn ? 'rgba(245,158,11,0.1)' : 'rgba(34,197,94,0.1)')
                          : 'rgba(58,64,96,0.3)',
                        color: isActive
                          ? (isCrit ? '#ef4444' : isWarn ? '#f59e0b' : '#22c55e')
                          : '#5a6080',
                        border: `1px solid ${isActive
                          ? (isCrit ? 'rgba(239,68,68,0.2)' : isWarn ? 'rgba(245,158,11,0.2)' : 'rgba(34,197,94,0.2)')
                          : '#2a3045'}`,
                      }}>
                        {isActive ? 'Em uso' : 'Ocioso'}
                      </span>
                    </div>

                    {isActive && sess ? (
                      <>
                        <div style={{ marginBottom: '12px' }}>
                          <p style={{ fontSize: '13px', color: '#5a6080', marginBottom: '2px' }}>Usuário</p>
                          <p style={{ fontSize: '15px', color: '#eef0f6', fontWeight: 500 }}>
                            {sess.users?.full_name || `OAB ${sess.users?.oab_number}`}
                          </p>
                          <p style={{ fontSize: '12px', color: '#c9a84c' }}>OAB {sess.users?.oab_number}</p>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{
                              fontFamily: '"Playfair Display", serif',
                              fontSize: '22px', fontWeight: 700,
                              color: isCrit ? '#ef4444' : isWarn ? '#f59e0b' : '#eef0f6',
                            }}>
                              {formatTime(liveSecs)}
                            </span>
                            <span style={{ fontSize: '13px', color: '#5a6080', alignSelf: 'flex-end' }}>
                              -{formatTime(remaining)}
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '3px', background: '#2a3045', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{
                              width: `${pct}%`, height: '100%', borderRadius: '2px', transition: 'width 1s linear',
                              background: isCrit ? '#ef4444' : isWarn ? '#f59e0b' : '#22c55e',
                            }} />
                          </div>
                        </div>

                        <button
                          onClick={() => openModal({ type: 'endSession', session: sess })}
                          style={{
                            width: '100%', background: 'rgba(239,68,68,0.08)',
                            border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px',
                            padding: '9px', color: '#ef4444', fontSize: '13px',
                            fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                          }}>
                          Encerrar Sessão
                        </button>
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px 0' }}>
                        <span style={{ fontSize: '28px', opacity: 0.3 }}>💻</span>
                        <p style={{ fontSize: '13px', color: '#3a4060', marginTop: '8px' }}>Aguardando login</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Active sessions list */}
            {sessions.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '18px', color: '#eef0f6', marginBottom: '12px' }}>
                  Sessões Ativas
                </h3>
                <div style={{ background: '#0f1320', border: '1px solid #1a1f2e', borderRadius: '12px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                      <tr style={{ background: '#1a1f2e' }}>
                        {['Baia', 'Usuário', 'OAB', 'Início', 'Tempo', 'Ação'].map(h => (
                          <th key={h} style={{
                            padding: '12px 16px', textAlign: 'left',
                            fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
                            textTransform: 'uppercase', color: '#5a6080',
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map((sess, i) => {
                        const secs = elapsedSeconds(sess.started_at)
                        return (
                          <tr key={sess.id} style={{
                            borderTop: i > 0 ? '1px solid #1a1f2e' : 'none',
                            background: 'transparent',
                          }}>
                            <td style={{ padding: '14px 16px', color: '#eef0f6', fontWeight: 600 }}>#{sess.station_number}</td>
                            <td style={{ padding: '14px 16px', color: '#eef0f6' }}>
                              {sess.users?.full_name || '—'}
                            </td>
                            <td style={{ padding: '14px 16px', color: '#c9a84c', fontFamily: 'monospace' }}>
                              {sess.users?.oab_number}
                            </td>
                            <td style={{ padding: '14px 16px', color: '#8b90a8', fontSize: '13px' }}>
                              {new Date(sess.started_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td style={{ padding: '14px 16px', color: secs > 5400 ? '#ef4444' : secs > 3600 ? '#f59e0b' : '#22c55e', fontFamily: 'monospace' }}>
                              {formatTime(secs)}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <button
                                onClick={() => openModal({ type: 'endSession', session: sess })}
                                style={{
                                  background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                                  borderRadius: '6px', padding: '5px 12px', color: '#ef4444',
                                  fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit',
                                }}>
                                Encerrar
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <p style={{ fontSize: '14px', color: '#5a6080' }}>
                {users.length} usuário(s) cadastrado(s)
              </p>
            </div>
            <div style={{ background: '#0f1320', border: '1px solid #1a1f2e', borderRadius: '12px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#1a1f2e' }}>
                    {['OAB', 'Nome', 'Tipo', 'Cadastro', 'Ações'].map(h => (
                      <th key={h} style={{
                        padding: '12px 16px', textAlign: 'left',
                        fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
                        textTransform: 'uppercase', color: '#5a6080',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, i) => (
                    <tr key={user.id} style={{ borderTop: i > 0 ? '1px solid #1a1f2e' : 'none' }}>
                      <td style={{ padding: '14px 16px', color: '#c9a84c', fontFamily: 'monospace', fontWeight: 600 }}>
                        {user.oab_number}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#eef0f6' }}>
                        {user.full_name || <span style={{ color: '#3a4060' }}>—</span>}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500,
                          background: user.is_admin ? 'rgba(59,130,246,0.1)' : 'rgba(201,168,76,0.08)',
                          color: user.is_admin ? '#60a5fa' : '#c9a84c',
                          border: `1px solid ${user.is_admin ? 'rgba(59,130,246,0.2)' : 'rgba(201,168,76,0.15)'}`,
                        }}>
                          {user.is_admin ? '★ Admin' : 'Usuário'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', color: '#5a6080', fontSize: '13px' }}>
                        {new Date(user.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button onClick={() => openModal({ type: 'changePass', user })} style={actionBtn}>
                            🔑 Senha
                          </button>
                          <button onClick={() => openModal({ type: 'makeAdmin', user, toAdmin: !user.is_admin })} style={actionBtn}>
                            {user.is_admin ? '▽ Remover Admin' : '★ Tornar Admin'}
                          </button>
                          <button onClick={() => openModal({ type: 'deleteUser', user })} style={{
                            ...actionBtn,
                            background: 'rgba(239,68,68,0.08)',
                            color: '#ef4444',
                            border: '1px solid rgba(239,68,68,0.15)',
                          }}>
                            🗑 Remover
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 200, padding: '20px',
        }} onClick={e => { if (e.target === e.currentTarget) setModal(null) }}>
          <div style={{
            background: '#1a1f2e', border: '1px solid #2a3045', borderRadius: '16px',
            padding: '28px', maxWidth: '400px', width: '100%',
            animation: 'fadeIn 0.2s ease',
          }}>
            {modal.type === 'changePass' && (
              <>
                <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '20px', color: '#eef0f6', marginBottom: '6px' }}>
                  Alterar Senha
                </h3>
                <p style={{ color: '#8b90a8', fontSize: '14px', marginBottom: '20px' }}>
                  OAB {modal.user.oab_number} — {modal.user.full_name || 'Sem nome'}
                </p>
                <input
                  type="password"
                  placeholder="Nova senha (mín. 4 caracteres)"
                  value={modalInput}
                  onChange={e => setModalInput(e.target.value)}
                  style={modalInputStyle}
                  onFocus={e => e.target.style.borderColor = '#c9a84c'}
                  onBlur={e => e.target.style.borderColor = '#2a3045'}
                />
                {modalError && <p style={{ color: '#ef4444', fontSize: '13px', marginTop: '8px' }}>{modalError}</p>}
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button onClick={() => setModal(null)} style={modalCancelBtn}>Cancelar</button>
                  <button onClick={handleChangePassword} disabled={modalLoading} style={modalConfirmBtn}>
                    {modalLoading ? 'Salvando...' : 'Salvar Senha'}
                  </button>
                </div>
              </>
            )}

            {modal.type === 'makeAdmin' && (
              <>
                <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '20px', color: '#eef0f6', marginBottom: '6px' }}>
                  {modal.toAdmin ? 'Tornar Administrador' : 'Remover Admin'}
                </h3>
                <p style={{ color: '#8b90a8', fontSize: '14px', marginBottom: '20px' }}>
                  {modal.toAdmin
                    ? `Conceder permissões de admin a OAB ${modal.user.oab_number}?`
                    : `Remover permissões de admin de OAB ${modal.user.oab_number}?`}
                </p>
                {modalError && <p style={{ color: '#ef4444', fontSize: '13px', marginBottom: '12px' }}>{modalError}</p>}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setModal(null)} style={modalCancelBtn}>Cancelar</button>
                  <button onClick={handleToggleAdmin} disabled={modalLoading} style={modalConfirmBtn}>
                    {modalLoading ? 'Processando...' : 'Confirmar'}
                  </button>
                </div>
              </>
            )}

            {modal.type === 'endSession' && (
              <>
                <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '20px', color: '#eef0f6', marginBottom: '6px' }}>
                  Encerrar Sessão
                </h3>
                <p style={{ color: '#8b90a8', fontSize: '14px', marginBottom: '20px' }}>
                  Encerrar sessão da Baia {modal.session.station_number}?<br />
                  <span style={{ color: '#c9a84c' }}>OAB {modal.session.users?.oab_number}</span>
                </p>
                {modalError && <p style={{ color: '#ef4444', fontSize: '13px', marginBottom: '12px' }}>{modalError}</p>}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setModal(null)} style={modalCancelBtn}>Cancelar</button>
                  <button onClick={() => handleEndSession(modal.session.id)} disabled={modalLoading}
                    style={{ ...modalConfirmBtn, background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>
                    {modalLoading ? 'Encerrando...' : 'Encerrar'}
                  </button>
                </div>
              </>
            )}

            {modal.type === 'deleteUser' && (
              <>
                <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '20px', color: '#ef4444', marginBottom: '6px' }}>
                  Remover Usuário
                </h3>
                <p style={{ color: '#8b90a8', fontSize: '14px', marginBottom: '20px' }}>
                  Remover permanentemente OAB {modal.user.oab_number}?<br />
                  Esta ação não pode ser desfeita.
                </p>
                {modalError && <p style={{ color: '#ef4444', fontSize: '13px', marginBottom: '12px' }}>{modalError}</p>}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setModal(null)} style={modalCancelBtn}>Cancelar</button>
                  <button onClick={handleDeleteUser} disabled={modalLoading}
                    style={{ ...modalConfirmBtn, background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>
                    {modalLoading ? 'Removendo...' : 'Remover'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes statusPulse { 0%, 100% { box-shadow: 0 0 0 3px rgba(34,197,94,0.15); } 50% { box-shadow: 0 0 0 7px rgba(34,197,94,0.04); } }
      `}</style>
    </div>
  )
}

const actionBtn: React.CSSProperties = {
  background: 'rgba(201,168,76,0.06)',
  border: '1px solid rgba(201,168,76,0.15)',
  borderRadius: '6px', padding: '5px 10px',
  color: '#c9a84c', fontSize: '12px',
  cursor: 'pointer', fontFamily: 'inherit',
  whiteSpace: 'nowrap',
}

const modalInputStyle: React.CSSProperties = {
  background: '#0f1320', border: '1px solid #2a3045', borderRadius: '8px',
  padding: '11px 14px', fontSize: '14px', color: '#eef0f6',
  outline: 'none', width: '100%', fontFamily: 'inherit',
  transition: 'border-color 0.2s',
}

const modalCancelBtn: React.CSSProperties = {
  flex: 1, background: 'transparent', border: '1px solid #2a3045',
  borderRadius: '8px', padding: '10px', color: '#8b90a8',
  fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
}

const modalConfirmBtn: React.CSSProperties = {
  flex: 1, background: 'linear-gradient(135deg, #c9a84c, #e8c878)',
  border: 'none', borderRadius: '8px', padding: '10px',
  color: '#0a0d14', fontSize: '14px', fontWeight: 600,
  cursor: 'pointer', fontFamily: 'inherit',
}
