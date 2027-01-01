import { appAuth } from '@/lib/app-auth'
import { loginRetryAfter, sameOriginJSON } from '@/lib/madar-request'

export async function POST(request:Request) {
  if (!sameOriginJSON(request)) {
    return Response.json({error:'الطلب غير مسموح.'},{status:403})
  }
  const data = await request.json().catch(()=>null)
  if(data?.action==='logout'&&Object.keys(data).length===1) {
    try { await appAuth.logout() } catch { /* Browser session is cleared even when remote revocation fails. */ }
    return Response.json({ok:true})
  }
  const email = typeof data?.email==='string' ? data.email.trim().toLowerCase() : ''
  const password = data?.password
  if(!data||Object.keys(data).length!==2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||!password||password.length>128) {
    return Response.json({error:'أدخل بريد العمل وكلمة المرور.'},{status:400})
  }
  const retryAfter=loginRetryAfter(email)
  if(retryAfter)return Response.json({error:'طلبات كثيرة. حاول مرة أخرى بعد قليل.'},{status:429,headers:{'Retry-After':String(retryAfter),'Cache-Control':'no-store'}})
  try {
    if(await appAuth.login(email,password)) return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}})
  } catch {
    // Do not disclose whether the account exists or is locked.
  }
  return Response.json({error:'تعذّر تسجيل الدخول. تأكّد من بياناتك أو راجع مسؤول الحسابات.'},{status:401})
}
