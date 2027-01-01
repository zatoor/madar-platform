import 'server-only'
import { cookies } from 'next/headers'
import { createPayloadRequest, logoutOperation } from 'payload'
import { getPayloadClient } from '@/lib/payload'
import { accountEnabled } from '@/lib/madar-tenancy'

const sessionName = 'app-session'
const cookieOptions = () => {
  const preview = process.env.NODE_ENV !== 'production' && Boolean(process.env.FIGMA_PUBLIC_URL)
  return {httpOnly:true,secure:process.env.NODE_ENV==='production'||preview,sameSite:preview?'none' as const:'lax' as const,partitioned:preview,path:'/'}
}

export function createAppAuth(collection: 'users') {
  async function sessionUser() {
    const token = (await cookies()).get(sessionName)?.value
    if (!token) return null
    const payload = await getPayloadClient()
    const {user} = await payload.auth({headers:new Headers({Authorization:`JWT ${token}`,DisableAutologin:'true'})})
    return user?.collection === collection ? user : null
  }

  return {
    async currentUser() {
      const user=await sessionUser()
      return user&&accountEnabled(user)?user:null
    },
    async login(email: string, password: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({collection,data:{email,password},overrideAccess:false,depth:0,context:{madarLogin:true}})
      if (!result.token || !result.exp || !accountEnabled(result.user)) return false
      const jar = await cookies()
      jar.set(sessionName,result.token,{...cookieOptions(),expires:new Date(result.exp*1000)})
      return true
    },
    async logout() {
      try {
        const user = await sessionUser()
        if (user) {
          const payload = await getPayloadClient()
          const req = await createPayloadRequest({payload,user})
          await logoutOperation({collection:payload.collections[collection],req})
        }
      } finally {
        (await cookies()).set(sessionName,'',{...cookieOptions(),maxAge:0})
      }
    },
  }
}

export const appAuth = createAppAuth('users')
