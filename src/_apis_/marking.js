// E-marking: talks to /webservice/marking/* on the website backend, which passes
// each request to the marking engine. Staff (SuperAdmin) only; the backend checks.
import Axios from 'axios'
import { REST_API_END_POINT } from 'src/constants/Defaultvalues'

// Our own client: src/utils/axios has the template's mock adapter attached
// (src/_apis_/mock.js), which answers every request on it without sending it.
const axios = Axios.create({ baseURL: REST_API_END_POINT, timeout: 180000 })
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
axios.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject((error.response && error.response.data) || 'The website backend could not be reached'),
)

const BASE = 'marking'

// The backend answers { status: 1, data, warnings } or { status: 0, message, errors }.
const unwrap = (response) => {
  const body = response.data || {}
  if (body.status === 1) return { data: body.data, warnings: body.warnings || [] }
  const error = new Error(body.message || 'The request was refused')
  error.errors = body.errors || [body.message].filter(Boolean)
  error.warnings = body.warnings || []
  throw error
}
// The client rejects with the response body for HTTP errors (401, 403, 503 ...),
// or a message string when there was no response.
const fail = (reason) => {
  if (reason instanceof Error) throw reason
  const body = typeof reason === 'string' ? { message: reason } : reason
  const error = new Error((body && (body.message || body.error)) || 'Something went wrong')
  error.errors = (body && body.errors) || [error.message]
  throw error
}

export const getLists = () => axios.get(`${BASE}/lists`).then(unwrap, fail)

export const findScripts = (filters) =>
  axios.get(`${BASE}/scripts`, { params: filters }).then(unwrap, fail)

export const getScript = (scriptId) =>
  axios.get(`${BASE}/scripts/${encodeURIComponent(scriptId)}`).then(unwrap, fail)

// The PDF as a blob URL for the viewer; the caller revokes it when done.
export const getScriptFileUrl = (scriptId) =>
  axios
    .get(`${BASE}/scripts/${encodeURIComponent(scriptId)}/file`, { responseType: 'blob' })
    .then((response) => URL.createObjectURL(response.data), () => fail({ message: 'The script file could not be opened' }))

export const uploadBatch = (details, files, onProgress) => {
  const form = new FormData()
  Object.entries(details).forEach(([key, value]) => form.append(key, value ?? ''))
  files.forEach((file) => form.append('files', file, file.name))
  return axios
    .post(`${BASE}/batches`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 600000,
      onUploadProgress: (event) => onProgress && event.total && onProgress(Math.round((event.loaded * 100) / event.total)),
    })
    .then(unwrap, fail)
}

// A test: { test_name, term, year, examination_type, school_id? }. Answers with the new test.
export const addTest = (details) => axios.post(`${BASE}/tests`, details).then(unwrap, fail)

export const importKey =(details, file) => {
  const form = new FormData()
  Object.entries(details).forEach(([key, value]) => form.append(key, value ?? ''))
  form.append('file', file, file.name)
  return axios
    .post(`${BASE}/keys`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then(unwrap, fail)
}

export const getKey = (paperId) =>
  axios.get(`${BASE}/keys/${encodeURIComponent(paperId)}`).then(unwrap, fail)

export const approveKey = (paperId, keyVersion) =>
  axios
    .post(`${BASE}/keys/${encodeURIComponent(paperId)}/approve`, { key_version: keyVersion })
    .then(unwrap, fail)

// Deletes a paper and its answer key; refused once scripts were uploaded with it.
export const deleteKey = (paperId) =>
  axios.delete(`${BASE}/keys/${encodeURIComponent(paperId)}`).then(unwrap, fail)

export const INTAKE_ROUTES = {
  umbrelytics_scan: 'Umbrelytics',
  ministry_scan: 'Ministry',
}
