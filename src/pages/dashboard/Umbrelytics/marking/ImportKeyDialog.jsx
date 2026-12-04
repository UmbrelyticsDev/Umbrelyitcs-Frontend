import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  TextField,
  Typography,
} from '@material-ui/core'
import { addTest, importKey } from 'src/_apis_/marking'
import { testCaption } from './UploadBatchModal'

const NEW_TEST = '__new__'
const EMPTY = { examination_id: '', subject_id: '', prepared_by: '' }
const EMPTY_TEST = {
  test_name: '',
  term: '',
  year: String(new Date().getFullYear()),
  school_id: '',
  examination_type: 'end_of_year',
}

// Import a filled-in answer key spreadsheet (design/answer-key-template.xlsx).
// The paper is filed under a test (name, term, year, and the school if it is
// that school's own test), chosen from the list or added here first.
// It always arrives as a draft; approving it is a separate step.
export default function ImportKeyDialog({ open, lists, onClose, onImported }) {
  const [values, setValues] = useState(EMPTY)
  const [test, setTest] = useState(EMPTY_TEST)
  const [file, setFile] = useState(null)
  const [replace, setReplace] = useState(false)
  const [sending, setSending] = useState(false)
  const [problems, setProblems] = useState([])
  const [result, setResult] = useState(null)

  const tests = (lists && lists.tests) || []
  const schools = (lists && lists.schools) || []
  const terms = (lists && lists.terms) || []

  useEffect(() => {
    if (open) {
      setValues({ ...EMPTY, examination_id: tests.length ? '' : NEW_TEST })
      setTest(EMPTY_TEST)
      setFile(null)
      setReplace(false)
      setProblems([])
      setResult(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const set = (name) => (event) => setValues((v) => ({ ...v, [name]: event.target.value }))
  const setT = (name) => (event) => setTest((t) => ({ ...t, [name]: event.target.value }))
  const newTest = values.examination_id === NEW_TEST
  const testReady = newTest
    ? test.test_name.trim() && test.term && Number(test.year) > 1989 && test.examination_type.trim()
    : values.examination_id
  const ready = file && testReady && values.subject_id.trim()

  const submit = async () => {
    setSending(true)
    setProblems([])
    try {
      let examinationId = values.examination_id
      if (newTest) {
        // Add the test first; if the key is then refused, the test stays and can be chosen next time.
        const added = await addTest({ ...test, year: Number(test.year) })
        examinationId = added.data.examination_id
        setValues((v) => ({ ...v, examination_id: examinationId }))
        onImported && onImported()
      }
      const answer = await importKey(
        { ...values, examination_id: examinationId, replace: replace ? 'true' : 'false' },
        file,
      )
      setResult(answer)
      onImported && onImported(answer.data)
    } catch (error) {
      setProblems(error.errors || [error.message])
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onClose={sending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Import an answer key</DialogTitle>
      <DialogContent dividers>
        {result ? (
          <>
            <Alert severity="success" sx={{ mb: 2 }}>
              Imported {result.data.questions} questions for {result.data.paper_title} ({result.data.total_marks} marks)
              under {result.data.test_name} as a draft. Review it, then approve it so scripts can be marked.
            </Alert>
            {result.warnings.map((w) => (
              <Alert key={w} severity="warning" sx={{ mb: 1 }}>
                {w}
              </Alert>
            ))}
          </>
        ) : (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Button variant="outlined" component="label" disabled={sending}>
                {file ? 'Choose a different file' : 'Choose the answer key (.xlsx)'}
                <input
                  hidden
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(event) => setFile(event.target.files[0] || null)}
                />
              </Button>
              {file && (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {file.name}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Use the answer key template. The paper's code, title, grade, version and questions come from the file.
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <TextField
                select
                fullWidth
                label="Test"
                value={values.examination_id}
                onChange={set('examination_id')}
                helperText="The test this paper belongs to. Its term, year and school apply to every script marked with it."
              >
                {tests.map((t) => (
                  <MenuItem key={t.examination_id} value={t.examination_id}>
                    {t.test_name} · {testCaption(t)}
                  </MenuItem>
                ))}
                <MenuItem value={NEW_TEST}>
                  <em>Add a new test…</em>
                </MenuItem>
              </TextField>
            </Grid>
            {newTest && (
              <>
                <Grid item xs={12}>
                  <TextField fullWidth label="Name of test" value={test.test_name} onChange={setT('test_name')} helperText="e.g. End of Year Examination 2026" />
                </Grid>
                <Grid item xs={6} sm={4}>
                  <TextField select fullWidth label="Term" value={test.term} onChange={setT('term')}>
                    {terms.map((t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField fullWidth type="number" label="Year" value={test.year} onChange={setT('year')} />
                </Grid>
                <Grid item xs={12} sm={5}>
                  <TextField fullWidth label="Type of test" value={test.examination_type} onChange={setT('examination_type')} helperText="e.g. end_of_year, mock" />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    select
                    fullWidth
                    label="School"
                    value={test.school_id}
                    onChange={setT('school_id')}
                    helperText="Choose a school only if this is that school's own test; its scripts must then come from it."
                  >
                    <MenuItem value="">
                      <em>Shared by many schools</em>
                    </MenuItem>
                    {schools.map((s) => (
                      <MenuItem key={s.school_id} value={s.school_id}>
                        {s.school_name} ({s.parish})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </>
            )}
            <Grid item xs={6}>
              <TextField select fullWidth label="Subject" value={values.subject_id} onChange={set('subject_id')}>
                {((lists && lists.subjects) || []).map((s) => (
                  <MenuItem key={s.subject_id} value={s.subject_id}>
                    {s.subject_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Prepared by (teacher)" value={values.prepared_by} onChange={set('prepared_by')} helperText="Optional" />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Checkbox checked={replace} onChange={(e) => setReplace(e.target.checked)} />}
                label="Replace this paper's key if it was imported before (it will need approving again)"
              />
            </Grid>
            {sending && (
              <Grid item xs={12}>
                <LinearProgress />
              </Grid>
            )}
            {problems.length > 0 && (
              <Grid item xs={12}>
                <Alert severity="error">
                  Not imported. Fix these and try again:
                  <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                    {problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </Alert>
              </Grid>
            )}
          </Grid>
        )}
      </DialogContent>
      <DialogActions>
        {result ? (
          <Button variant="contained" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={sending}>
              Cancel
            </Button>
            <Button variant="contained" onClick={submit} disabled={!ready || sending}>
              Import
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  )
}

ImportKeyDialog.propTypes = {
  open: PropTypes.bool,
  lists: PropTypes.object,
  onClose: PropTypes.func,
  onImported: PropTypes.func,
}
