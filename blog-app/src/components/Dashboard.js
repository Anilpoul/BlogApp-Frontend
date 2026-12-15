import React, { useEffect, useState, useRef } from 'react';
import { ResponsiveContainer } from 'recharts';
import {
    PieChart, Pie, Cell,
    BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { getDashboardStats } from '../services/api';
import html2pdf from 'html2pdf.js';
import { FaDownload } from 'react-icons/fa';

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#F97316'];



const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const dashboardRef = useRef();

    useEffect(() => {
        getDashboardStats()
            .then(res => setStats(res))
            .catch(() => setStats(false));
    }, []);

    if (stats === false) return <p role="alert">Dashboard unavailable.</p>;

    const handleExportPDF = () => {
        const element = dashboardRef.current;
        const options = {
            margin: 0.5,
            filename: 'dashboard_report.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
        };
        html2pdf().set(options).from(element).save();
    };

    if (!stats) {
        return (
            <div className="p-6 flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <div className="text-lg text-gray-600">Loading dashboard...</div>
                </div>
            </div>
        );
    }

    const categoryData = stats.postsPerCategory.map(([category, count]) => ({
        name: category,
        value: count
    }));

    const authorData = stats.postsByAuthor.map(([author, count]) => ({
        author,
        count
    }));

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="flex flex-row justify-between items-center flex-wrap gap-5 mb-6">
                <button
                    onClick={handleExportPDF}
                    className="flex items-center rounded-pill gap-2 bg-primary text-white px-5 py-2 rounded-full shadow-md transition-all duration-200 text-sm font-medium"
                >
                    <FaDownload className="text-xs" /> Export as PDF
                </button>
                <h1 className="text-sm-center font-semibold text-gray-800 whitespace-nowrap">
                    Blog Analytics Dashboard
                </h1>
            </div>

            <div ref={dashboardRef} className="space-y-8">

                {/* Total Posts Card */}
                <div className="bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 rounded-2xl shadow-xl p-8 text-center text-black">
                    <h4 className="text-2xl font-semibold mb-3 opacity-90">Total Posts</h4>
                    <p className="text-7xl font-extrabold mb-2">{stats.totalPosts}</p>
                    <p className="text-indigo-100 text-lg">Published Articles</p>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Pie Chart */}
                    <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-shadow duration-300">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Posts Per Category</h2>
                        <div className="flex justify-center items-center">
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={categoryData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        outerRadius={100}
                                        dataKey="value"
                                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    >
                                        {categoryData.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value, name) => [value, 'Posts']}
                                        labelFormatter={(label) => `Category: ${label}`}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                    </div>

                    {/* Bar Chart */}
                    <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-shadow duration-300">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Posts by Author</h2>
                        <div className="flex justify-center items-center">
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={authorData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis
                                        dataKey="author"
                                        angle={-45}
                                        textAnchor="end"
                                        height={80}
                                        fontSize={12}
                                        stroke="#666"
                                    />
                                    <YAxis stroke="#666" fontSize={12} />
                                    <Tooltip
                                        formatter={(value, name) => [value, 'Posts']}
                                        labelFormatter={(label) => `Author: ${label}`}
                                        contentStyle={{
                                            backgroundColor: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px'
                                        }}
                                    />
                                    <Bar
                                        dataKey="count"
                                        fill="url(#barGradient)"
                                        radius={[8, 8, 0, 0]}
                                        stroke="#10B981"
                                        strokeWidth={1}
                                    />
                                    <defs>
                                        <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#34D399" />
                                            <stop offset="100%" stopColor="#10B981" />
                                        </linearGradient>
                                    </defs>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Stats Summary */}
                        <div className="mt-4 flex justify-center">
                            <div className="bg-gray-50 rounded-lg px-4 py-2">
                                <span className="text-sm text-gray-600">
                                    Total Authors: <span className="font-semibold text-gray-800">{authorData.length}</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/*/!* Additional Stats Row *!/*/}
                {/*<div className="grid grid-cols-1 sm:grid-cols-3 gap-6">*/}
                {/*    <div className="bg-white rounded-xl shadow-lg p-6 text-center border-l-4 border-blue-500">*/}
                {/*        <h3 className="text-lg font-semibold text-gray-700 mb-2">Categories</h3>*/}
                {/*        <p className="text-3xl font-bold text-blue-500">{categoryData.length}</p>*/}
                {/*    </div>*/}
                {/*    <div className="bg-white rounded-xl shadow-lg p-6 text-center border-l-4 border-green-500">*/}
                {/*        <h3 className="text-lg font-semibold text-gray-700 mb-2">Authors</h3>*/}
                {/*        <p className="text-3xl font-bold text-green-500">{authorData.length}</p>*/}
                {/*    </div>*/}
                {/*    <div className="bg-white rounded-xl shadow-lg p-6 text-center border-l-4 border-purple-500">*/}
                {/*        <h3 className="text-lg font-semibold text-gray-700 mb-2">Avg Posts/Author</h3>*/}
                {/*        <p className="text-3xl font-bold text-purple-500">*/}
                {/*            {authorData.length > 0 ? Math.round(stats.totalPosts / authorData.length) : 0}*/}
                {/*        </p>*/}
                {/*    </div>*/}
                {/*</div>*/}
            </div>
        </div>
    );
};

export default Dashboard;
