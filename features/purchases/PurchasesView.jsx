"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Eye, RotateCcw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Input from "@/components/common/Input";
import { COURSES, PURCHASES } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/utils/formatters";

export default function PurchasesView() {
  const [searchStudent, setSearchStudent] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return PURCHASES.filter((p) => {
      const matchesStudent =
        !q ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      const matchesCourse =
        courseFilter === "All" || p.courseName === courseFilter;
      const matchesPayment =
        paymentFilter === "All" || p.paymentStatus === paymentFilter;
      const matchesFrom = !dateFrom || p.purchaseDate >= dateFrom;
      const matchesTo = !dateTo || p.purchaseDate <= dateTo;
      return (
        matchesStudent &&
        matchesCourse &&
        matchesPayment &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [searchStudent, courseFilter, paymentFilter, dateFrom, dateTo]);

  const resetFilters = () => {
    setSearchStudent("");
    setCourseFilter("All");
    setPaymentFilter("All");
    setDateFrom("");
    setDateTo("");
  };

  const columns = [
    {
      key: "id",
      header: "Order ID",
      render: (r) => (
        <Link
          href={`/purchases/${r.id}`}
          className="font-mono text-xs font-semibold text-violet-700 hover:underline"
        >
          {r.id}
        </Link>
      ),
    },
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.studentName}</p>
          <p className="text-xs text-slate-500">{r.studentEmail}</p>
        </div>
      ),
    },
    { key: "courseName", header: "Course" },
    {
      key: "purchaseDate",
      header: "Purchase Date",
      render: (r) => formatDate(r.purchaseDate),
    },
    {
      key: "price",
      header: "Price",
      render: (r) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(r.price)}
        </span>
      ),
    },
    {
      key: "paymentStatus",
      header: "Payment Status",
      render: (r) => <StatusBadge status={r.paymentStatus} />,
    },
    {
      key: "enrollmentStatus",
      header: "Enrollment Status",
      render: (r) => <StatusBadge status={r.enrollmentStatus} />,
    },
    {
      key: "actions",
      header: "Details",
      align: "right",
      render: (r) => (
        <Link
          href={`/purchases/${r.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Purchases"
        subtitle="Track student course payments, order statuses, and enrollment confirmations."
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Input
            placeholder="Filter by student or order ID..."
            icon={Search}
            value={searchStudent}
            onChange={(e) => setSearchStudent(e.target.value)}
          />
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter by course"
          >
            <option value="All">All Courses</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter by payment status"
          >
            <option value="All">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-700"
              aria-label="Purchase date from"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-700"
              aria-label="Purchase date to"
            />
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{filtered.length}</strong> purchase records
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-violet-600 hover:underline font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset filters
          </button>
        </div>
      </div>

      <DataTable columns={columns} data={filtered} />
    </div>
  );
}
