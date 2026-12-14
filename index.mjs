import {projection} from './offload.mjs'
export const name='rich-content'
export const inject=['sessions']
export function apply(ctx) {
  const store=ctx.sessions
  if (typeof store?.registerMessageProjection!=='function' || !Array.isArray(store.messageProjections) ||
      store.messageProjections.some(p=>p.type===projection.type)) {
    console.warn('[dsh-rich-content] Context offload unavailable; keeping original messages.')
    return
  }
  store.registerMessageProjection(projection)
}
