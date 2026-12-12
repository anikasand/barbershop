// Fake-Login: nur ein Flag in der Session – es gibt bewusst keine echte Authentifizierung.
const KEY = 'berger-admin'
export const isAdmin = () => sessionStorage.getItem(KEY) === '1'
export const loginAdmin = () => sessionStorage.setItem(KEY, '1')
export const logoutAdmin = () => sessionStorage.removeItem(KEY)
