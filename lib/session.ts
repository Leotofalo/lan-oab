import { cookies } from 'next/headers'

const SECRET = process.env.NEXTAUTH_SECRET || 'default-secret-change-me'

export type SessionData = {
  userId: string
  oabNumber: string
  isAdmin: boolean
  fullName: string | null
  sessionId?: string
  stationNumber?: number
}

// Simple base64 JWT-like token (no external deps)
export async function createToken(data: SessionData): Promise<string> {
  const payload = JSON.stringify({ ...data, iat: Date.now() })
  const encoder = new TextEncoder()
  
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  
  const payloadB64 = btoa(payload)
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  const sigHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
  
  return `${payloadB64}.${sigHex}`
}

export async function verifyToken(token: string): Promise<SessionData | null> {
  try {
    const [payloadB64, sigHex] = token.split('.')
    if (!payloadB64 || !sigHex) return null
    
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )
    
    const sigBytes = new Uint8Array(sigHex.match(/.{2}/g)!.map(h => parseInt(h, 16)))
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payloadB64))
    
    if (!valid) return null
    
    const payload = JSON.parse(atob(payloadB64))
    return payload as SessionData
  } catch {
    return null
  }
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value
  if (!token) return null
  return verifyToken(token)
}
