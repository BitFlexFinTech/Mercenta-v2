'use client'

import { useState } from 'react'

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox, Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

type DataTableProps<T> = {
  columns: ColumnDef<T, unknown>[]
  data: T[]

  /** Shown when the data set is genuinely empty — never replaced by seed data. */
  emptyTitle: string
  emptyHint?: string
  searchPlaceholder?: string
  testId?: string
}

/**
 * The ONE table used by every portal list. Built on the same library and idioms as
 * the showcase's datatable-transaction block, but generic, so PO / shipments /
 * chargebacks / catalog / brands cannot drift apart.
 */
export function DataTable<T>({ columns, data, emptyTitle, emptyHint, searchPlaceholder, testId }: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [filter, setFilter] = useState('')

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } }
  })

  const rows = table.getRowModel().rows

  return (
    <div className='flex flex-col gap-3' data-testid={testId}>
      <div className='relative max-w-xs'>
        <Search className='text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 size-4' />
        <Input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder={searchPlaceholder ?? 'Search…'}
          className='ps-8'
          aria-label='Search this table'
        />
      </div>

      {rows.length === 0 ? (
        <div className='flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-10 text-center'>
          <Inbox className='text-muted-foreground size-8' />
          <p className='text-sm font-semibold' data-testid='table-empty-title'>
            {emptyTitle}
          </p>
          {emptyHint && <p className='text-muted-foreground max-w-md text-sm'>{emptyHint}</p>}
        </div>
      ) : (
        <>
          <div className='overflow-hidden rounded-lg border'>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map(group => (
                  <TableRow key={group.id}>
                    {group.headers.map(header => {
                      const sortable = header.column.getCanSort()

                      return (
                        <TableHead key={header.id}>
                          {sortable ? (
                            <button
                              type='button'
                              onClick={header.column.getToggleSortingHandler()}
                              className='inline-flex items-center gap-1 font-medium'
                            >
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {header.column.getIsSorted() === 'asc' && <ArrowUp className='size-3' />}
                              {header.column.getIsSorted() === 'desc' && <ArrowDown className='size-3' />}
                            </button>
                          ) : (
                            flexRender(header.column.columnDef.header, header.getContext())
                          )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map(row => (
                  <TableRow key={row.id} data-testid='table-row'>
                    {row.getVisibleCells().map(cell => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className='flex items-center justify-between'>
            <p className='text-muted-foreground text-xs'>
              {table.getFilteredRowModel().rows.length} of {data.length} rows
            </p>
            <div className='flex gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className='size-4' /> Previous
              </Button>
              <Button variant='outline' size='sm' onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                Next <ChevronRight className='size-4' />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}