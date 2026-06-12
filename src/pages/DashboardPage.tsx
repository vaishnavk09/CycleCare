import { useUser } from '../context/UserContext';
import DashboardSummary from '../components/dashboard/DashboardSummary';
import CycleCalendar from '../components/tracker/CycleCalendar';
import MoodJournalSummary from '../components/dashboard/MoodJournalSummary';
import WellnessTips from '../components/dashboard/WellnessTips';
import { motion } from 'framer-motion';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

const DashboardPage = () => {
  const { user } = useUser();
  
  if (!user) return null;
  
  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      <motion.div variants={item} className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-500 to-pink-600">
            Hello, {user.name} 🌸
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Here's your cycle summary for today
          </p>
        </div>
      </motion.div>
      
      <motion.div variants={item}>
        <DashboardSummary />
      </motion.div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item} className="h-full">
          <CycleCalendar />
        </motion.div>
        <motion.div variants={item} className="space-y-6">
          <MoodJournalSummary />
          <WellnessTips />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default DashboardPage;