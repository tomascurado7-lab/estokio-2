import { useState, useEffect } from 'react';

export interface WeatherData {
  city: string;
  temperature: number;
  condition: string;
  icon: string;
  windSpeed: number;
  loading: boolean;
  error: boolean;
}

export function useWeather(): WeatherData {
  const [weather, setWeather] = useState<WeatherData>({
    city: 'Maputo',
    temperature: 24,
    condition: 'Ensolarado',
    icon: 'sunny',
    windSpeed: 12,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let isMounted = true;
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=-25.9692&longitude=32.5732&current_weather=true'
        );
        if (!res.ok) throw new Error('Falha ao obter meteorologia');
        const data = await res.json();
        if (data && data.current_weather && isMounted) {
          const temp = Math.round(data.current_weather.temperature);
          const code = data.current_weather.weathercode;
          const wind = Math.round(data.current_weather.windspeed || 10);

          let condition = 'Ensolarado';
          let icon = 'sunny';

          if (code === 0) {
            condition = 'Céu Limpo';
            icon = 'wb_sunny';
          } else if ([1, 2, 3].includes(code)) {
            condition = 'Parcialmente Nublado';
            icon = 'partly_cloudy_day';
          } else if ([45, 48].includes(code)) {
            condition = 'Nevoeiro';
            icon = 'foggy';
          } else if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
            condition = 'Chuva Ligeira';
            icon = 'rainy';
          } else if ([95, 96, 99].includes(code)) {
            condition = 'Trovoada';
            icon = 'thunderstorm';
          }

          setWeather({
            city: 'Maputo',
            temperature: temp,
            condition,
            icon,
            windSpeed: wind,
            loading: false,
            error: false,
          });
        }
      } catch (err) {
        if (isMounted) {
          // Graceful fallback to Maputo warm climate default
          setWeather({
            city: 'Maputo',
            temperature: 24,
            condition: 'Ensolarado',
            icon: 'wb_sunny',
            windSpeed: 12,
            loading: false,
            error: true,
          });
        }
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 30 * 60 * 1000); // 30 min refresh
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return weather;
}
