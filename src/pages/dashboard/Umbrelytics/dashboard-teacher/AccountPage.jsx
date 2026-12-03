import { useState, useEffect } from 'react'
import {
  Container,
  Card,
  CardContent,
  Grid,
  Stack,
  Box,
  Avatar,
  Typography,
  Button,
  Divider,
  Chip,
  CircularProgress,
  Alert,
  LinearProgress,
} from '@material-ui/core'
import { Icon } from '@iconify/react'
import personFill from '@iconify/icons-eva/person-fill'
import emailFill from '@iconify/icons-eva/email-fill'
import awardFill from '@iconify/icons-eva/award-fill'
import homeFill from '@iconify/icons-eva/home-fill'
import Page from '../../../../components/Page'
import axios from 'axios'
import { REST_API_END_POINT } from 'src/constants/Defaultvalues'
import { formatDateLong } from 'src/utils/formatDate'

const user = JSON.parse(localStorage.getItem('user') || '{}')
const user_type = JSON.parse(localStorage.getItem('user_type'))

const fmtDate = (d) => {
  if (!d) return '—'
  try {
    return formatDateLong(d)
  } catch {
    return d
  }
}

const fmtMoney = (amount, currency = 'JMD') =>
  Number(amount) > 0
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
    : 'Free'

const titleCase = (s) => (s || '').replace(/\b\w/g, (c) => c.toUpperCase())

