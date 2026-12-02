import type { Account, GmailSendMessageResponse } from '@melledijkstra/api'
import type { ActionContext } from '../types/actions.js'
import type { Workflow } from '../types/workflow.js'

export const mockActionContext: ActionContext = {
  workflowId: 'wf-sample',
  workflowName: 'Sample Workflow',
  reason: 'Unit Test Trigger',
  port: 5050,
}

export const mockGoogleAccount: Account = {
  name: 'Alex Example',
  picture: 'https://example.com/avatar.png',
  email: 'alex@example.com',
  given_name: 'Alex',
  family_name: 'Example',
}

export const mockGmailSendResponse: GmailSendMessageResponse = {
  id: 'msg-12345',
  threadId: 'thread-67890',
  labelIds: ['SENT'],
}

export const mockCronWorkflow: Workflow = {
  id: 'wf-cron-sample',
  name: 'Sample Cron Workflow',
  trigger: {
    type: 'cron',
    expression: '0 9 * * *',
  },
  steps: [],
}

export const mockWebhookWorkflow: Workflow = {
  id: 'wf-webhook-sample',
  name: 'Sample Webhook Workflow',
  trigger: {
    type: 'webhook',
  },
  steps: [],
}
