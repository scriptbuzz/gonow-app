import React, { useMemo, useState } from 'react';
import { startOfDay, endOfDay, isBefore, isAfter } from 'date-fns';
import { TaskCategory, Todo } from '../types';
import { CheckCircle, XCircle, Archive } from 'lucide-react';

type Props = {
  categories: TaskCategory[];
  todos: Todo[];
};

const Reporting: React.FC<Props> = ({ categories, todos }) => {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const start = startDate ? startOfDay(new Date(startDate)) : null;
  const end = endDate ? endOfDay(new Date(endDate)) : null;

  const { visited, notVisited, noAssignments } = useMemo(() => {
    // initialize counters
    const map = new Map<string, { assigned: number; completed: number }>();
    categories.forEach(c => map.set(c.id, { assigned: 0, completed: 0 }));

    // filter todos by date range
    const todosInRange = todos.filter(t => {
      if (start && isBefore(t.dueDate, start)) return false;
      if (end && isAfter(t.dueDate, end)) return false;
      return true;
    });

    todosInRange.forEach(t => {
      (t.destinations || []).forEach(d => {
        const entry = map.get(d.customerId);
        if (!entry) return; // unknown customer
        entry.assigned += 1;
        if (d.isCompleted) entry.completed += 1;
      });
    });

    const visited: TaskCategory[] = [];
    const notVisited: TaskCategory[] = [];
    const noAssignments: TaskCategory[] = [];

    categories.forEach(c => {
      const e = map.get(c.id) || { assigned: 0, completed: 0 };
      if (e.assigned === 0) noAssignments.push(c);
      else if (e.completed > 0) visited.push(c);
      else notVisited.push(c);
    });

    return { visited, notVisited, noAssignments };
  }, [categories, todos, startDate, endDate]);

  const downloadCSV = (filename: string, rows: TaskCategory[]) => {
    if (!rows || rows.length === 0) {
      alert('No rows to export');
      return;
    }

    const header = ['Name', 'Address', 'City', 'Region', 'ContactName', 'Phone1', 'Phone2', 'GeoLocation'];
    const csvRows = [header.join(',')];

    rows.forEach(c => {
      const vals = [c.name || '', c.address || '', c.city || '', c.region || '', c.contactName || '', c.phone1 || '', c.phone2 || '', c.geoLocation || ''];
      const escaped = vals.map(v => `"${String(v).replace(/"/g, '""')}"`);
      csvRows.push(escaped.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto w-full">
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold mb-3">Reporting</h2>

        <div className="flex flex-wrap gap-2 items-center mb-4">
          <label className="text-sm text-gray-600">Start</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200" />
          <label className="text-sm text-gray-600">End</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200" />
          <button onClick={() => { setStartDate(''); setEndDate(''); }} className="ml-2 text-sm px-3 py-1 rounded-lg border border-gray-200 bg-gray-50">Clear</button>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="p-3 bg-green-50 rounded-lg border border-green-100">
            <div className="text-sm text-green-600">Visited</div>
            <div className="text-2xl font-bold mt-2 text-green-700">{visited.length}</div>
          </div>

          <div className="p-3 bg-red-50 rounded-lg border border-red-100">
            <div className="text-sm text-red-600">Not Visited</div>
            <div className="text-2xl font-bold mt-2 text-red-700">{notVisited.length}</div>
          </div>

          <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
            <div className="text-sm text-amber-600">No Assignments</div>
            <div className="text-2xl font-bold mt-2 text-amber-700">{noAssignments.length}</div>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <section className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-start gap-4">
            <div className="w-full md:w-1/12 flex items-start">
              <div className="mt-1">
                <CheckCircle className="text-green-500" />
              </div>
            </div>
            <div className="w-full md:w-11/12">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Visited Customers</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-green-700 font-bold">{visited.length}</span>
                  <button onClick={() => downloadCSV('visited-customers.csv', visited)} className="text-xs px-2 py-1 rounded-lg border border-gray-200 bg-white">Export CSV</button>
                </div>
              </div>
              <div className="mt-3 divide-y">
                {visited.map(c => (
                  <div key={c.id} className="py-2 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.address} • {c.city}</div>
                    </div>
                    <div className="text-xs text-gray-400">{c.region}</div>
                  </div>
                ))}
                {visited.length === 0 && <div className="text-sm text-gray-500 mt-2">No visited customers in range.</div>}
              </div>
            </div>
          </section>

          <section className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-start gap-4">
            <div className="w-full md:w-1/12 flex items-start">
              <div className="mt-1">
                <XCircle className="text-red-500" />
              </div>
            </div>
            <div className="w-full md:w-11/12">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Not Visited (assigned but not completed)</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-700 font-bold">{notVisited.length}</span>
                  <button onClick={() => downloadCSV('not-visited-customers.csv', notVisited)} className="text-xs px-2 py-1 rounded-lg border border-gray-200 bg-white">Export CSV</button>
                </div>
              </div>
              <div className="mt-3 divide-y">
                {notVisited.map(c => (
                  <div key={c.id} className="py-2 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.address} • {c.city}</div>
                    </div>
                    <div className="text-xs text-gray-400">{c.region}</div>
                  </div>
                ))}
                {notVisited.length === 0 && <div className="text-sm text-gray-500 mt-2">No not-visited customers in range.</div>}
              </div>
            </div>
          </section>

          <section className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-start gap-4">
            <div className="w-full md:w-1/12 flex items-start">
              <div className="mt-1">
                <Archive className="text-amber-500" />
              </div>
            </div>
            <div className="w-full md:w-11/12">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">No Assignments</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-amber-700 font-bold">{noAssignments.length}</span>
                  <button onClick={() => downloadCSV('no-assignments-customers.csv', noAssignments)} className="text-xs px-2 py-1 rounded-lg border border-gray-200 bg-white">Export CSV</button>
                </div>
              </div>
              <div className="mt-3 divide-y">
                {noAssignments.map(c => (
                  <div key={c.id} className="py-2 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.address} • {c.city}</div>
                    </div>
                    <div className="text-xs text-gray-400">{c.region}</div>
                  </div>
                ))}
                {noAssignments.length === 0 && <div className="text-sm text-gray-500 mt-2">All customers have assignments in the selected range.</div>}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Reporting;
