'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import PageHeader from '@/components/shared/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import LocationSearchMap from '@/components/shared/LocationSearchMap';
import { ML_SERVICE_URL } from '@/lib/config/api';
import { 
  BeakerIcon, 
  CloudIcon, 
  MapPinIcon,
  SparklesIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

// Lazy load the enhanced recommendations component
const EnhancedRecommendations = dynamic(
  () => import('@/components/crop-recommendation/EnhancedRecommendations'),
  { 
    loading: () => <LoadingSpinner message="Loading enhanced analysis..." />,
    ssr: false 
  }
);

export default function CropRecommendationPage() {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [formData, setFormData] = useState({
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    ph: '',
    temperature: '',
    humidity: '',
    rainfall: '',
    location: ''
  });

  const [locationData, setLocationData] = useState<any>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const handleAutoFillWeather = async () => {
    const lat = parseFloat(locationData?.latitude);
    const lon = parseFloat(locationData?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      toast.error('Please select a farmland location first.');
      return;
    }

    setWeatherLoading(true);
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m&daily=precipitation_sum&past_days=30&forecast_days=1&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather service unavailable');
      const data = await res.json();

      const temp = typeof data?.current?.temperature_2m === 'number'
        ? Math.round(data.current.temperature_2m * 10) / 10
        : null;
      const humidity = typeof data?.current?.relative_humidity_2m === 'number'
        ? Math.round(data.current.relative_humidity_2m)
        : null;
      const dailyRain: number[] = Array.isArray(data?.daily?.precipitation_sum)
        ? data.daily.precipitation_sum.filter((v: any) => typeof v === 'number' && Number.isFinite(v))
        : [];
      const rain30Days = dailyRain.length > 0
        ? Math.min(500, Math.max(0, Math.round(dailyRain.reduce((a, b) => a + b, 0))))
        : null;

      setFormData((prev) => ({
        ...prev,
        temperature: temp !== null ? String(temp) : prev.temperature,
        humidity: humidity !== null ? String(humidity) : prev.humidity,
        rainfall: rain30Days !== null ? String(rain30Days) : prev.rainfall,
      }));
      setLocationData((prev: any) =>
        prev
          ? {
              ...prev,
              weather: {
                temperature: temp ?? prev.weather?.temperature,
                humidity: humidity ?? prev.weather?.humidity,
                precipitation: rain30Days ?? prev.weather?.precipitation,
                period: 'Last 30 days total',
              },
            }
          : prev
      );
      toast.success('Weather auto-filled from selected farmland location (rainfall: last 30 days total)!');
    } catch {
      toast.error('Could not auto-fill weather data. You can enter it manually above.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // Validate input ranges
    let numValue = parseFloat(value);
    if (value && !isNaN(numValue)) {
      switch (name) {
        case 'nitrogen':
        case 'phosphorus':
        case 'potassium':
          if (numValue > 100) numValue = 100;
          if (numValue < 0) numValue = 0;
          break;
        case 'ph':
          if (numValue > 14) numValue = 14;
          if (numValue < 0) numValue = 0;
          break;
        case 'temperature':
          if (numValue > 50) numValue = 50;
          if (numValue < -10) numValue = -10;
          break;
        case 'humidity':
          if (numValue > 100) numValue = 100;
          if (numValue < 0) numValue = 0;
          break;
        case 'rainfall':
          if (numValue > 500) numValue = 500;
          if (numValue < 0) numValue = 0;
          break;
      }
      
      setFormData({
        ...formData,
        [name]: numValue.toString()
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Allow manual weather input without requiring farmland location
    if (!formData.nitrogen || !formData.phosphorus || !formData.potassium || 
        !formData.ph || !formData.temperature || !formData.humidity || 
        !formData.rainfall) {
      toast.error('Please fill in all soil and weather fields');
      return;
    }

    if (!ML_SERVICE_URL) {
      toast.error('ML service URL is not configured (NEXT_PUBLIC_ML_SERVICE_URL).');
      return;
    }

    setLoading(true);
    setRecommendations(null);

    try {
      // Call the configured ML service API (strictly env-driven)
      const response = await fetch(`${ML_SERVICE_URL}/recommend/crop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          N: parseFloat(formData.nitrogen),
          P: parseFloat(formData.phosphorus),
          K: parseFloat(formData.potassium),
          pH: parseFloat(formData.ph),
          temperature: parseFloat(formData.temperature),
          humidity: parseFloat(formData.humidity),
          rainfall: parseFloat(formData.rainfall),
          location: formData.location.trim() || 'Manual Entry'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get recommendations from server');
      }

      const data = await response.json();

      // Support both wrapped { success, data } and direct { recommendations } formats
      const recList =
        data?.data?.recommendations ??   // backend-wrapped format
        data?.recommendations ??          // direct ML service format
        [];

      const reasons =
        data?.data?.reasons ??
        data?.reasons ??
        [
          'Based on your soil and weather conditions',
          'Optimized for your location',
          'Suitable for current season'
        ];

      if (recList.length === 0) {
        throw new Error(data.message || 'No recommendations returned from server');
      }

      // Format the response for enhanced display
      const formattedRecommendations = recList.map((crop: any) => ({
        crop: crop.crop || crop.name,
        confidence: typeof crop.confidence === 'number'
          ? Math.round(crop.confidence <= 1 ? crop.confidence * 100 : crop.confidence)
          : crop.probability || 85,
        yield: crop.yield_estimate || crop.yield || 'N/A',
        profit: crop.profit_potential || crop.profit || 'Medium',
        probability: typeof crop.confidence === 'number'
          ? Math.round(crop.confidence <= 1 ? crop.confidence * 100 : crop.confidence)
          : crop.probability || 85
      }));

      setRecommendations({
        crops: formattedRecommendations,
        inputData: {
          N: parseFloat(formData.nitrogen),
          P: parseFloat(formData.phosphorus),
          K: parseFloat(formData.potassium),
          pH: parseFloat(formData.ph),
          temperature: parseFloat(formData.temperature),
          humidity: parseFloat(formData.humidity),
          rainfall: parseFloat(formData.rainfall),
          location: formData.location
        },
        soilData: {
          N: parseFloat(formData.nitrogen),
          P: parseFloat(formData.phosphorus),
          K: parseFloat(formData.potassium),
          pH: parseFloat(formData.ph)
        },
        reasons
      });

      toast.success('Recommendations generated successfully!');
    } catch (error: any) {
      console.error('Error getting recommendations:', error);
      
      if (error.name === 'TypeError' || error.message.includes('fetch') || error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        toast.error('Service temporarily unavailable. Please try again later.');
      } else if (error.message.includes('500') || error.message.includes('server')) {
        toast.error('Something went wrong on our end. Please try again.');
      } else {
        toast.error(error.message || 'Failed to generate recommendations. Please try again.');
      }
      
      setRecommendations(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-yellow-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Crop Recommendation"
          description="Get AI-powered crop suggestions based on your soil and weather conditions"
          icon="🌾"
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center space-x-2">
              <BeakerIcon className="w-7 h-7 text-green-600" />
              <span>Soil & Weather Data</span>
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Soil Nutrients */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Soil Nutrients</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nitrogen (N)
                    </label>
                    <input
                      type="number"
                      name="nitrogen"
                      value={formData.nitrogen}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="100"
                      placeholder="0-100"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phosphorus (P)
                    </label>
                    <input
                      type="number"
                      name="phosphorus"
                      value={formData.phosphorus}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="100"
                      placeholder="0-100"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Potassium (K)
                    </label>
                    <input
                      type="number"
                      name="potassium"
                      value={formData.potassium}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="100"
                      placeholder="0-100"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      pH Level
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="ph"
                      value={formData.ph}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="14"
                      placeholder="0-14"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Weather Conditions */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center space-x-2">
                  <CloudIcon className="w-5 h-5 text-blue-600" />
                  <span>Weather Conditions</span>
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Temperature (°C)
                    </label>
                    <input
                      type="number"
                      step="any"
                      name="temperature"
                      value={formData.temperature}
                      onChange={handleInputChange}
                      required
                      min="-10"
                      max="50"
                      placeholder="-10 to 50"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Humidity (%)
                    </label>
                    <input
                      type="number"
                      step="any"
                      name="humidity"
                      value={formData.humidity}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="100"
                      placeholder="0-100"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rainfall (mm — Last 30 days / monthly total)
                    </label>
                    <input
                      type="number"
                      step="any"
                      name="rainfall"
                      value={formData.rainfall}
                      onChange={handleInputChange}
                      required
                      min="0"
                      max="500"
                      placeholder="e.g., 100-250 (monthly total in mm)"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all"
                    />
                    <p className="text-xs text-gray-500 mt-1.5">
                      Measurement period: cumulative rainfall over the past 30 days or average monthly rainfall during your growing season.
                    </p>
                  </div>
                </div>
              </div>

              {/* Farmland Location Selection (Optional) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center space-x-2">
                    <MapPinIcon className="w-5 h-5 text-red-600" />
                    <span>Farmland Location (Optional)</span>
                  </label>
                </div>
                <p className="text-xs text-gray-500 mb-2.5">
                  Your current GPS location may differ from your farmland. Search your field location to auto-fill weather, or leave empty to enter weather manually.
                </p>
                
                {/* Show map only if no location is selected */}
                {!locationData && (
                  <LocationSearchMap
                    onLocationSelect={(data) => {
                      setLocationData(data);
                      const label = [data.city, data.state].filter(Boolean).join(', ');
                      setFormData(prev => ({
                        ...prev,
                        location: label,
                      }));
                      toast.success(`Farmland location set to ${label}. Click "Auto-fill Weather Data" if you want to pull weather.`);
                    }}
                    initialLocation={formData.location}
                  />
                )}
                
                {/* Show location details after selection */}
                {locationData && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5 border-2 border-green-200"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start space-x-3">
                        <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center flex-shrink-0">
                          <MapPinIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900 text-lg">{locationData.city}</h4>
                          <p className="text-sm text-gray-600">
                            {[locationData.state, locationData.country].filter(Boolean).join(', ')}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            📍 {parseFloat(locationData.latitude).toFixed(4)}, {parseFloat(locationData.longitude).toFixed(4)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLocationData(null);
                          setFormData(prev => ({ ...prev, location: '' }));
                        }}
                        className="text-sm text-red-600 hover:text-red-700 font-semibold underline"
                      >
                        Change
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleAutoFillWeather}
                      disabled={weatherLoading}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-white border-2 border-green-300 hover:bg-green-100 text-green-800 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
                    >
                      {weatherLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-green-700 border-t-transparent rounded-full animate-spin" />
                          <span>Fetching farmland weather...</span>
                        </>
                      ) : (
                        <>
                          <CloudIcon className="w-4 h-4 text-blue-600" />
                          <span>Auto-fill Weather Data</span>
                        </>
                      )}
                    </button>
                    
                    {/* Weather info if available */}
                    {locationData.weather && (
                      <div className="bg-white rounded-xl p-4 mt-4">
                        <p className="text-xs text-green-700 font-semibold mb-3 flex items-center space-x-2">
                          <CheckCircleIcon className="w-4 h-4" />
                          <span>Weather data auto-filled ({locationData.weather.period || 'Last 30 days total'})</span>
                        </p>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="text-center">
                            <div className="text-xs text-gray-600 mb-1">Temperature</div>
                            <div className="text-lg font-bold text-gray-900">{locationData.weather.temperature}°C</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-gray-600 mb-1">Humidity</div>
                            <div className="text-lg font-bold text-gray-900">{locationData.weather.humidity}%</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-gray-600 mb-1">Rainfall (30d)</div>
                            <div className="text-lg font-bold text-gray-900">{locationData.weather.precipitation}mm</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>

              {/* Submit Button */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center justify-center space-x-2 py-4 bg-gradient-to-r from-green-600 to-lime-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-5 h-5" />
                    <span>Get Recommendations</span>
                  </>
                )}
              </motion.button>
            </form>
          </motion.div>

          {/* Quick Results Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Preview</h2>

            {loading ? (
              <LoadingSpinner message="Analyzing your data..." />
            ) : recommendations ? (
              <div className="space-y-6">
                {/* Top Crops */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-4">Top Recommended Crops</h3>
                  <div className="space-y-3">
                    {recommendations.crops.slice(0, 3).map((crop: any, index: number) => (
                      <motion.div
                        key={crop.crop}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-4 bg-gradient-to-r from-green-50 to-lime-50 rounded-xl border border-green-200"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-lg font-bold text-gray-800">{crop.crop}</h4>
                          <span className="px-3 py-1 bg-green-600 text-white text-sm font-semibold rounded-full">
                            {crop.confidence}% Match
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                          <div>Expected Yield: <span className="font-semibold">{crop.yield}</span></div>
                          <div>Profit Potential: <span className="font-semibold">{crop.profit}</span></div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Reasons */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-4">Why These Crops?</h3>
                  <div className="space-y-2">
                    {recommendations.reasons.map((reason: string, index: number) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + index * 0.1 }}
                        className="flex items-start space-x-3"
                      >
                        <CheckCircleIcon className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">{reason}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Scroll indicator */}
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-center text-sm text-gray-600">
                    Scroll down for detailed analysis 👇
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🌾</div>
                <p className="text-gray-600">
                  Fill in the form to get personalized crop recommendations
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Enhanced Recommendations Section */}
        {recommendations && recommendations.crops && recommendations.crops.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-12"
          >
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Comprehensive Analysis
              </h2>
              <p className="text-gray-600">
                Detailed insights to help you make the best farming decisions
              </p>
            </div>
            
            <EnhancedRecommendations
              recommendations={recommendations.crops}
              inputData={recommendations.inputData}
              soilData={recommendations.soilData}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
