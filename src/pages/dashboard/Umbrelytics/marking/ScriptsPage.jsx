import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Grid,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@material-ui/core'
import { Add, Search } from '@material-ui/icons'
import Page from 'src/components/Page'
import HeaderBreadcrumbs from 'src/components/HeaderBreadcrumbs'
import Label from 'src/components/Label'
import { PATH_DASHBOARD } from 'src/routes/paths'
import { findScripts, getLists } from 'src/_apis_/marking'
import UploadBatchModal, { testCaption } from './UploadBatchModal'
import StaffOnly from './StaffOnly'

const NO_FILTERS = {
  school: '',
  region: '',
  parish: '',
  subject: '',
  examination: '',
  paper: '',
  term: '',
  year: '',
  class_name: '',
  teacher: '',
  status: '',
  student: '',
  date_from: '',
  date_to: '',
}

const STATUS_COLOURS = {
  Registered: 'default',
  Pending: 'info',
  Processing: 'info',
  Marked: 'primary',
  'Validation Failed': 'error',
  'Review Required': 'warning',
  Approved: 'success',
  Published: 'success',
}

export default function ScriptsPage() {
  const navigate = useNavigate()
  const [lists, setLists] = useState(null)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)

  const search = useCallback(async (current) => {
    setLoading(true)
    setError('')
    try {
      const chosen = Object.fromEntries(Object.entries(current).filter(([, v]) => v))
      setRows((await findScripts(chosen)).data)
    } catch (e) {
      setError(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  const loadLists = useCallback(() => getLists().then(({ data }) => setLists(data), (e) => setError(e.message)), [])

  useEffect(() => {
    loadLists()
    search(NO_FILTERS)
  }, [loadLists, search])

  const set = (name) => (event) => setFilters((f) => ({ ...f, [name]: event.target.value }))
  const submit = (event) => {
    event.preventDefault()
    search(filters)
  }
  const clear = () => {
    setFilters(NO_FILTERS)
    search(NO_FILTERS)
  }

  return (
    <StaffOnly>
      <Page title="Scripts | E-Marking">
        <Container maxWidth="xl">
          <HeaderBreadcrumbs
            heading="Exam scripts"
            links={[{ name: 'E-Marking', href: PATH_DASHBOARD.marking.scripts }, { name: 'Scripts' }]}
            action={
              <Button variant="contained" startIcon={<Add />} onClick={() => setUploadOpen(true)} disabled={!lists}>
                Upload scripts
              </Button>
            }
          />

          <Card sx={{ p: 2, mb: 3 }} component="form" onSubmit={submit}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="School" value={filters.school} onChange={set('school')}>
                  <MenuItem value="">Any school</MenuItem>
                  {(lists?.schools || []).map((s) => (
                    <MenuItem key={s.school_id} value={s.school_id}>
                      {s.school_name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="Region" value={filters.region} onChange={set('region')}>
                  <MenuItem value="">Any region</MenuItem>
                  {(lists?.regions || []).map((r) => (
                    <MenuItem key={r.region_id} value={r.region_id}>
                      {r.region_name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="Subject" value={filters.subject} onChange={set('subject')}>
                  <MenuItem value="">Any subject</MenuItem>
                  {(lists?.subjects || []).map((s) => (
                    <MenuItem key={s.subject_id} value={s.subject_id}>
                      {s.subject_name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="Parish" value={filters.parish} onChange={set('parish')}>
                  <MenuItem value="">Any parish</MenuItem>
                  {(lists?.parishes || []).map((p) => (
                    <MenuItem key={p} value={p}>
                      {p}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="Test" value={filters.examination} onChange={set('examination')}>
                  <MenuItem value="">Any test</MenuItem>
                  {(lists?.tests || []).map((t) => (
                    <MenuItem key={t.examination_id} value={t.examination_id}>
                      {t.test_name} · {testCaption(t)}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField select fullWidth size="small" label="Paper" value={filters.paper} onChange={set('paper')}>
                  <MenuItem value="">Any paper</MenuItem>
                  {(lists?.papers || []).map((p) => (
                    <MenuItem key={p.paper_id} value={p.paper_id}>
                      {p.paper_title}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <TextField select fullWidth size="small" label="Term" value={filters.term} onChange={set('term')}>
                  <MenuItem value="">Any term</MenuItem>
                  {(lists?.terms || []).map((t) => (
                    <MenuItem key={t} value={t}>
                      {t}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <TextField fullWidth size="small" type="number" label="Year" value={filters.year} onChange={set('year')} />
              </Grid>
              <Grid item xs={12} sm={4} md={2}>
                <TextField select fullWidth size="small" label="Status" value={filters.status} onChange={set('status')}>
                  <MenuItem value="">Any status</MenuItem>
                  {(lists?.statuses || []).map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <TextField fullWidth size="small" label="Class" value={filters.class_name} onChange={set('class_name')} />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <TextField fullWidth size="small" label="Teacher" value={filters.teacher} onChange={set('teacher')} />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <TextField fullWidth size="small" label="Student id" value={filters.student} onChange={set('student')} />
              </Grid>
              <Grid item xs={6} sm={6} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Received from"
                  InputLabelProps={{ shrink: true }}
                  value={filters.date_from}
                  onChange={set('date_from')}
                />
              </Grid>
              <Grid item xs={6} sm={6} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Received to"
                  InputLabelProps={{ shrink: true }}
                  value={filters.date_to}
                  onChange={set('date_to')}
                />
              </Grid>
              <Grid item xs={12} md={2} sx={{ display: 'flex', gap: 1 }}>
                <Button type="submit" variant="contained" startIcon={<Search />} fullWidth>
                  Search
                </Button>
                <Button onClick={clear}>Clear</Button>
              </Grid>
            </Grid>
          </Card>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Card>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>School</TableCell>
                    <TableCell>Test</TableCell>
                    <TableCell>Grade</TableCell>
                    <TableCell>Class</TableCell>
                    <TableCell>Teacher</TableCell>
                    <TableCell>Received</TableCell>
                    <TableCell align="right">Pages</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                        <CircularProgress size={28} />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No scripts match.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow
                        key={row.script_id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`${PATH_DASHBOARD.marking.scripts}/${row.script_id}`)}
                      >
                        <TableCell>
                          <Typography variant="subtitle2">{row.student_id}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.batch_id}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{row.school_name}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.parish}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 260 }}>
                          <Typography variant="body2" noWrap title={row.test_name}>
                            {row.test_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {[row.term, row.year, row.subject_id].filter(Boolean).join(' · ')}
                          </Typography>
                        </TableCell>
                        <TableCell>{row.grade}</TableCell>
                        <TableCell>{row.class_name}</TableCell>
                        <TableCell>{row.teacher_name}</TableCell>
                        <TableCell>{row.intake_date}</TableCell>
                        <TableCell align="right">{row.page_count}</TableCell>
                        <TableCell>
                          <Label color={STATUS_COLOURS[row.processing_status] || 'default'}>{row.processing_status}</Label>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && rows.length > 0 && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} script(s)
                </Typography>
              </Box>
            )}
          </Card>

          <UploadBatchModal
            open={uploadOpen}
            lists={lists}
            onClose={() => setUploadOpen(false)}
            onUploaded={() => {
              loadLists()
              search(filters)
            }}
          />
        </Container>
      </Page>
    </StaffOnly>
  )
}
