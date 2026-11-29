import React, { useEffect, useState } from "react";
import { api, DistrictItem } from "../api/client";
import { City3DViewport } from "../components/City3DViewport";

export const City3DPage: React.FC = () => {
  const [districts, setDistricts] = useState<DistrictItem[]>([]);
  const [serviceStatus, setServiceStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.getCityMap()
      .then((response) => {
        if (!active) return;
        setDistricts(response.districts);
        setServiceStatus(null);
      })
      .catch(() => {
        if (!active) return;
        setServiceStatus("CityX API ulanmagan — geografik OSM xaritasi mustaqil ishlayapti; akkaunt va virtual iqtisod hali mavjud emas.");
      });
    return () => { active = false; };
  }, []);

  return (
    <City3DViewport
      districts={districts}
      serviceStatus={serviceStatus}
    />
  );
};
