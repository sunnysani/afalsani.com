import { useAuth } from '../useAuth'
import { SignIn } from './SignIn'
import { Tracker } from './Tracker'

export function WorkApp() {
  const user = useAuth()
  // Still restoring the saved session: show nothing rather than flash the
  // password field at someone who is already signed in.
  if (user === undefined) return null
  return user ? <Tracker /> : <SignIn />
}
