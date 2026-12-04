import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CircularProgress,
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@material-ui/core'
import { Add } from '@material-ui/icons'
import Page from 'src/components/Page'
import HeaderBreadcrumbs from 'src/components/HeaderBreadcrumbs'
import { PATH_DASHBOARD } from 'src/routes/paths'
import { getLists } from 'src/_apis_/marking'
import { keyStatusChip } from './UploadBatchModal'
import ImportKeyDialog from './ImportKeyDialog'
import StaffOnly from './StaffOnly'

export default function AnswerKeysPage() {
  const navigate = useNavigate()
  const [papers, setPapers] = useState(null)
  const [error, setError] = useState('')
  const [importOpen, setImportOpen] = useState(false)

  const load = useCallback(
    () =>
      getLists().then(
        ({ data }) => setPapers(data.papers),
        (e) => setError(e.message),
      ),
    [],
  )
  useEffect(() => {
    load()
  }, [load])

  return (
    <StaffOnly>
      <Page title="Answer keys | E-Marking">
        <Container maxWidth="xl">
          <HeaderBreadcrumbs
            heading="Answer keys"
            links={[{ name: 'E-Marking', href: PATH_DASHBOARD.marking.scripts }, { name: 'Answer keys' }]}
            action={
              <Button variant="contained" startIcon={<Add />} onClick={() => setImportOpen(true)}>
                Import answer key
              </Button>
            }
          />
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Paper</TableCell>
                    <TableCell>Subject</TableCell>
                    <TableCell>Grade</TableCell>
                    <TableCell>Year</TableCell>
                    <TableCell align="right">Questions</TableCell>
                    <TableCell align="right">Marks</TableCell>
                    <TableCell>Key</TableCell>
                    <TableCell>Approved by</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {papers === null ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        {!error && <CircularProgress size={28} />}
                      </TableCell>
                    </TableRow>
                  ) : papers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No answer keys yet. Import one to get started.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    papers.map((p) => (
                      <TableRow
                        key={p.paper_id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`${PATH_DASHBOARD.marking.keys}/${encodeURIComponent(p.paper_id)}`)}
                      >
                        <TableCell>
                          <Typography variant="subtitle2">{p.paper_title}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {p.paper_id} · version {p.key_version || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>{p.subject_id}</TableCell>
                        <TableCell>{p.grade}</TableCell>
                        <TableCell>{p.year}</TableCell>
                        <TableCell align="right">{p.questions}</TableCell>
                        <TableCell align="right">{p.total_marks}</TableCell>
                        <TableCell>{keyStatusChip(p)}</TableCell>
                        <TableCell>{p.approved_by || '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
          <ImportKeyDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={load} />
        </Container>
      </Page>
    </StaffOnly>
  )
}
