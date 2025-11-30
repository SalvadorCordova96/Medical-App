import React, { useState, useEffect } from 'react';
import { dashboardService, DashboardOrganicData } from '../../services/dashboardService';
import { Card } from '../UI/Card';
import { Activity, Brain, Heart, Wind, Zap, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

const MedicalInsightsPanel: React.FC = () => {
    const [data, setData] = useState<DashboardOrganicData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const organicData = await dashboardService.getOrganicDashboard();
                setData(organicData);
            } catch (err) {
                console.error('Error fetching dashboard data:', err);
                setError('Error al cargar el dashboard médico.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    if (loading && !data) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4 text-red-500 bg-red-50 rounded-lg border border-red-200">
                <AlertTriangle className="w-6 h-6 mb-2" />
                {error}
            </div>
        );
    }

    if (!data) return null;

    const { organic_system, organic_insights, dashboard_narrative } = data;

    return (
        <div className="space-y-6 p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
            {/* Header Narrative */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {dashboard_narrative.title}
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-300">
                    {dashboard_narrative.main_message}
                </p>
                <div className="mt-2 flex items-center space-x-2">
                    <span className={cn(
                        "px-3 py-1 rounded-full text-sm font-medium",
                        organic_insights.system_emotion === 'calm' ? "bg-green-100 text-green-800" :
                            organic_insights.system_emotion === 'focused' ? "bg-blue-100 text-blue-800" :
                                "bg-red-100 text-red-800"
                    )}>
                        Estado: {organic_insights.system_emotion.toUpperCase()}
                    </span>
                </div>
            </div>

            {/* Organ Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Heart */}
                <OrganCard
                    icon={<Heart className="w-8 h-8 text-red-500" />}
                    title="Corazón Central"
                    organ={organic_system.corazon_central}
                />

                {/* Lungs */}
                <OrganCard
                    icon={<Wind className="w-8 h-8 text-blue-500" />}
                    title="Sistema Respiratorio"
                    organ={organic_system.pulmones}
                />

                {/* Brain */}
                <OrganCard
                    icon={<Brain className="w-8 h-8 text-purple-500" />}
                    title="Cerebro Analítico"
                    organ={organic_system.cerebro}
                />

                {/* Nervous System */}
                <OrganCard
                    icon={<Activity className="w-8 h-8 text-yellow-500" />}
                    title="Sistema Nervioso"
                    organ={organic_system.sistema_nervioso}
                />
            </div>

            {/* Insights & Predictions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <Card className="p-6">
                    <h3 className="text-xl font-semibold mb-4 flex items-center">
                        <Zap className="w-5 h-5 mr-2 text-yellow-500" />
                        Predicciones del Sistema
                    </h3>
                    <div className="space-y-4">
                        {organic_insights.predicted_events.map((event, idx) => (
                            <div key={idx} className="flex items-start p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
                                <div className={cn(
                                    "w-2 h-2 mt-2 rounded-full mr-3",
                                    event.urgency === 'warning' ? "bg-orange-500" : "bg-blue-500"
                                )} />
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">{event.type}</p>
                                    <p className="text-sm text-gray-500">{event.message}</p>
                                </div>
                            </div>
                        ))}
                        {organic_insights.predicted_events.length === 0 && (
                            <p className="text-gray-500 italic">No hay predicciones críticas por el momento.</p>
                        )}
                    </div>
                </Card>

                <Card className="p-6">
                    <h3 className="text-xl font-semibold mb-4 flex items-center">
                        <Activity className="w-5 h-5 mr-2 text-green-500" />
                        Sugerencias de Optimización
                    </h3>
                    <div className="space-y-4">
                        {organic_insights.optimization_suggestions.map((suggestion, idx) => (
                            <div key={idx} className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800">
                                <p className="font-medium text-green-800 dark:text-green-300">{suggestion.type}</p>
                                <p className="text-sm text-green-700 dark:text-green-400">{suggestion.message}</p>
                            </div>
                        ))}
                        {organic_insights.optimization_suggestions.length === 0 && (
                            <p className="text-gray-500 italic">El sistema opera en parámetros óptimos.</p>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};

const OrganCard: React.FC<{ icon: React.ReactNode, title: string, organ: any }> = ({ icon, title, organ }) => {
    if (!organ) return null;

    return (
        <Card className="p-6 hover:shadow-lg transition-shadow duration-300 border-t-4 border-t-transparent hover:border-t-blue-500">
            <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-full">
                    {icon}
                </div>
                <div className={cn(
                    "px-2 py-1 rounded text-xs font-bold uppercase",
                    organ.health === 'excellent' ? "bg-green-100 text-green-700" :
                        organ.health === 'good' ? "bg-blue-100 text-blue-700" :
                            "bg-red-100 text-red-700"
                )}>
                    {organ.health}
                </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{title}</h3>
            <div className="space-y-3 mt-4">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Capacidad</span>
                    <span className="font-medium">{organ.capacity.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${organ.capacity}%` }}
                    />
                </div>
                <div className="flex justify-between text-sm mt-2">
                    <span className="text-gray-500">Actividad</span>
                    <span className="font-medium">{(organ.activity_level * 100).toFixed(0)}%</span>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    {organ.metrics.slice(0, 2).map((metric: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>{metric.name}</span>
                            <span className={cn(
                                metric.trend === 'rising' ? "text-green-500" :
                                    metric.trend === 'falling' ? "text-red-500" : "text-gray-500"
                            )}>
                                {metric.current_value} {metric.unit}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
};

export default MedicalInsightsPanel;
