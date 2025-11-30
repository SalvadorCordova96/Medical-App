/**
 * Dashboard de visualización de datos médicos
 * Con gráficas y KPIs usando Recharts
 */

import React, { useState, useEffect } from 'react';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import { Card, CardHeader, CardContent } from '../UI/Card';
import Button from '../UI/Button';
import Input from '../UI/Input';
import { Calendar, DollarSign, Users, TrendingUp, Filter } from 'lucide-react';
import { useMedical } from '../../hooks/useMedical';
import { cn } from '../../lib/utils';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string;
    className?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, className }) => (
    <Card className={cn("p-6", className)}>
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-gray-600">{title}</p>
                <h3 className="text-2xl font-bold mt-2">{value}</h3>
                {trend && (
                    <p className="text-sm text-green-600 mt-1 flex items-center">
                        <TrendingUp className="w-4 h-4 mr-1" />
                        {trend}
                    </p>
                )}
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
                {icon}
            </div>
        </div>
    </Card>
);

export const MedicalDashboard: React.FC = () => {
    const { stats, loadStats, isLoading } = useMedical();
    const [dateRange, setDateRange] = useState({
        start: '',
        end: ''
    });
    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        loadStats();
    }, []);

    const handleApplyFilters = () => {
        if (dateRange.start && dateRange.end) {
            loadStats({
                fecha_inicio: dateRange.start,
                fecha_fin: dateRange.end
            });
        } else {
            loadStats();
        }
    };

    if (isLoading || !stats) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Cargando estadísticas...</div>
            </div>
        );
    }

    // Preparar datos para gráficas
    const revenueData = stats.trend_data.map(item => ({
        periodo: item.periodo,
        ingresos: Number(item.total_ingresos),
        citas: item.total_citas
    })).reverse();

    const professionalData = stats.by_professional.slice(0, 5).map(item => ({
        name: item.profesional,
        ingresos: Number(item.total_ingresos),
        citas: item.total_citas
    }));

    const statusData = stats.by_status.map(item => ({
        name: item.estado,
        value: item.cantidad
    }));

    return (
        <div className="space-y-6">
            {/* Filtros */}
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Dashboard Médico</h2>
                <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <Filter className="w-4 h-4 mr-2" />
                    Filtros
                </Button>
            </div>

            {showFilters && (
                <Card className="p-4">
                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <label className="block text-sm font-medium mb-2">Fecha Inicio</label>
                            <Input
                                type="date"
                                value={dateRange.start}
                                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium mb-2">Fecha Fin</label>
                            <Input
                                type="date"
                                value={dateRange.end}
                                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                            />
                        </div>
                        <Button onClick={handleApplyFilters}>
                            Aplicar
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setDateRange({ start: '', end: '' });
                                loadStats();
                            }}
                        >
                            Limpiar
                        </Button>
                    </div>
                </Card>
            )}

            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Total Citas"
                    value={stats.total_appointments}
                    icon={<Calendar className="w-6 h-6 text-blue-600" />}
                />
                <StatCard
                    title="Ingresos Totales"
                    value={`$${Number(stats.total_revenue).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                    icon={<DollarSign className="w-6 h-6 text-green-600" />}
                />
                <StatCard
                    title="Ingreso Promedio"
                    value={`$${Number(stats.avg_revenue).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                    icon={<TrendingUp className="w-6 h-6 text-purple-600" />}
                />
                <StatCard
                    title="Profesionales"
                    value={stats.by_professional.length}
                    icon={<Users className="w-6 h-6 text-orange-600" />}
                />
            </div>

            {/* Gráficas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tendencia de Ingresos */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold">Tendencia de Ingresos</h3>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={revenueData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="periodo" />
                                <YAxis />
                                <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="ingresos"
                                    stroke="#8884d8"
                                    strokeWidth={2}
                                    name="Ingresos"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Citas por Mes */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold">Citas por Mes</h3>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={revenueData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="periodo" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="citas" fill="#82ca9d" name="Citas" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Ingresos por Profesional */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold">Top 5 Profesionales (Ingresos)</h3>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={professionalData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis dataKey="name" type="category" width={100} />
                                <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                                <Bar dataKey="ingresos" fill="#8884d8" name="Ingresos" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Distribución por Estado */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold">Distribución por Estado</h3>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Tabla de Profesionales */}
            <Card>
                <CardHeader>
                    <h3 className="text-lg font-semibold">Resumen por Profesional</h3>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b">
                                    <th className="text-left p-2">Profesional</th>
                                    <th className="text-right p-2">Citas</th>
                                    <th className="text-right p-2">Ingresos</th>
                                    <th className="text-right p-2">Promedio</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.by_professional.map((prof, idx) => (
                                    <tr key={idx} className="border-b hover:bg-gray-50">
                                        <td className="p-2">{prof.profesional}</td>
                                        <td className="text-right p-2">{prof.total_citas}</td>
                                        <td className="text-right p-2">
                                            ${Number(prof.total_ingresos).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="text-right p-2">
                                            ${Number(prof.promedio_ingreso).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
