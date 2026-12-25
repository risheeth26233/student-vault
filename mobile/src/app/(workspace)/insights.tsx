import { Screen, useApi } from '../../navigation';
import { Insights } from '../../overview';
export default function InsightsRoute() {
  return <Screen><Insights api={useApi()} /></Screen>;
}
