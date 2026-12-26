import { Screen, useApi } from '../../navigation';
import { Planner } from '../../planner';
export default function PlannerRoute() {
  return <Screen><Planner api={useApi()} /></Screen>;
}
