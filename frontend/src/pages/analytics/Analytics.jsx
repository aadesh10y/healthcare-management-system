import React from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, FileText, AlertTriangle, UserCircle, RefreshCw } from 'lucide-react';
import { useAnalyticsStats, usePatientStats, useRecordStats } from '../../hooks/queries/useAnalytics';

const Analytics = () => {
  // Use React Query hooks for data fetching
  const { data: stats = { patients: 0, records: 0, highRisk: 0, users: 0 } } = useAnalyticsStats();
  const { data: patientStats } = usePatientStats();
  const { data: recordStats } = useRecordStats();

  // Get data from hooks with defaults
  const genderData = patientStats?.genderData || [];
  const bloodTypeData = patientStats?.bloodTypeData || [];
  const ageGroupsData = patientStats?.ageGroupsData || [];
  const recordTypesData = recordStats?.recordTypesData || [];
  const diagnosesData = recordStats?.diagnosesData || [];

  const COLORS_GENDER = ['#a855f7', '#6366f1'];
  const BLOOD_COLORS = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#fb923c', '#4ade80', '#22d3ee'];

  return (
    <div className="p-6 bg-gray-50">
      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Total Patients"
          value={stats.patients}
          change="+50 this month"
          icon={Users}
          bgColor="bg-white"
        />
        <MetricCard
          title="Medical Records"
          value={stats.records}
          change="+99 this month"
          icon={FileText}
          bgColor="bg-white"
        />
        <MetricCard
          title="High-Risk Patients"
          value={stats.highRisk}
          change="Requires attention"
          icon={AlertTriangle}
          textColor="text-red-600"
          bgColor="bg-white"
        />
        <MetricCard
          title="Active Users"
          value={stats.users}
          change="System staff"
          icon={UserCircle}
          bgColor="bg-white"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Gender Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4 bg-blue-600 text-white px-3 py-2 rounded">
            <Users className="w-5 h-5" />
            <h3 className="font-semibold">Gender Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={genderData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
              >
                {genderData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS_GENDER[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 flex justify-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500"></div>
              <span className="text-sm">Female (40.0%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
              <span className="text-sm">Male (60.0%)</span>
            </div>
          </div>
        </div>

        {/* Blood Type Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4 bg-green-600 text-white px-3 py-2 rounded">
            <FileText className="w-5 h-5" />
            <h3 className="font-semibold">Blood Type Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={bloodTypeData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={1}
                dataKey="value"
              >
                {bloodTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={BLOOD_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {bloodTypeData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: BLOOD_COLORS[idx] }}></div>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Age Groups */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4 bg-cyan-500 text-white px-3 py-2 rounded">
            <Users className="w-5 h-5" />
            <h3 className="font-semibold">Age Groups</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={ageGroupsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#06b6d4" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI Risk Assessment Information Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-semibold">Diabetes Risk Assessment</h3>
          </div>
          <p className="text-sm opacity-90 mb-3">AI-powered rule-based algorithm using ADA guidelines for early detection</p>
          <div className="bg-white bg-opacity-20 rounded p-3">
            <p className="text-xs">Analyzes: Age, BMI, Blood Pressure, Family & Medical History</p>
          </div>
        </div>
        <div className="bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-semibold">Cardiovascular Risk Assessment</h3>
          </div>
          <p className="text-sm opacity-90 mb-3">Heart health monitoring based on ACC/AHA and Framingham principles</p>
          <div className="bg-white bg-opacity-20 rounded p-3">
            <p className="text-xs">Analyzes: Blood Pressure, Heart Rate, BMI, Age, Gender, Medical History</p>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Record Types Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4 bg-gray-700 text-white px-3 py-2 rounded">
            <FileText className="w-5 h-5" />
            <h3 className="font-semibold">Record Types Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={recordTypesData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
                label
              >
                {recordTypesData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {recordTypesData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top 10 Common Diagnoses */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4 bg-blue-600 text-white px-3 py-2 rounded">
            <BarChart className="w-5 h-5" />
            <h3 className="font-semibold">Top 10 Common Diagnoses</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={diagnosesData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Trends Over Time */}
      <div className="mt-6 bg-gray-800 text-white rounded-lg shadow-md p-6">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5" />
          <h3 className="font-semibold">Trends Over Time (Last 12 Months)</h3>
        </div>
        <p className="text-sm text-gray-300 mt-2">Historical data analysis coming soon...</p>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, change, icon: Icon, bgColor = 'bg-white', textColor = 'text-gray-900' }) => {
  return (
    <div className={`${bgColor} rounded-lg shadow-md p-6 border border-gray-200`}>
      <div className="flex items-center justify-between mb-3">
        <Icon className={`w-8 h-8 ${textColor}`} />
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-600 font-medium mb-1">{title}</p>
      <p className="text-xs text-gray-500">{change}</p>
    </div>
  );
};

export default Analytics;
