import { useAuth, useUser } from '@clerk/expo';
import { Screen, useApi } from '../../navigation';
import { Profile } from '../../planner';
export default function ProfileRoute() {
  const { user } = useUser();
  const { signOut } = useAuth();
  return <Screen><Profile api={useApi()} name={user?.fullName} signOut={signOut} /></Screen>;
}
