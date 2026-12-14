import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { useRoute } from './router';
import { StoreProvider } from './store';
import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import Mentor from './pages/Mentor';
import Sessions from './pages/Sessions';
import Wallet from './pages/Wallet';

export default function App() {
  const [route, go] = useRoute();
  return (
    <ToastProvider>
      <StoreProvider>
        <Layout route={route} go={go}>
          {route === 'home' && <Home go={go} />}
          {route === 'marketplace' && <Marketplace />}
          {route === 'wallet' && <Wallet />}
          {route === 'sessions' && <Sessions go={go} />}
          {route === 'mentor' && <Mentor />}
        </Layout>
      </StoreProvider>
    </ToastProvider>
  );
}
