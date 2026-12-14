import { useEffect, useState } from 'react';

export type Route = 'home' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';
const ROUTES: Route[] = ['home', 'marketplace', 'wallet', 'sessions', 'mentor'];

function read(): Route {
  const r = window.location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.includes(r) ? r : 'home'; // unknown hashes fall back to home: no broken routes
}

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => (window.location.hash = `#/${r}`)];
}
