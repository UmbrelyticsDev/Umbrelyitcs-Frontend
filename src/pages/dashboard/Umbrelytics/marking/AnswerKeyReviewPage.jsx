import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@material-ui/core'
import { CheckCircle, Delete } from '@material-ui/icons'
import Page from 'src/components/Page'
import HeaderBreadcrumbs from 'src/components/HeaderBreadcrumbs'
import { PATH_DASHBOARD } from 'src/routes/paths'
import { approveKey, deleteKey, getKey } from 'src/_apis_/marking'
import { keyStatusChip, testCaption } from './UploadBatchModal'
import StaffOnly from './StaffOnly'

const Guidance = ({ label, text }) =>
  text ? (
    <Typography variant="body2" sx={{ mb: 0.5 }}>
      <Box component="span" sx={{ fontWeight: 'fontWeightMedium' }}>
        {label}:{' '}
      </Box>
      {text}
    </Typography>
  ) : null

// Shows every question of a paper with its marking guidance, so a person can
// check the key before approving it. Approval is recorded under their login.
export default function AnswerKeyReviewPage() {
  const { paperId } = useParams()
  const [key, setKey] = useState(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [approving, setApproving] = useState(false)
  const [approveError, setApproveError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const navigate = useNavigate()

  const load = useCallback(
    () =>
      getKey(paperId).then(
        ({ data }) => setKey(data),
        (e) => setError(e.message),
      ),
    [paperId],
  )
  useEffect(() => {
    load()
  }, [load])

  const approve = async () => {
    setApproving(true)
    setApproveError('')
    try {
      await approveKey(paperId, key.paper.key_version)
      setConfirming(false)
      await load()
    } catch (e) {
      setApproveError(e.message)
    } finally {
      setApproving(false)
    }
  }

  const remove = async () => {
    setRemoving(true)
    setDeleteError('')
    try {
      await deleteKey(paperId)
      navigate(PATH_DASHBOARD.marking.keys)
    } catch (e) {
      setDeleteError(e.message)
      setRemoving(false)
    }
  }

  const paper = key?.paper
  return (
    <StaffOnly>
      <Page title="Answer key | E-Marking">
        <Container maxWidth="xl">
          <HeaderBreadcrumbs
            heading={paper ? paper.paper_title : 'Answer key'}
            links={[
              { name: 'E-Marking', href: PATH_DASHBOARD.marking.scripts },
              { name: 'Answer keys', href: PATH_DASHBOARD.marking.keys },
              { name: paperId },
            ]}
            action={
              paper && (
                <Stack direction="row" spacing={1}>
                  <Button
                    color="error"
                    variant="outlined"
                    startIcon={<Delete />}
                    onClick={() => {
                      setDeleteError('')
                      setDeleting(true)
                    }}
                  >
                    Delete
                  </Button>
                  {paper.key_status === 'draft' && (
                    <Button variant="contained" startIcon={<CheckCircle />} onClick={() => setConfirming(true)}>
                      Approve this key
                    </Button>
                  )}
                </Stack>
              )
            }
          />
          {error && <Alert severity="error">{error}</Alert>}
          {!error && !key && (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          )}
          {paper && (
            <>
              <Card sx={{ p: 2, mb: 3 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }}>
                  {keyStatusChip(paper)}
                  <Typography variant="body2">
                    {paper.test_name} · {testCaption(paper)}
                  </Typography>
                  <Typography variant="body2">
                    {paper.subject_id}, grade {paper.grade}
                  </Typography>
                  {paper.prepared_by && <Typography variant="body2">Prepared by {paper.prepared_by}</Typography>}
                  <Typography variant="body2">Version {paper.key_version}</Typography>
                  <Typography variant="body2">{paper.questions} questions</Typography>
                  <Typography variant="body2">{paper.total_marks} marks</Typography>
                  {paper.approved_by && <Typography variant="body2">Approved by {paper.approved_by}</Typography>}
                </Stack>
              </Card>
              <Card>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>No.</TableCell>
                        <TableCell>Question</TableCell>
                        <TableCell align="right">Marks</TableCell>
                        <TableCell>Answer and marking</TableCell>
                        <TableCell>Topic</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {key.questions.map((q) => (
                        <TableRow key={q.item_id} sx={{ verticalAlign: 'top' }}>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                            <Typography variant="subtitle2">
                              {q.question_number}
                              {q.subquestion}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {q.item_id}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 320 }}>{q.question_text}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            {q.maximum_score}
                            {q.mark_step !== '1' && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                steps of {q.mark_step}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ maxWidth: 520 }}>
                            <Guidance label="Answer" text={q.model_answer} />
                            <Guidance label="Marks" text={q.how_marks_awarded} />
                            <Guidance label="Also accept" text={q.also_accept} />
                            <Guidance label="Do not accept" text={q.do_not_accept} />
                            <Guidance label="Note" text={q.special_instructions} />
                          </TableCell>
                          <TableCell sx={{ maxWidth: 180 }}>{q.topic}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Card>
            </>
          )}

          <Dialog open={confirming} onClose={approving ? undefined : () => setConfirming(false)}>
            <DialogTitle>Approve this answer key?</DialogTitle>
            <DialogContent>
              <Typography variant="body2">
                Approve version {paper?.key_version} of {paper?.paper_title}. Scripts for this paper will be marked
                with it, and your name will be recorded as the person who approved it. An approved key cannot be
                changed; a corrected key must be imported as a new draft.
              </Typography>
              {approveError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {approveError}
                </Alert>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setConfirming(false)} disabled={approving}>
                Cancel
              </Button>
              <Button variant="contained" onClick={approve} disabled={approving}>
                Approve
              </Button>
            </DialogActions>
          </Dialog>

          <Dialog open={deleting} onClose={removing ? undefined : () => setDeleting(false)}>
            <DialogTitle>Delete this answer key?</DialogTitle>
            <DialogContent>
              <Typography variant="body2">
                This permanently deletes {paper?.paper_title} ({paperId}) and every version of its answer key. It
                cannot be undone; you would have to import the spreadsheet again. Keys that scripts were uploaded with
                cannot be deleted.
              </Typography>
              {deleteError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {deleteError}
                </Alert>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleting(false)} disabled={removing}>
                Cancel
              </Button>
              <Button variant="contained" color="error" onClick={remove} disabled={removing}>
                Delete
              </Button>
            </DialogActions>
          </Dialog>
        </Container>
      </Page>
    </StaffOnly>
  )
}
