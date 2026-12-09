"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Eye, RotateCcw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  approvePendingCoursePurchaseViaAdmin,
  fetchCollection,
} from "@/lib/services/adminFirestoreService";
import { formatCurrency, formatDate } from "@/utils/formatters";

export default function PurchasesView() {
  const [purchases, setPurchases] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvingId, setApprovingId] = useState("");

  const [searchStudent, setSearchStudent] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [purchaseRows, courseRows] = await Promise.all([
          fetchCollection("coursePurchases"),
          fetchCollection("courses"),
        ]);
        if (!active) return;
        setPurchases(purchaseRows);
        setCourses(courseRows);
      } catch (err) {
        if (active) setError(err?.message || "Failed to load purchases.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return purchases.filter((p) => {
      const matchesStudent =
        !q ||
        (p.studentName || "").toLowerCase().includes(q) ||
        (p.studentEmail || "").toLowerCase().includes(q) ||
        (p.id || "").toLowerCase().includes(q);
      const matchesCourse =
        courseFilter === "All" || p.courseName === courseFilter;
      const matchesPayment =
        paymentFilter === "All" || p.paymentStatus === paymentFilter;
      const pDate = p.purchaseDate || "";
      const matchesFrom = !dateFrom || pDate >= dateFrom;
      const matchesTo = !dateTo || pDate <= dateTo;
      return (
        matchesStudent &&
        matchesCourse &&
        matchesPayment &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [purchases, searchStudent, courseFilter, paymentFilter, dateFrom, dateTo]);

  const resetFilters = () => {
    setSearchStudent("");
    setCourseFilter("All");
    setPaymentFilter("All");
    setDateFrom("");
    setDateTo("");
  };

  const handleApprovePurchase = async (purchase) => {
    try {
      setError("");
      setApprovingId(purchase.id);
      await approvePendingCoursePurchaseViaAdmin(purchase.id);
      setPurchases((prev) =>
        prev.map((p) =>
          p.id === purchase.id
            ? { ...p, paymentStatus: "Paid", enrollmentStatus: "Enrolled" }
            : p
        )
      );
    } catch (err) {
      setError(err?.message || "Failed to approve course purchase.");
    } finally {
      setApprovingId("");
    }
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
    { key: "paymentMethod", header: "Method" },
    {
      key: "pointsUsed",
      header: "Points Used",
      render: (r) => `${r.pointsUsed || 0} pts`,
    },
    {
      key: "amountPaid",
      header: "Amount Paid",
      render: (r) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(r.amountPaid ?? r.price ?? 0)}
        </span>
      ),
    },
    {
      key: "purchaseDate",
      header: "Date",
      render: (r) => formatDate(r.purchaseDate),
    },
    {
      key: "paymentStatus",
      header: "Status",
      render: (r) => <StatusBadge status={r.paymentStatus || "Paid"} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-2">
          {r.enrollmentStatus === "Pending" && (
            <Button
              size="sm"
              onClick={() => handleApprovePurchase(r)}
              disabled={approvingId === r.id}
            >
              {approvingId === r.id ? "Approving..." : "Approve & Enroll"}
            </Button>
          )}
          <Link
            href={`/purchases/${r.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
          >
            <Eye className="w-3.5 h-3.5" />
            View
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Purchases"
        subtitle="Track student course payments, points used, and enrollment confirmations."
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
            {courses.map((c) => (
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

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        error={error}
      />
    </div>
  );
}
