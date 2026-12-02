import { Logger } from '@melledijkstra/toolbox'

Logger.defaultDisabled = import.meta.env.MODE !== 'development'

export { Logger }
export const logger = new Logger('$')
