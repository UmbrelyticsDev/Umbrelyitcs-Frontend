import axios from 'axios'

// For account-changing calls, which the backend only accepts from a signed-in
// user. Sends the same token the login stores.
const authAxios = axios.create()

authAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default authAxios
