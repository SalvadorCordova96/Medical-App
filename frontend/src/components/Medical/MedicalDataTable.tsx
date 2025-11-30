/**
 * Tabla editable tipo Excel para citas médicas
 * Con edición inline, filtros, ordenamiento, y export/import
 */

import React, { useState, useMemo, useRef } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    flexRender,
    ColumnDef,
    SortingState,
    ColumnFiltersState,
} from '@tanstack/react-table';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../UI/Table';
import Button from '../UI/Button';
import Input from '../UI/Input';
import {
    Plus,
    Download,
    Upload,
    Trash2,
    Save,
    X,
    ChevronLeft,
    ChevronRight,
    Search,
    Filter
} from 'lucide-react';
import { Appointment, ESTADOS_VALIDOS } from '../../types/medical';
import { useMedical } from '../../hooks/useMedical';
import { cn } from '../../lib/utils';

interface EditableCell {
    rowId: number;
    columnId: string;
    value: any;
}

export const MedicalDataTable: React.FC = () => {
    const {
        appointments,
        total,
        isLoading,
        createAppointment,
        updateAppointment,
        deleteAppointment,
        exportToExcel,
        importFromExcel,
        loadAppointments
    } = useMedical();

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [editingCell, setEditingCell] = useState<EditableCell | null>(null);
    const [showNewRow, setShowNewRow] = useState(false);
    const [newAppointment, setNewAppointment] = useState<Partial<Appointment>>({
        estado: 'Programada',
        monto: 0
    });
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Definir columnas
    const columns = useMemo<ColumnDef<Appointment>[]>(
        () => [
            {
                accessorKey: 'fecha',
                header: 'Fecha',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'fecha';
                    return isEditing ? (
                        <Input
                            type="date"
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'fecha', e.target.value)}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'fecha', getValue())}>
                            {getValue() as string}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'hora',
                header: 'Hora',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'hora';
                    return isEditing ? (
                        <Input
                            type="time"
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'hora', e.target.value)}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'hora', getValue())}>
                            {getValue() as string || '-'}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'paciente',
                header: 'Paciente',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'paciente';
                    return isEditing ? (
                        <Input
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'paciente', e.target.value)}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'paciente', getValue())}>
                            {getValue() as string}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'profesional',
                header: 'Profesional',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'profesional';
                    return isEditing ? (
                        <Input
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'profesional', e.target.value)}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'profesional', getValue())}>
                            {getValue() as string}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'motivo',
                header: 'Motivo',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'motivo';
                    return isEditing ? (
                        <Input
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'motivo', e.target.value)}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'motivo', getValue())} className="truncate max-w-xs">
                            {getValue() as string}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'monto',
                header: 'Monto',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'monto';
                    return isEditing ? (
                        <Input
                            type="number"
                            defaultValue={getValue() as number}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'monto', parseFloat(e.target.value))}
                            autoFocus
                            className="w-full"
                        />
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'monto', getValue())}>
                            ${typeof getValue() === 'number' ? (getValue() as number).toFixed(2) : '0.00'}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'estado',
                header: 'Estado',
                cell: ({ row, getValue }) => {
                    const isEditing = editingCell?.rowId === row.original.id && editingCell?.columnId === 'estado';
                    return isEditing ? (
                        <select
                            defaultValue={getValue() as string}
                            onBlur={(e) => handleCellEdit(row.original.id!, 'estado', e.target.value)}
                            autoFocus
                            className="w-full p-2 border rounded"
                        >
                            {ESTADOS_VALIDOS.map(estado => (
                                <option key={estado} value={estado}>{estado}</option>
                            ))}
                        </select>
                    ) : (
                        <div onClick={() => startEdit(row.original.id!, 'estado', getValue())}>
                            <span className={cn(
                                "px-2 py-1 rounded text-xs",
                                getValue() === 'Completada' && "bg-green-100 text-green-800",
                                getValue() === 'Programada' && "bg-blue-100 text-blue-800",
                                getValue() === 'Cancelada' && "bg-red-100 text-red-800"
                            )}>
                                {getValue() as string}
                            </span>
                        </div>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(row.original.id!)}
                        className="text-red-600 hover:text-red-800"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                ),
            },
        ],
        [editingCell]
    );

    const table = useReactTable({
        data: appointments,
        columns,
        state: {
            sorting,
            columnFilters,
        },
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    const startEdit = (rowId: number, columnId: string, value: any) => {
        setEditingCell({ rowId, columnId, value });
    };

    const handleCellEdit = async (rowId: number, columnId: string, value: any) => {
        setEditingCell(null);

        if (value !== editingCell?.value) {
            try {
                await updateAppointment(rowId, { [columnId]: value });
            } catch (error) {
                console.error('Error updating:', error);
            }
        }
    };

    const handleDelete = async (id: number) => {
        if (confirm('¿Estás seguro de eliminar esta cita?')) {
            try {
                await deleteAppointment(id);
            } catch (error) {
                console.error('Error deleting:', error);
            }
        }
    };

    const handleCreateNew = async () => {
        if (!newAppointment.fecha || !newAppointment.paciente || !newAppointment.profesional || !newAppointment.motivo) {
            alert('Por favor completa los campos requeridos');
            return;
        }

        try {
            await createAppointment(newAppointment as Omit<Appointment, 'id' | 'created_at'>);
            setShowNewRow(false);
            setNewAppointment({ estado: 'Programada', monto: 0 });
        } catch (error) {
            console.error('Error creating:', error);
        }
    };

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            await importFromExcel(file);
        }
    };

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    <Button onClick={() => setShowNewRow(true)} variant="primary">
                        <Plus className="w-4 h-4 mr-2" />
                        Nueva Cita
                    </Button>
                    <Button onClick={exportToExcel} variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Exportar Excel
                    </Button>
                    <Button onClick={() => fileInputRef.current?.click()} variant="outline">
                        <Upload className="w-4 h-4 mr-2" />
                        Importar Excel
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleImport}
                        className="hidden"
                    />
                </div>
                <div className="text-sm text-gray-600">
                    Total: {total} citas
                </div>
            </div>

            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map(headerGroup => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map(header => (
                                    <TableHead
                                        key={header.id}
                                        onClick={header.column.getToggleSortingHandler()}
                                        className="cursor-pointer hover:bg-gray-50"
                                    >
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                        {{
                                            asc: ' 🔼',
                                            desc: ' 🔽',
                                        }[header.column.getIsSorted() as string] ?? null}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {showNewRow && (
                            <TableRow className="bg-blue-50">
                                <TableCell><Input type="date" onChange={(e) => setNewAppointment(prev => ({ ...prev, fecha: e.target.value }))} /></TableCell>
                                <TableCell><Input type="time" onChange={(e) => setNewAppointment(prev => ({ ...prev, hora: e.target.value }))} /></TableCell>
                                <TableCell><Input placeholder="Paciente" onChange={(e) => setNewAppointment(prev => ({ ...prev, paciente: e.target.value }))} /></TableCell>
                                <TableCell><Input placeholder="Profesional" onChange={(e) => setNewAppointment(prev => ({ ...prev, profesional: e.target.value }))} /></TableCell>
                                <TableCell><Input placeholder="Motivo" onChange={(e) => setNewAppointment(prev => ({ ...prev, motivo: e.target.value }))} /></TableCell>
                                <TableCell><Input type="number" placeholder="0.00" onChange={(e) => setNewAppointment(prev => ({ ...prev, monto: parseFloat(e.target.value) || 0 }))} /></TableCell>
                                <TableCell>
                                    <select onChange={(e) => setNewAppointment(prev => ({ ...prev, estado: e.target.value }))} className="w-full p-2 border rounded">
                                        {ESTADOS_VALIDOS.map(estado => (
                                            <option key={estado} value={estado}>{estado}</option>
                                        ))}
                                    </select>
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-1">
                                        <Button size="sm" onClick={handleCreateNew}><Save className="w-4 h-4" /></Button>
                                        <Button size="sm" variant="ghost" onClick={() => setShowNewRow(false)}><X className="w-4 h-4" /></Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                        {table.getRowModel().rows.map(row => (
                            <TableRow key={row.id} className="hover:bg-gray-50">
                                {row.getVisibleCells().map(cell => (
                                    <TableCell key={cell.id}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                    Mostrando {table.getRowModel().rows.length} de {total} citas
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
};
