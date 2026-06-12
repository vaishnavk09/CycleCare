import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = () => {
  const location = useLocation();

  return (
    <div className="flex h-screen bg-secondary-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans">
      <Sidebar />
      <div className="flex flex-col flex-1 w-full relative overflow-hidden">
        <Navbar />
        <main className="h-full overflow-y-auto p-4 md:p-6 pb-20 md:pb-6 scrollbar-hide">
          <div className="container mx-auto max-w-7xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;