export default function AccountPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [acting, setActing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const teacherId = user?.teacherId

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError('')
        const res = await axios.get(
          `${REST_API_END_POINT}account/summary/${teacherId}?userType=${user_type}`,
        )
        if (res.data?.status === 1 && res.data?.result) {
          setData(res.data.result)
        } else {
          setError(res.data?.message || 'Could not load your account.')
        }
      } catch (e) {
        console.error('Account load failed:', e)
        setError('Could not load your account.')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Start a checkout for a given plan ('trial' | 'pro') and send the user to pay.
  const startCheckout = async (plan) => {
    try {
      setActing(true)
      setActionError('')
      setNotice('')
      const token = localStorage.getItem('accessToken')
      const res = await axios.post(
        `${REST_API_END_POINT}billing/checkout`,
        { plan },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (res.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl
      } else {
        setActionError(res.data?.error || 'Could not start checkout.')
        setActing(false)
      }
    } catch (e) {
      setActionError(e?.response?.data?.error || 'Could not start checkout.')
      setActing(false)
    }
  }

  // Cancel = turn off auto-renew (non-refundable; access kept until expiry).
  const cancelPlan = async () => {
    try {
      setCancelling(true)
      setActionError('')
      setNotice('')
      const token = localStorage.getItem('accessToken')
      const res = await axios.post(
        `${REST_API_END_POINT}billing/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (res.data?.status === 1) {
        setData((d) => (d ? { ...d, plan: { ...d.plan, autoRenew: false } } : d))
        setNotice('Auto-renew is off. You keep access until your plan expires.')
      } else {
        setActionError(res.data?.error || 'Could not cancel.')
      }
    } catch (e) {
      setActionError(e?.response?.data?.error || 'Could not cancel.')
    } finally {
      setCancelling(false)
    }
  }

  const planCode = data?.plan?.code
  const isTrial = planCode === 'trial'
  const isPro = planCode === 'pro'
  const isPaid = isTrial || isPro
  const autoRenew = !!data?.plan?.autoRenew
  const proStr = data ? fmtMoney(data.plan.proPrice, data.plan.currency) : ''
  const trialStr = data ? fmtMoney(data.plan.trialPrice, data.plan.currency) : ''

  return (
    <Page title="Account | Umbrelytics">
      <Container maxWidth="lg">
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4">Account</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Your plan, usage, and billing
          </Typography>
        </Box>

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress />
          </Box>
        )}

        {error && !loading && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {!loading && !error && data && (
          <Grid container spacing={3}>
            {/* Identity */}
            <Grid item xs={12} md={4}>
              <Card sx={{ textAlign: 'center', py: 4 }}>
                <Avatar sx={{ width: 96, height: 96, mx: 'auto', mb: 2 }}>
                  {(data.account.name || 'T').charAt(0).toUpperCase()}
                </Avatar>
                <Typography variant="h5">{data.account.name}</Typography>
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', mb: 1 }}
                >
                  {data.account.role}
                </Typography>
                <Chip label={`${data.account.type} account`} size="small" />
              </Card>
            </Grid>

            {/* Account details */}
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Account details
                  </Typography>
                  <Stack spacing={2.5}>
                    <InfoRow
                      icon={personFill}
                      label="Account name"
                      value={data.account.name}
                    />
                    <InfoRow
                      icon={emailFill}
                      label="Email"
                      value={data.account.email}
                    />
                    <InfoRow
                      icon={awardFill}
                      label="Account type"
                      value={`${data.account.type} — ${data.account.role}`}
                    />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* Plan */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="h6">Plan</Typography>
                    <Chip
                      label={data.plan.name || '—'}
                      color={isPaid ? 'primary' : 'default'}
                      size="small"
                    />
                  </Stack>

                  <Typography variant="h4" sx={{ mb: 0.5 }}>
                    {fmtMoney(data.plan.priceMonthly, data.plan.currency)}
                    {Number(data.plan.priceMonthly) > 0 && (
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{ color: 'text.secondary' }}
                      >
                        {' '}
                        {isTrial ? '/ 7 days' : '/month'}
                      </Typography>
                    )}
                  </Typography>

                  {isPaid && data.plan.expires && (
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary', display: 'block' }}
                    >
                      {data.plan.name} until {fmtDate(data.plan.expires)}
                    </Typography>
                  )}

                  {isPaid && autoRenew && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      {isTrial
                        ? `Auto-renews to Pro at ${proStr}/month on ${fmtDate(
                            data.plan.expires,
                          )} unless you cancel.`
                        : `Auto-renews at ${proStr}/month on ${fmtDate(
                            data.plan.expires,
                          )} unless you cancel.`}
                    </Alert>
                  )}

                  {data.plan.inherited && data.school && (
                    <Alert
                      severity="info"
                      icon={<Box component={Icon} icon={homeFill} />}
                      sx={{ mt: 2 }}
                    >
                      Provided by {data.school.name}
                    </Alert>
                  )}

                  {actionError && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {actionError}
                    </Alert>
                  )}
                  {notice && (
                    <Alert severity="success" sx={{ mt: 2 }}>
                      {notice}
                    </Alert>
                  )}

                  {/* Independents manage their own plan; school teachers inherit it. */}
                  {!data.plan.inherited && (
                    <Box sx={{ mt: 3 }}>
                      {!isPaid && (
                        <Stack spacing={1.5}>
                          <Button
                            variant="contained"
                            fullWidth
                            disabled={acting}
                            onClick={() => startCheckout('pro')}
                          >
                            {acting ? 'Starting…' : `Upgrade to Pro — ${proStr}/mo`}
                          </Button>
                          <Button
                            variant="outlined"
                            fullWidth
                            disabled={acting}
                            onClick={() => startCheckout('trial')}
                          >
                            {`Start 7-day trial — ${trialStr}`}
                          </Button>
                          <Typography
                            variant="caption"
                            sx={{ color: 'text.secondary', textAlign: 'center' }}
                          >
                            The trial auto-renews to Pro at {proStr}/month after 7
                            days. Cancel anytime.
                          </Typography>
                        </Stack>
                      )}

                      {isTrial && (
                        <Button
                          variant="contained"
                          fullWidth
                          disabled={acting}
                          onClick={() => startCheckout('pro')}
                        >
                          {acting
                            ? 'Starting…'
                            : `Upgrade to Pro now — ${proStr}/mo`}
                        </Button>
                      )}

                      {isPro && (
                        <Button
                          variant="outlined"
                          fullWidth
                          disabled={acting}
                          onClick={() => startCheckout('pro')}
                        >
                          {acting ? 'Starting…' : `Renew Pro — ${proStr}/mo`}
                        </Button>
                      )}

                      {/* Cancel (red) — directly below the subscribe button */}
                      {isPaid && autoRenew && (
                        <Button
                          variant="outlined"
                          color="error"
                          fullWidth
                          sx={{ mt: 1 }}
                          disabled={cancelling}
                          onClick={cancelPlan}
                        >
                          {cancelling ? 'Cancelling…' : 'Cancel plan'}
                        </Button>
                      )}
                      {isPaid && !autoRenew && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: 'text.secondary',
                            display: 'block',
                            textAlign: 'center',
                            mt: 1.5,
                          }}
                        >
                          Auto-renew is off — access until{' '}
                          {fmtDate(data.plan.expires)}.
                        </Typography>
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Usage */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    This month&apos;s usage
                  </Typography>
                  <QuotaMeter {...data.quotas.lessonPlans} />
                  <QuotaMeter {...data.quotas.imageDecks} />
                  {data.plan.inherited && (
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        display: 'block',
                        mt: 0.5,
                      }}
                    >
                      Limits are set by your school.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Billing */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Billing
                  </Typography>

                  {data.plan.inherited ? (
                    <Alert severity="info">
                      Billing is managed by your school
                      {data.school?.name ? ` (${data.school.name})` : ''}.
                    </Alert>
                  ) : (
                    <Grid container spacing={2}>
                      <ReadRow label="Plan" value={data.plan.name} />
                      <ReadRow
                        label="Status"
                        value={titleCase(data.billing.status)}
                      />
                      <ReadRow
                        label={autoRenew ? 'Renews on' : 'Access until'}
                        value={isPaid ? fmtDate(data.plan.expires) : '—'}
                      />
                      <ReadRow
                        label="Amount"
                        value={fmtMoney(
                          data.plan.priceMonthly,
                          data.plan.currency,
                        )}
                      />
                    </Grid>
                  )}

                  <Divider sx={{ my: 3 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Billing history
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    No charges yet.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Container>
    </Page>
  )
}

function InfoRow({ icon, label, value }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Box
        component={Icon}
        icon={icon}
        sx={{ width: 22, height: 22, color: 'text.secondary' }}
      />
      <Box>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
        <Typography variant="body2">{value || '—'}</Typography>
      </Box>
    </Stack>
  )
}

function QuotaMeter({ label, used = 0, limit = 0, remaining = 0 }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  return (
    <Box sx={{ mb: 2.5 }}>
      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {remaining} of {limit} left
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{ height: 10, borderRadius: 5 }}
      />
      <Typography
        variant="caption"
        sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
      >
        {used} used
      </Typography>
    </Box>
  )
}

function ReadRow({ label, value }) {
  return (
    <Grid item xs={12} sm={6} md={3}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {value || '—'}
      </Typography>
    </Grid>
  )
}
