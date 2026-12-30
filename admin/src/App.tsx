import { Route, Router, useLocation } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import { Layout } from './components/Layout.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { UploadPage } from './pages/UploadPage.tsx';
import { SignInGate } from './SignIn.tsx';

// Addresses look like /#/upload, so any web host works without extra rules.
export const App = () => (
  <SignInGate>
    <Router hook={useHashLocation}>
      <Layout><Pages /></Layout>
    </Router>
  </SignInGate>
);

function Pages() {
  const [path] = useLocation();
  return (
    <>
      <Route path="/"><div className="page"><ProductsPage /></div></Route>
      {/* Always present, so looking at another page does not lose a checked file or stop an upload. */}
      <div className="page" hidden={path !== '/upload'}><UploadPage /></div>
    </>
  );
}
