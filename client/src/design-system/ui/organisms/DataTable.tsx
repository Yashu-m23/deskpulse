import type { ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';

export interface DataTableColumn {
  key: string;
  header: string;
  width?: string;
}

export interface DataTableRow {
  id: string | number;
  [key: string]: ReactNode;
}

interface DataTableProps {
  title?: string;
  description?: string;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  onRowClick?: (row: DataTableRow) => void;
  renderCell?: (row: DataTableRow, column: DataTableColumn) => ReactNode;
}

export const DataTable = ({
  title,
  description,
  columns,
  rows,
  onRowClick,
  renderCell,
}: DataTableProps) => (
  <TableContainer title={title} description={description}>
    <Table>
      <TableHead>
        <TableRow>
          {columns.map(column => (
            <TableHeader
              key={column.key}
              style={column.width ? { width: column.width } : undefined}
            >
              {column.header}
            </TableHeader>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map(row => (
          <TableRow
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            style={onRowClick ? { cursor: 'pointer' } : undefined}
          >
            {columns.map(column => (
              <TableCell key={`${row.id}-${column.key}`}>
                {renderCell ? renderCell(row, column) : row[column.key]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);
