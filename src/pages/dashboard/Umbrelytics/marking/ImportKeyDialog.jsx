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
  TextField,
  Typography,
} from '@material-ui/core'
import { importKey } from 'src/_apis_/marking'

const EMPTY = { examination_id: '', year: String(new Date().getFullYear()), subject_id: '', examination_type: 'end_of_year' }

// Import a filled-in answer key spreadsheet (design/answer-key-template.xlsx).
// It always arrives as a draft; approving it is a separate step.
export default function ImportKeyDialog({ open, onClose, onImported }) {
  const [values, setValues] = useState(EMPTY)
  const [file, setFile] = useState(null)
  const [replace, setReplace] = useState(false)
  const [sending, setSending] = useState(false)
  const [problems, setProblems] = useState([])
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (open) {
      setValues(EMPTY)
      setFile(null)
      setReplace(false)
      setProblems([])
      setResult(null)
    }
  }, [open])

  const set = (name) => (event) => setValues((v) => ({ ...v, [name]: event.target.value }))
  const ready = file && values.examination_id.trim() && values.subject_id.trim() && Number(values.year) > 1989

  const submit = async () => {
    setSending(true)
    setProblems([])
    try {
      const answer = await importKey({ ...values, replace: replace ? 'true' : 'false' }, file)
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
              Imported {result.data.questions} questions for {result.data.paper_title} ({result.data.total_marks} marks) as
              a draft. Review it, then approve it so scripts can be marked.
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
                Use the answer key template. The paper's code, title, version and questions come from the file.
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Examination session" value={values.examination_id} onChange={set('examination_id')} helperText="e.g. GHHS-EOY-2026" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Year" value={values.year} onChange={set('year')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth label="Subject" value={values.subject_id} onChange={set('subject_id')} helperText="e.g. ENG" />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Type of examination" value={values.examination_type} onChange={set('examination_type')} />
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
                  Not imported. Fix these in the spreadsheet and try again:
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

ImportKeyDialog.propTypes = { open: PropTypes.bool, onClose: PropTypes.func, onImported: PropTypes.func }
