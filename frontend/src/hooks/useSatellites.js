import { useState, useEffect, useCallback } from 'react';
import { fetchSatellites, fetchConjunctions, fetchStats } from '../lib/api';

export default function useSatellites() {
  const [satellites,   setSatellites]   = useState([]);
  const [conjunctions, setConjunctions] = useState([]);
  const [stats,        setStats]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);
  const [lastUpdated,  setLastUpdated]  = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [satData, conjData, statsData] = await Promise.all([
        fetchSatellites(),
        fetchConjunctions(),
        fetchStats(),
      ]);
      setSatellites(satData.satellites ?? []);
      setConjunctions(conjData.conjunctions ?? []);
      setStats(statsData);
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60_000); // poll every 60 s
    return () => clearInterval(id);
  }, [refresh]);

  return { satellites, conjunctions, stats, loading, error, lastUpdated, refresh };
}
