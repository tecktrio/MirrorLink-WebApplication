const apiUrl = process.env.REACT_APP_API_URL || 'https://screenpilot.bigburry.com/api'

export const SERVER_URL = apiUrl.replace(/\/+$/, '') + '/'
export const ADMINISTRATOR_ROOT_URL = SERVER_URL + 'Administrator'
