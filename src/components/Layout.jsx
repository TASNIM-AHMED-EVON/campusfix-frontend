import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

/** Page frame for every screen after login: the navigation bar plus the page content. */
export default function Layout() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
