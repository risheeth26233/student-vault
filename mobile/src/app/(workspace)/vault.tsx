import { Screen, useApi } from '../../navigation';
import { Vault } from '../../overview';
export default function VaultRoute() {
  return <Screen><Vault api={useApi()} /></Screen>;
}
