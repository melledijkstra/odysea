import { GoogleAccountApiClient, type Account } from '@melledijkstra/api'
import { Logger } from '@melledijkstra/toolbox'
import type { ActionContext } from '../types/actions.js'

const logger = new Logger('GetUserInfoAction')

export type UserInfo = Account

export async function getUserInfo(
  ctx: ActionContext,
  args: { token: string }
): Promise<UserInfo> {
  logger.log(`[${ctx.workflowName}] Fetching user info from Google...`)
  const accountClient = new GoogleAccountApiClient(args.token)
  const account = await accountClient.fetchAccountInfo()

  if (!account) {
    const details = 'Failed to fetch user info from Google API'
    logger.error(details)
    throw new Error(details)
  }

  return account
}
