import React from 'react';
import { wellnessTips } from '../../data/mockData';
import { Heart, Droplets, Brain } from 'lucide-react';

const WellnessTips = () => {
  // For a real app, we would filter tips based on current cycle phase
  // and symptoms, but for demo we'll just show random tips
  const randomTips = [...wellnessTips].sort(() => 0.5 - Math.random()).slice(0, 2);
  
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'period':
        return <Droplets size={18} className="text-rose-500" />;
      case 'mental':
        return <Brain size={18} className="text-secondary-500" />;
      default:
        return <Heart size={18} className="text-primary-500" />;
    }
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-5 border border-gray-100 dark:border-gray-700">
      <h3 className="text-lg font-semibold mb-4">Wellness Tips For You</h3>
      
      <div className="space-y-4">
        {randomTips.map((tip) => (
          <div 
            key={tip.id}
            className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700"
          >
            <div className="flex items-center mb-2">
              {getCategoryIcon(tip.category)}
              <h4 className="ml-2 font-medium">{tip.title}</h4>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {tip.description}
            </p>
          </div>
        ))}
      </div>
      
      <button
        className="mt-4 w-full py-2 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-full font-medium shadow-sm hover:from-rose-600 hover:to-pink-700 hover:shadow-md hover:-translate-y-0.5 transform transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500"
      >
        Get More Tips
      </button>
    </div>
  );
};

export default WellnessTips;