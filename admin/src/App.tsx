import { useEffect, useState } from 'react';
import { Link, Route, Router, useLocation } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import { isPlaceholderNumber } from './business.ts';
import { Layout } from './components/Layout.tsx';
import { BusinessPage } from './pages/BusinessPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { UploadPage } from './pages/UploadPage.tsx';
import { SignInGate } from './SignIn.tsx';
import { getBusiness } from './supabase.ts';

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
  const [numberMissing, setNumberMissing] = useState(false);
  useEffect(() => {
    // Only a reminder: if this fails, the page that needs the server says so.
    getBusiness().then((business) => setNumberMissing(isPlaceholderNumber(business)), () => {});
  }, []);

  return (
    <>
      {numberMissing && (
        <p className="message error notice">
          Orders cannot reach you yet: the WhatsApp number is only a placeholder.{' '}
          <Link href="/business">Enter your number</Link>
        </p>
      )}
      <Route path="/"><div className="page"><ProductsPage /></div></Route>
      {/* Always present, so looking at another page does not lose a checked file or stop an upload. */}
      <div className="page" hidden={path !== '/upload'}><UploadPage /></div>
      <Route path="/history"><div className="page"><HistoryPage /></div></Route>
      <Route path="/business">
        <div className="page">
          <BusinessPage onChange={(business) => setNumberMissing(isPlaceholderNumber(business))} />
        </div>
      </Route>
    </>
  );
}
