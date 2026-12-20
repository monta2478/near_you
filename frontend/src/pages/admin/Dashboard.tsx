import React from 'react';
import NidQueue from './NidQueue';

export const AdminDashboard: React.FC = () => {
  return (
    <div className="flex-1 bg-[#F8FAFC] flex flex-col">
      <main className="max-w-6xl mx-auto w-full p-4 sm:p-6 flex-1 space-y-6">
        <NidQueue />
      </main>
    </div>
  );
};

export default AdminDashboard;
