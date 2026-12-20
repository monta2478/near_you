import React, { useEffect, useState } from 'react';
import { locationApi, Thana } from '../../api/locationApi';
import { DHAKA_THANA_ZONES, findDhakaThanaByName } from '../../data/dhakaThanas';

export interface DhakaThanaSelection {
  thanaName: string;
  areaId: number | null;
  lat: number | null;
  lng: number | null;
}

interface DhakaThanaSelectProps {
  value: string;
  onChange: (selection: DhakaThanaSelection) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

let cachedDhakaThanas: Thana[] | null = null;
let inflightPromise: Promise<Thana[]> | null = null;

const loadDhakaThanasFromApi = async (): Promise<Thana[]> => {
  if (cachedDhakaThanas) return cachedDhakaThanas;
  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    try {
      const distRes = await locationApi.getDistricts();
      const districts = distRes.data.data || [];
      const dhaka =
        districts.find((d) => d.name.trim().toLowerCase() === 'dhaka') || districts[0];

      if (!dhaka) return [];

      const thanasRes = await locationApi.getThanas(dhaka.id);
      const list = thanasRes.data.data || [];
      cachedDhakaThanas = list;
      return list;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
};

export const DhakaThanaSelect: React.FC<DhakaThanaSelectProps> = ({
  value,
  onChange,
  required = false,
  disabled = false,
  placeholder = 'Select Dhaka Thana / Area...',
  className = '',
}) => {
  const [backendThanas, setBackendThanas] = useState<Thana[]>(cachedDhakaThanas || []);
  const [loading, setLoading] = useState<boolean>(!cachedDhakaThanas);

  useEffect(() => {
    if (cachedDhakaThanas) {
      setBackendThanas(cachedDhakaThanas);
      setLoading(false);
      return;
    }

    let isMounted = true;
    loadDhakaThanasFromApi()
      .then((list) => {
        if (isMounted) setBackendThanas(list);
      })
      .catch(() => {
        // Keep static coordinates usable even if API temporarily fails
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedName = e.target.value;

    if (!selectedName) {
      onChange({ thanaName: '', areaId: null, lat: null, lng: null });
      return;
    }

    const staticThana = findDhakaThanaByName(selectedName);
    const dbMatch = backendThanas.find(
      (t) => t.name.trim().toLowerCase() === selectedName.trim().toLowerCase()
    );

    const areaId = dbMatch?.area_id ?? null;
    const lat = dbMatch?.latitude ? Number(dbMatch.latitude) : staticThana?.lat ?? null;
    const lng = dbMatch?.longitude ? Number(dbMatch.longitude) : staticThana?.lng ?? null;

    onChange({
      thanaName: selectedName,
      areaId,
      lat,
      lng,
    });
  };

  return (
    <select
      value={value}
      onChange={handleSelectChange}
      required={required}
      disabled={disabled || loading}
      className={
        className ||
        'w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-[#0F172A] focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition disabled:bg-slate-100'
      }
    >
      <option value="">{loading ? 'Loading Dhaka areas...' : placeholder}</option>
      {DHAKA_THANA_ZONES.map((group) => (
        <optgroup key={group.zone} label={group.zone}>
          {group.thanas.map((thana) => (
            <option key={thana.name} value={thana.name}>
              {thana.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
};

export default DhakaThanaSelect;
