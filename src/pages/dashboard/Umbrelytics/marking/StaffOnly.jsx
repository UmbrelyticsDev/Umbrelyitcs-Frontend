import PropTypes from 'prop-types'
import { Alert, AlertTitle, Container } from '@material-ui/core'

// E-marking is for Umbrelytics staff (SuperAdmin, user type 1). This only hides
// the screens from others; the backend refuses their requests regardless.
export default function StaffOnly({ children }) {
  const userType = JSON.parse(localStorage.getItem('user_type'))
  if (userType !== 1) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">
          <AlertTitle>Permission denied</AlertTitle>
          E-marking is only available to Umbrelytics staff.
        </Alert>
      </Container>
    )
  }
  return <>{children}</>
}

StaffOnly.propTypes = { children: PropTypes.node }
