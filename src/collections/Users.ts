import { APIError, type CollectionConfig } from 'payload'
import { roleLabels, roles } from '@/lib/madar-roles'
import { accountEnabled, active, activeAccount, all, appActor, canStartSession, eq, idOf, own, policyRows, workflowScope } from '@/lib/madar-tenancy'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: { useSessions: true, tokenExpiration: 8 * 60 * 60, maxLoginAttempts: 5, lockTime: 10 * 60 * 1000 },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'role'] },
  access: {
    admin: () => false,
    create: () => false,
    read: async ({req}) => {
      const user=appActor(req.user)
      if(!user||!await activeAccount(req.payload,user,req))return false
      const scope=await workflowScope(req)
      if(!scope||!['hr-administrator','institution-administrator','department-manager'].includes(scope.role))return eq('id',user)
      const members=await policyRows(req.payload,'institution-memberships',own(scope.institution),req)
      const ids=members.filter(m=>active(m,m.activatedAt,m.expiresAt)).map(m=>idOf(m.user)).filter((id):id is string=>!!id)
      if(scope.role==='institution-administrator'&&req.context.madarDirectory===true)
        return {id:{in:members.map(m=>idOf(m.user)).filter((id):id is string=>!!id)}}
      if(scope.role!=='hr-administrator'){
        const grants=await policyRows(req.payload,'role-grants',all(own(scope.institution),eq('role','evaluator'),eq('status','active')),req)
        return all({id:{in:ids.filter(id=>grants.some(g=>idOf(g.user)===id))}},
          {or:[eq('accountStatus','active'),{accountStatus:{exists:false}}]})
      }
      return {id:{in:ids}}
    },
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeLogin: [async ({user,req})=>{
      if(!accountEnabled(user)||!await canStartSession(req.payload,{...user,collection:'users'},req))
        throw new APIError('Sign-in is not available.',403)
      return user
    }],
    beforeOperation: [({args,operation,req})=>{
      if(operation==='forgotPassword'||operation==='resetPassword'||(operation==='login'&&req.context.madarLogin!==true)){
        throw new APIError('Use the Madar workspace sign-in.',403)
      }
      return args
    }],
    beforeChange: [({data,originalDoc,operation,req})=>{
      const previous=originalDoc?.accountStatus??'active'
      const next='accountStatus' in data ? data.accountStatus??'active' : previous
      const history=operation==='update'?originalDoc?.accountHistory??[]:[]
      data.accountHistory=next!==previous
        ? [...history,{status:next,at:new Date().toISOString(),actor:appActor(req.user)??'trusted-provisioning'}]
        : history
      if(next!==previous)data.sessions=[]
      return data
    }],
  },
  fields: [
    {name:'name', type:'text', required:true, minLength:2, maxLength:100},
    {name:'department', type:'text', maxLength:100},
    {name:'role', type:'select', required:true, defaultValue:'employee', options:roles.map(value=>({value,label:roleLabels[value]})), access:{update:()=>false}, admin:{description:'Legacy display label only. Does not grant institutional privileges.'}},
    {name:'accountStatus',type:'select',options:['active','suspended'],access:{create:()=>false,update:()=>false}},
    {name:'accountHistory',type:'array',access:{read:()=>false,create:()=>false,update:()=>false},fields:[
      {name:'status',type:'text',required:true},{name:'at',type:'date',required:true},{name:'actor',type:'text'},
    ]},
  ],
}
