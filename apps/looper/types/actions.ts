import type { WorkflowExecutionContext } from './workflow.js'

export interface ActionContext extends WorkflowExecutionContext {
  workflowName: string
  workflowId: string
}
