import { useUser } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Screen, useApi } from '../../navigation';
import { Home } from '../../overview';
export default function HomeRoute() {
  const { user } = useUser();
  const router = useRouter();
  return <Screen><Home api={useApi()} name={user?.firstName} openPlanner={() => router.navigate('/planner')} /></Screen>;
}
