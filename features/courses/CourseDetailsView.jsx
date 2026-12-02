"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Users, ShoppingBag, Coins, IndianRupee } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import DataTable from "@/components/common/DataTable";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import { COURSES, STUDENTS } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/utils/formatters";

export default function CourseDetailsView({ courseId }) {
  const course = COURSES.find((c) => c.id === courseId);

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

  const enrolledStudents = STUDENTS.filter((s) =>
    s.enrolledCourses.includes(course.title)
  );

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

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col md:flex-row gap-6">
        <div className="relative w-full md:w-64 h-40 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
          <Image
            src={course.thumbnail}
            alt={course.title}
            fill
            className="object-cover"
          />
        </div>
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={course.status} />
            <span className="text-xs font-medium text-slate-500">
              Duration: {course.duration}
            </span>
            <span className="text-xs font-medium text-slate-500">
              • Price: {formatCurrency(course.price)}
            </span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {course.fullDescription}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Students"
          value={course.enrolledCount}
          icon={Users}
          accent="violet"
        />
        <StatCard
          label="Total Purchases"
          value={course.purchasesCount}
          icon={ShoppingBag}
          accent="blue"
        />
        <StatCard
          label="Revenue Overview"
          value={formatCurrency(course.revenue)}
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          label="Course Reward Points"
          value={`${course.rewardPoints} pts`}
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
              render: (row) => `${row.attendancePercentage}%`,
            },
            {
              key: "status",
              header: "Status",
              render: (row) => <StatusBadge status={row.status} />,
            },
          ]}
          data={enrolledStudents}
          emptyTitle="No students enrolled in this sample view"
          emptyDescription="Enrolled student records for this course will appear here."
        />
      </div>
    </div>
  );
}
