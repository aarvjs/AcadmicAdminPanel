"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Users, ShoppingBag, Coins, IndianRupee } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import DataTable from "@/components/common/DataTable";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import {
  fetchCollection,
  fetchCourseById,
} from "@/lib/services/adminFirestoreService";
import { formatCurrency, formatDate } from "@/utils/formatters";

export default function CourseDetailsView({ courseId }) {
  const [course, setCourse] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [courseDoc, allStudents] = await Promise.all([
          fetchCourseById(courseId),
          fetchCollection("students"),
        ]);
        if (!active) return;
        setCourse(courseDoc);
        if (courseDoc) {
          setEnrolledStudents(
            allStudents.filter(
              (s) =>
                Array.isArray(s.enrolledCourses) &&
                s.enrolledCourses.includes(courseDoc.title)
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [courseId]);

  if (loading) {
    return (
      <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
    );
  }

  if (!course) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Course not found
        </p>
        <Link href="/courses">
          <Button variant="secondary">Back to Courses</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={course.title}
        subtitle="Course overview, revenue metrics, reward allocation, and enrolled students."
        actions={
          <Link href="/courses">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Courses
            </Button>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={course.status || "Active"} />
          <span className="text-xs font-medium text-slate-500">
            Duration: {course.duration}
          </span>
          <span className="text-xs font-medium text-slate-500">
            • Price: {formatCurrency(course.price)}
          </span>
          <span className="text-xs font-medium text-violet-700">
            • Purchase Reward: {course.purchaseRewardPoints || 0} pts
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          {course.fullDescription}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Students"
          value={course.enrolledCount || 0}
          icon={Users}
          accent="violet"
        />
        <StatCard
          label="Total Purchases"
          value={course.purchasesCount || 0}
          icon={ShoppingBag}
          accent="blue"
        />
        <StatCard
          label="Revenue Overview"
          value={formatCurrency(course.revenue || 0)}
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          label="Required Points"
          value={`${course.requiredPoints || course.rewardPoints || 0} pts`}
          icon={Coins}
          accent="amber"
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Enrolled Students
        </h2>
        <DataTable
          columns={[
            {
              key: "name",
              header: "Student",
              render: (row) => (
                <Link
                  href={`/students/${row.id}`}
                  className="flex items-center gap-3 hover:text-violet-700"
                >
                  <Avatar name={row.name} size="sm" />
                  <div>
                    <p className="font-medium text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.email}</p>
                  </div>
                </Link>
              ),
            },
            {
              key: "registrationDate",
              header: "Registered",
              render: (row) => formatDate(row.registrationDate),
            },
            {
              key: "attendancePercentage",
              header: "Attendance",
              render: (row) => `${row.attendancePercentage || 0}%`,
            },
            {
              key: "status",
              header: "Status",
              render: (row) => <StatusBadge status={row.status || "Active"} />,
            },
          ]}
          data={enrolledStudents}
          emptyTitle="No students enrolled yet"
          emptyDescription="Enrolled student records for this course will appear here."
        />
      </div>
    </div>
  );
}
