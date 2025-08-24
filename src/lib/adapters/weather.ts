import axios from 'axios';

export interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: string;
  precipitation: number;
  conditions: string;
  isDome: boolean;
}

export interface VenueWeather {
  venueId: string;
  venueName: string;
  location: {
    lat: number;
    lng: number;
  };
  weather: WeatherData;
  timestamp: Date;
}

class WeatherAdapter {
  private baseUrl = 'https://api.open-meteo.com/v1';

  async getWeatherForVenue(venue: { lat: number; lng: number; isDome?: boolean }): Promise<WeatherData> {
    if (venue.isDome) {
      return {
        temperature: 72,
        humidity: 50,
        windSpeed: 0,
        windDirection: 'none',
        precipitation: 0,
        conditions: 'dome',
        isDome: true,
      };
    }

    try {
      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          latitude: venue.lat,
          longitude: venue.lng,
          current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation',
          hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation_probability',
          timezone: 'auto',
          forecast_days: 1,
        },
        timeout: 5000,
      });

      const current = response.data.current;
      
      return {
        temperature: Math.round(current.temperature_2m * 9/5 + 32), // Convert C to F
        humidity: current.relative_humidity_2m,
        windSpeed: Math.round(current.wind_speed_10m * 0.621371), // Convert km/h to mph
        windDirection: this.getWindDirection(current.wind_direction_10m),
        precipitation: current.precipitation || 0,
        conditions: this.getConditions(current),
        isDome: false,
      };
    } catch (error) {
      console.error('Weather API error:', error);
      // Return default outdoor conditions if API fails
      return {
        temperature: 75,
        humidity: 50,
        windSpeed: 5,
        windDirection: 'variable',
        precipitation: 0,
        conditions: 'clear',
        isDome: false,
      };
    }
  }

  async getGameWeather(gameDate: Date, venue: { lat: number; lng: number; isDome?: boolean }): Promise<WeatherData> {
    if (venue.isDome) {
      return {
        temperature: 72,
        humidity: 50,
        windSpeed: 0,
        windDirection: 'none',
        precipitation: 0,
        conditions: 'dome',
        isDome: true,
      };
    }

    const now = new Date();
    const gameTime = new Date(gameDate);
    
    // If game is more than 7 days away, return forecast
    if (gameTime.getTime() - now.getTime() > 7 * 24 * 60 * 60 * 1000) {
      return this.getWeatherForecast(gameDate, venue);
    }

    // For games within 7 days, get current or hourly forecast
    return this.getWeatherForVenue(venue);
  }

  private async getWeatherForecast(gameDate: Date, venue: { lat: number; lng: number }): Promise<WeatherData> {
    try {
      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          latitude: venue.lat,
          longitude: venue.lng,
          daily: 'temperature_2m_max,temperature_2m_min,relative_humidity_2m,wind_speed_10m_max,precipitation_sum',
          timezone: 'auto',
          start_date: gameDate.toISOString().split('T')[0],
          end_date: gameDate.toISOString().split('T')[0],
        },
        timeout: 5000,
      });

      const daily = response.data.daily;
      
      return {
        temperature: Math.round((daily.temperature_2m_max[0] + daily.temperature_2m_min[0]) / 2 * 9/5 + 32),
        humidity: daily.relative_humidity_2m[0] || 50,
        windSpeed: Math.round(daily.wind_speed_10m_max[0] * 0.621371),
        windDirection: 'variable',
        precipitation: daily.precipitation_sum[0] || 0,
        conditions: daily.precipitation_sum[0] > 0 ? 'rain' : 'clear',
        isDome: false,
      };
    } catch (error) {
      console.error('Weather forecast error:', error);
      return {
        temperature: 75,
        humidity: 50,
        windSpeed: 5,
        windDirection: 'variable',
        precipitation: 0,
        conditions: 'clear',
        isDome: false,
      };
    }
  }

  private getWindDirection(degrees: number): string {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  }

  private getConditions(current: any): string {
    if (current.precipitation > 0) return 'rain';
    if (current.wind_speed_10m > 25) return 'windy';
    if (current.temperature_2m > 30) return 'hot';
    if (current.temperature_2m < 0) return 'cold';
    return 'clear';
  }

  // MLB specific weather calculations
  calculateMLBWeatherBoost(weather: WeatherData): number {
    let boost = 0;

    if (weather.isDome) return 0;

    // Wind boost (out to RF/LF)
    if (['E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W'].includes(weather.windDirection)) {
      if (weather.windSpeed > 10) {
        boost += weather.windSpeed * 0.02;
      }
    }

    // Temperature boost (warmer = more offense)
    if (weather.temperature > 75) {
      boost += (weather.temperature - 75) * 0.01;
    }

    // Humidity factor (lower humidity = more carry)
    if (weather.humidity < 50) {
      boost += (50 - weather.humidity) * 0.005;
    }

    // Precipitation penalty
    if (weather.precipitation > 0) {
      boost -= 0.2;
    }

    return Math.max(-0.5, Math.min(0.5, boost));
  }

  // NFL specific weather impact
  calculateNFLWeatherImpact(weather: WeatherData): number {
    let impact = 0;

    if (weather.isDome) return 0;

    // Wind impact on passing
    if (weather.windSpeed > 15) {
      impact -= weather.windSpeed * 0.01;
    }

    // Temperature impact
    if (weather.temperature < 32) {
      impact -= 0.1; // Cold weather reduces offensive production
    }

    // Precipitation impact
    if (weather.precipitation > 0) {
      impact -= 0.15; // Rain/snow reduces passing and increases fumbles
    }

    return Math.max(-0.3, Math.min(0.1, impact));
  }

  // NBA games are typically indoors, but altitude matters
  calculateNBAEnvironmentBoost(venue: { altitude?: number }): number {
    if (venue.altitude && venue.altitude > 5000) {
      return 0.05; // Denver altitude boost
    }
    return 0;
  }
}

export const weatherAdapter = new WeatherAdapter();

