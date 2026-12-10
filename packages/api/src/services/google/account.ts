import { TokenBaseClient, type AuthOrToken } from '../../tokenbaseclient'

export type Account = {
  name: string
  picture: string
  email: string
  given_name: string
  family_name: string
}

export class GoogleAccountApiClient extends TokenBaseClient {
  constructor(auth: AuthOrToken) {
    super('https://www.googleapis.com', auth)
  }

  async fetchAccountInfo(): Promise<Account | undefined> {
    return this.safeRequest<Account>('/oauth2/v3/userinfo')
  }
}
