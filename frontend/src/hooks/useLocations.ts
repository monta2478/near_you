import { useState, useEffect, useCallback } from 'react';
import { locationApi, District, Thana, Area } from '../api/locationApi';

export const useLocations = () => {
  const [districts, setDistricts] = useState<District[]>([]);
  const [thanas, setThanas] = useState<Thana[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);

  const [selectedDistrictId, setSelectedDistrictId] = useState<number | ''>('');
  const [selectedThanaId, setSelectedThanaId] = useState<number | ''>('');
  const [selectedAreaId, setSelectedAreaId] = useState<number | ''>('');
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);

  const [isLoadingDistricts, setIsLoadingDistricts] = useState<boolean>(false);
  const [isLoadingThanas, setIsLoadingThanas] = useState<boolean>(false);
  const [isLoadingAreas, setIsLoadingAreas] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load districts on initial mount
  useEffect(() => {
    let isMounted = true;
    const fetchDistricts = async () => {
      setIsLoadingDistricts(true);
      setError(null);
      try {
        const response = await locationApi.getDistricts();
        if (isMounted) {
          setDistricts(response.data.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.response?.data?.error?.message || 'Failed to load districts');
        }
      } finally {
        if (isMounted) {
          setIsLoadingDistricts(false);
        }
      }
    };

    fetchDistricts();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch thanas when district changes
  const handleDistrictChange = useCallback(async (districtId: number | '') => {
    setSelectedDistrictId(districtId);
    setSelectedThanaId('');
    setSelectedAreaId('');
    setSelectedArea(null);
    setThanas([]);
    setAreas([]);

    if (!districtId) return;

    setIsLoadingThanas(true);
    setError(null);
    try {
      const response = await locationApi.getThanas(districtId);
      setThanas(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load thanas');
    } finally {
      setIsLoadingThanas(false);
    }
  }, []);

  // Fetch areas when thana changes
  const handleThanaChange = useCallback(async (thanaId: number | '') => {
    setSelectedThanaId(thanaId);
    setSelectedAreaId('');
    setSelectedArea(null);
    setAreas([]);

    if (!thanaId) return;

    setIsLoadingAreas(true);
    setError(null);
    try {
      const response = await locationApi.getAreas(thanaId);
      setAreas(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load areas');
    } finally {
      setIsLoadingAreas(false);
    }
  }, []);

  // Set selected area
  const handleAreaChange = useCallback(
    (areaId: number | '') => {
      setSelectedAreaId(areaId);
      if (!areaId) {
        setSelectedArea(null);
        return;
      }
      const matched = areas.find((a) => a.id === areaId) || null;
      setSelectedArea(matched);
    },
    [areas]
  );

  return {
    districts,
    thanas,
    areas,
    selectedDistrictId,
    selectedThanaId,
    selectedAreaId,
    selectedArea,
    isLoadingDistricts,
    isLoadingThanas,
    isLoadingAreas,
    error,
    handleDistrictChange,
    handleThanaChange,
    handleAreaChange,
  };
};

export default useLocations;
