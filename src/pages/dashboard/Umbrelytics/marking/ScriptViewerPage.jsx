import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Grid,
  Stack,
  Typography,
} from '@material-ui/core'
import { OpenInNew } from '@material-ui/icons'
import Page from 'src/components/Page'
import HeaderBreadcrumbs from 'src/components/HeaderBreadcrumbs'
import Label from 'src/components/Label'
import { PATH_DASHBOARD } from 'src/routes/paths'
import { getScript, getScriptFileUrl, INTAKE_ROUTES } from 'src/_apis_/marking'
import StaffOnly from './StaffOnly'

const Detail = ({ label, value }) => (
  <Box sx={{ mb: 1.5 }}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
      {value || '-'}
    </Typography>
  </Box>
)

// One script: its details beside the original PDF. The backend checks the file
// is unchanged since upload before sending either.
export default function ScriptViewerPage() {
  const { scriptId } = useParams()
  const [script, setScript] = useState(null)
  const [fileUrl, setFileUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let url = ''
    let cancelled = false
    setScript(null)
    setFileUrl('')
    setError('')
    getScript(scriptId)
      .then(({ data }) => {
        if (cancelled) return null
        setScript(data.script)
        return getScriptFileUrl(scriptId)
      })
      .then((made) => {
        if (!made) return
        url = made
        if (cancelled) URL.revokeObjectURL(made)
        else setFileUrl(made)
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [scriptId])

  return (
    <StaffOnly>
      <Page title="Script | E-Marking">
        <Container maxWidth="xl">
          <HeaderBreadcrumbs
            heading={script ? `Script ${script.student_id}` : 'Script'}
            links={[
              { name: 'E-Marking', href: PATH_DASHBOARD.marking.scripts },
              { name: 'Scripts', href: PATH_DASHBOARD.marking.scripts },
              { name: script?.student_id || scriptId },
            ]}
            action={
              fileUrl && (
                <Button variant="outlined" startIcon={<OpenInNew />} href={fileUrl} target="_blank" rel="noopener">
                  Open in new tab
                </Button>
              )
            }
          />

          {error && <Alert severity="error">{error}</Alert>}
          {!error && !script && (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          )}

          {script && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={3}>
                <Card sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                    <Typography variant="h6">{script.student_id}</Typography>
                    <Label color="info">{script.processing_status}</Label>
                  </Stack>
                  <Detail label="School" value={script.school_name} />
                  <Detail label="Region / parish" value={[script.region_name, script.parish].filter(Boolean).join(' / ')} />
                  <Detail label="Test" value={script.test_name} />
                  <Detail label="Term / year" value={[script.term, script.year].filter(Boolean).join(' ')} />
                  <Detail label="Paper" value={`${script.paper_title}${script.subject_id ? ` (${script.subject_id})` : ''}`} />
                  <Detail label="Grade / class" value={[script.grade, script.class_name].filter(Boolean).join(' / ')} />
                  <Detail label="Teacher" value={script.teacher_name} />
                  <Detail label="Pages" value={script.page_count} />
                  <Detail label="Batch" value={script.batch_id} />
                  <Detail label="Received" value={script.intake_date} />
                  <Detail label="Scanned by" value={INTAKE_ROUTES[script.intake_route] || script.intake_route} />
                  <Detail label="Uploaded by" value={script.uploaded_by} />
                  <Detail label="Script id" value={script.script_id} />
                  <Alert severity="success" sx={{ mt: 1 }}>
                    File checked: unchanged since upload.
                  </Alert>
                </Card>
              </Grid>
              <Grid item xs={12} md={9}>
                <Card sx={{ height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {fileUrl ? (
                    <iframe
                      title={`Script ${script.student_id}`}
                      src={fileUrl}
                      style={{ width: '100%', height: '100%', border: 0 }}
                    />
                  ) : (
                    <CircularProgress />
                  )}
                </Card>
              </Grid>
            </Grid>
          )}
        </Container>
      </Page>
    </StaffOnly>
  )
}
