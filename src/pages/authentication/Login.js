import { Link as RouterLink } from 'react-router-dom'
// material
import { experimentalStyled as styled } from '@material-ui/core/styles'
import {
  Box,
  Card,
  Stack,
  Link,
  Alert,
  Tooltip,
  Container,
  Typography,
  Button,
  Paper,
} from '@material-ui/core'
// routes
import { PATH_AUTH } from '../../routes/paths'
// hooks
import useAuth from '../../hooks/useAuth'
// layouts
import AuthLayout from '../../layouts/AuthLayout'
// components
import Page from '../../components/Page'
import { LoginForm } from '../../components/authentication/login'
import AuthFirebaseSocials from '../../components/authentication/AuthFirebaseSocial'
import GoogleSignInButton from '../../components/authentication/GoogleSignInButton'
import umbrelyticsLogo from '../../components/Logo/1android-chrome-512x512.png'

// ----------------------------------------------------------------------

const RootStyle = styled(Page)(({ theme }) => ({
  [theme.breakpoints.up('md')]: {
    display: 'flex',
  },
}))

const ContentStyle = styled('div')(({ theme }) => ({
  maxWidth: 480,
  margin: 'auto',
  display: 'flex',
  minHeight: '100vh',
  flexDirection: 'column',
  justifyContent: 'center',
  // padding: theme.spacing(12, 0)
}))

// ----------------------------------------------------------------------

export default function Login() {
  const { method, login } = useAuth()

  const handleLoginAuth0 = async () => {
    try {
      await login()
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <RootStyle title="Login  | Umbrelytics ">
      {/* <AuthLayout>
        Don’t have an account? &nbsp;
        <Link underline="none" variant="subtitle2" component={RouterLink} to={PATH_AUTH.register}>
          Get started
        </Link>
      </AuthLayout> */}

      <Container maxWidth="sm">
        <ContentStyle>
          <Box
            component="img"
            src={umbrelyticsLogo}
            alt="Umbrelytics"
            sx={{ height: 48, mb: 3, alignSelf: 'center' }}
          />
          <Card variant="outlined" sx={{ p: 3, borderRadius: '15px' }}>
            <Stack
              direction="row"
              alignItems="center"
              sx={{ mb: 5, textAlign: 'center' }}
            >
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h4" gutterBottom>
                  Sign into Umbrelytics
                </Typography>
                <Typography sx={{ color: 'text.secondary' }}>
                  Enter your details below.
                </Typography>
              </Box>

              {/* <Tooltip title={method}>
                <Box component="img" src={`/static/auth/ic_${method}.png`} sx={{ width: 32, height: 32 }} />
              </Tooltip> */}
            </Stack>

            {method === 'firebase' && <AuthFirebaseSocials />}

            {/* <Alert severity="info" sx={{ mb: 3 }}>
              Use email : <strong>info@umbrelytics.in</strong> / password :<strong>&nbsp;umbrelytics2024</strong>
            </Alert> */}

            {method !== 'auth0' ? (
              <LoginForm />
            ) : (
              <Button
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                onClick={handleLoginAuth0}
              >
                Login
              </Button>
            )}

            <GoogleSignInButton />

            {
              <Button
                fullWidth
                size="large"
                variant="outlined"
                component={RouterLink}
                to={PATH_AUTH.register}
                sx={{ mt: 2 }}
              >
                Create an account
              </Button>
            }
          </Card>
        </ContentStyle>
      </Container>
    </RootStyle>
  )
}
