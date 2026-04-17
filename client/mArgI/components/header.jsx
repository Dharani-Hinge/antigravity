import { checkUser } from '../lib/checkUser'
import HeaderClient from './header-client'

const Header = async () => {
  const user = await checkUser(true);

  return <HeaderClient user={user} />;
}

export default Header
