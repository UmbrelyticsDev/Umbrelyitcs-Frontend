import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { useDropzone } from 'react-dropzone'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemSecondaryAction,
  ListItemText,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@material-ui/core'
import { Close as CloseIcon, CloudUpload } from '@material-ui/icons'
import Label from 'src/components/Label'
import { INTAKE_ROUTES, uploadBatch } from 'src/_apis_/marking'

const EMPTY = {
  school_id: '',
  paper_id: '',
  class_name: '',
  teacher_name: '',
  intake_route: 'umbrelytics_scan',
  expected_scripts: '',
  notes: '',
}

export const keyStatusChip = (paper) =>
  paper.ready_to_mark ? (
    <Label color="success">Key approved</Label>
  ) : paper.key_status === 'draft' ? (
    <Label color="warning">Key not approved</Label>
  ) : (
    <Label>No key</Label>
  )

// "Term 3 2026 · Guy's Hill High School" for a test, or for a paper/script carrying its test's details.
export const testCaption = (t) =>
  [[t.term, t.year].filter(Boolean).join(' '), t.test_school_name || (t.term ? 'All schools' : '')]
    .filter(Boolean)
    .join(' · ')

const sizeText = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`

// Upload a batch of scripts. The details apply to every file in the batch.
// The uploader's name is not asked for: the backend takes it from the login.
export default function UploadBatchModal({ open, onClose, onUploaded, lists }) {
  const [values, setValues] = useState(EMPTY)
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [progress, setProgress] = useState(0)
  const [problems, setProblems] = useState([])
  const [warnings, setWarnings] = useState([])
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (open) {
      setValues(EMPTY)
      setFiles([])
      setProblems([])
      setWarnings([])
      setResult(null)
      setProgress(0)
    }
  }, [open])

  const papers = lists?.papers || []
  const paper = papers.find((p) => p.paper_id === values.paper_id)
  const school = (lists?.schools || []).find((s) => s.school_id === values.school_id)
  // A paper of one school's own test only takes that school's scripts (the engine refuses the rest).
  const wrongSchool = paper && school && paper.test_school_id && paper.test_school_id !== school.school_id
  const set = (name) => (event) => setValues((v) => ({ ...v, [name]: event.target.value }))

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: 'application/pdf,.pdf',
    multiple: true,
    disabled: sending || Boolean(result),
    onDrop: (accepted) =>
      setFiles((current) => {
        const seen = new Set(current.map((f) => `${f.name}:${f.size}`))
        return [...current, ...accepted.filter((f) => !seen.has(`${f.name}:${f.size}`))]
      }),
  })

  const missing = useMemo(() => {
    const list = []
    if (!values.school_id) list.push('school')
    if (!values.paper_id) list.push('paper / answer key')
    if (!values.class_name.trim()) list.push('class')
    if (!values.teacher_name.trim()) list.push('teacher name')
    if (!(Number(values.expected_scripts) > 0)) list.push('number of scripts')
    if (!files.length) list.push('at least one PDF')
    if (wrongSchool) list.push("a school matching the paper's test")
    return list
  }, [values, files, wrongSchool])

  const countMismatch =
    files.length > 0 && Number(values.expected_scripts) > 0 && Number(values.expected_scripts) !== files.length

  const submit = async () => {
    setSending(true)
    setProblems([])
    setWarnings([])
    try {
      const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      const { data, warnings: w } = await uploadBatch(values, sorted, setProgress)
      setResult(data)
      setWarnings(w)
      onUploaded && onUploaded(data)
    } catch (error) {
      setProblems(error.errors || [error.message])
      setWarnings(error.warnings || [])
    } finally {
      setSending(false)
      setProgress(0)
    }
  }

  return (
    <Dialog open={open} onClose={sending ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ pr: 6 }}>
        Upload scripts
        <IconButton onClick={onClose} disabled={sending} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {result ? (
          <>
            <Alert severity="success" sx={{ mb: 2 }}>
              Batch {result.batch_id} uploaded: {result.scripts.length} script(s), checked and stored.
            </Alert>
            {warnings.map((w) => (
              <Alert key={w} severity="warning" sx={{ mb: 2 }}>
                {w}
              </Alert>
            ))}
            <Typography variant="body2" sx={{ mb: 1 }}>
              File names are not stored. Keep a note of which file became which student id:
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>File</TableCell>
                  <TableCell>Student id</TableCell>
                  <TableCell align="right">Pages</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.scripts.map((s) => (
                  <TableRow key={s.script_id}>
                    <TableCell>{s.file}</TableCell>
                    <TableCell>{s.student_id}</TableCell>
                    <TableCell align="right">{s.pages}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        ) : (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField select fullWidth label="School" value={values.school_id} onChange={set('school_id')}>
                {(lists?.schools || []).map((s) => (
                  <MenuItem key={s.school_id} value={s.school_id}>
                    {s.school_name} ({s.school_id})
                  </MenuItem>
                ))}
              </TextField>
              {school && (
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5, ml: 1.5 }}>
                  {school.region_name} · {school.parish}
                </Typography>
              )}
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Paper / answer key"
                value={values.paper_id}
                onChange={set('paper_id')}
                helperText={
                  paper
                    ? `${paper.test_name} · ${testCaption(paper)} · ${paper.subject_id}, grade ${paper.grade}`
                    : 'Decides the answer key, test, term, year, subject and grade'
                }
              >
                {papers.map((p) => (
                  <MenuItem key={p.paper_id} value={p.paper_id}>
                    <Box sx={{ display: 'flex', width: 1, alignItems: 'center', gap: 1 }}>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="body2" noWrap>
                          {p.paper_title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {p.paper_id} · {p.test_name} · {testCaption(p)}
                        </Typography>
                      </Box>
                      {keyStatusChip(p)}
                    </Box>
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            {paper && !paper.ready_to_mark && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  This paper's answer key is not approved yet. You can upload the scripts now, but they cannot be
                  marked until the key is approved.
                </Alert>
              </Grid>
            )}
            {wrongSchool && (
              <Grid item xs={12}>
                <Alert severity="error">
                  This paper belongs to {paper.test_school_name}'s own test, so only {paper.test_school_name}'s scripts can
                  be uploaded with it.
                </Alert>
              </Grid>
            )}
            <Grid item xs={6} md={6}>
              <TextField fullWidth label="Class" value={values.class_name} onChange={set('class_name')} helperText="e.g. 7G1" />
            </Grid>
            <Grid item xs={6} md={6}>
              <TextField select fullWidth label="Scanned by" value={values.intake_route} onChange={set('intake_route')}>
                {(lists?.intake_routes || Object.keys(INTAKE_ROUTES)).map((r) => (
                  <MenuItem key={r} value={r}>
                    {INTAKE_ROUTES[r] || r}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Teacher name" value={values.teacher_name} onChange={set('teacher_name')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                type="number"
                label="Number of scripts"
                value={values.expected_scripts}
                onChange={set('expected_scripts')}
                inputProps={{ min: 1 }}
                error={countMismatch}
                helperText={
                  countMismatch
                    ? `You have added ${files.length} file(s)`
                    : 'How many scripts the batch should have, to catch a missing file'
                }
              />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline minRows={2} label="Notes (optional)" value={values.notes} onChange={set('notes')} />
            </Grid>

            <Grid item xs={12}>
              <Box
                {...getRootProps()}
                sx={{
                  p: 3,
                  borderRadius: 1,
                  textAlign: 'center',
                  cursor: 'pointer',
                  border: (theme) => `1px dashed ${theme.palette.grey[500]}`,
                  bgcolor: isDragActive ? 'action.hover' : 'background.neutral',
                }}
              >
                <input {...getInputProps()} />
                <CloudUpload sx={{ fontSize: 40, color: 'text.secondary' }} />
                <Typography variant="body2">Drop the scripts' PDFs here, or click to choose them</Typography>
                <Typography variant="caption" color="text.secondary">
                  One PDF per student. Files are numbered in name order: Student1, Student2, ...
                </Typography>
              </Box>
              {files.length > 0 && (
                <List dense>
                  {[...files]
                    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
                    .map((file) => (
                      <ListItem key={`${file.name}:${file.size}`}>
                        <ListItemText primary={file.name} secondary={sizeText(file.size)} />
                        <ListItemSecondaryAction>
                          <IconButton
                            edge="end"
                            size="small"
                            disabled={sending}
                            onClick={() => setFiles((current) => current.filter((f) => f !== file))}
                          >
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </ListItemSecondaryAction>
                      </ListItem>
                    ))}
                </List>
              )}
            </Grid>

            {sending && (
              <Grid item xs={12}>
                <LinearProgress variant={progress < 100 ? 'determinate' : 'indeterminate'} value={progress} />
                <Typography variant="caption" color="text.secondary">
                  {progress < 100 ? `Uploading ${progress}%` : 'Checking and storing the scripts...'}
                </Typography>
              </Grid>
            )}
            {problems.length > 0 && (
              <Grid item xs={12}>
                <Alert severity="error">
                  Nothing was uploaded. Please fix:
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
            {missing.length > 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto', pl: 1 }}>
                Still needed: {missing.join(', ')}
              </Typography>
            )}
            <Button onClick={onClose} disabled={sending}>
              Cancel
            </Button>
            <Button variant="contained" onClick={submit} disabled={sending || missing.length > 0}>
              Upload {files.length || ''} script{files.length === 1 ? '' : 's'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  )
}

UploadBatchModal.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  onUploaded: PropTypes.func,
  lists: PropTypes.object,
}
