import { GoogleGmailApiClient } from '@melledijkstra/api'
import { Logger, getErrorMessage } from '@melledijkstra/toolbox'
import type { ActionContext } from '../types/actions.js'

const logger = new Logger('SendEmailAction')

export async function sendEmail(
  ctx: ActionContext,
  args: { userInfo: { email?: string; name?: string }; token: string }
): Promise<void> {
  if (!args.userInfo.email) {
    throw new Error('Cannot send email: recipient email address is missing')
  }

  try {
    logger.log(`Sending email to ${args.userInfo.email}...`)
    const gmail = new GoogleGmailApiClient(args.token)

    const subject = `Workflow Execution: ${ctx.workflowName}`
    const body = `Hello ${args.userInfo.name || 'User'},\n\nThe scheduled workflow "${ctx.workflowName}" was executed successfully.\nTrigger Reason: ${ctx.reason}\nExecution Time: ${new Date().toISOString()}\n\nBest,\nLooper`

    const gmailResponse = await gmail.sendEmail({
      to: args.userInfo.email,
      subject,
      body,
    })

    if (!gmailResponse) {
      throw new Error(
        `Gmail API did not return a response for ${args.userInfo.email}`
      )
    }

    logger.log(
      `Email sent successfully to ${args.userInfo.email}. Message ID: ${gmailResponse.id}`
    )
  } catch (gmailError: unknown) {
    const message = getErrorMessage(gmailError)
    logger.error(`Failed to send email: ${message}`, gmailError)
    throw new Error(`Failed to send email: ${message}`, { cause: gmailError })
  }
}
