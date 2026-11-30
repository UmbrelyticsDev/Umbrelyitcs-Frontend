import { useEffect, useRef, useState, useCallback } from 'react'
import { Alert, Box, Link, Typography } from '@material-ui/core'
import useAuth from '../../hooks/useAuth'

// Google Sign-In via Google Identity Services (loaded from Google's CDN, so no
// npm dependency is required). Renders nothing until REACT_APP_GOOGLE_CLIENT_ID
// is configured, so the rest of the auth page is unaffected when it's absent.
const CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID
const GIS_SRC = 'https://accounts.google.com/gsi/client'
// Mirrors the placeholders in RegisterIndependentForm — swap when real pages exist.
const TERMS_URL = '#'
const PRIVACY_URL = '#'

let gisPromise = null
const loadGis = () => {
  if (typeof window !== 'undefined' && window.google?.accounts?.id)
    return Promise.resolve()
  if (gisPromise) return gisPromise
  gisPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', reject)
      return
    }
    const s = document.createElement('script')
    s.src = GIS_SRC
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = reject
    document.head.appendChild(s)
  })
  return gisPromise
}

export default function GoogleSignInButton() {
  const { loginWithGoogle } = useAuth()
  const btnRef = useRef(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const handleCredential = useCallback(
    async (resp) => {
      setError('')
      setInfo('')
      try {
        const res = await loginWithGoogle(resp.credential)
        // When status !== 1 no redirect happened (e.g. a new account that is
        // now pending approval) — surface the backend message in place.
        if (res && res.status !== 1) {
          setInfo(res.message || 'Your account is being reviewed.')
        }
      } catch (e) {
        setError(
          e?.response?.data?.error ||
            'Google sign-in failed. Please try again.',
        )
      }
    },
    [loginWithGoogle],
  )

  useEffect(() => {
    if (!CLIENT_ID) return undefined
    let cancelled = false
    loadGis()
      .then(() => {
        if (cancelled || !btnRef.current || !window.google?.accounts?.id)
          return
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: handleCredential,
        })
        btnRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(btnRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 400,
        })
      })
      .catch(() => setError('Could not load Google sign-in.'))
    return () => {
      cancelled = true
    }
  }, [handleCredential])

  if (!CLIENT_ID) return null

  return (
    <Box sx={{ my: 2 }}>
      <Typography
        variant="caption"
        align="center"
        sx={{ display: 'block', color: 'text.secondary', mb: 1 }}
      >
        or
      </Typography>
      <Box
        ref={btnRef}
        sx={{ display: 'flex', justifyContent: 'center', minHeight: 44 }}
      />
      <Typography
        variant="caption"
        align="center"
        sx={{ display: 'block', color: 'text.secondary', mt: 1.5 }}
      >
        By continuing, you agree to our{' '}
        <Link href={TERMS_URL} target="_blank" rel="noopener">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href={PRIVACY_URL} target="_blank" rel="noopener">
          Privacy Policy
        </Link>
        .
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      {info && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {info}
        </Alert>
      )}
    </Box>
  )
}
