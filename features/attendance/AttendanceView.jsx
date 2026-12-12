"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileBarChart2,
  GraduationCap,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Users,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import {
  DEFAULT_ACADEMY_PROGRAMS,
  computeAttendanceRewardPoints,
  fetchCollection,
  fetchProgramsConfig,
  fetchSettingsBundle,
  resolveSemesterAttendanceRule,
  saveAttendanceRules,
  saveStudentSemesterAttendance,
} from "@/lib/services/adminFirestoreService";

function normalizeProgramBase(programName) {
  const val = String(programName || "").trim();
  if (!val) return "3-Year Program";
  if (val.toLowerCase().startsWith("2-year")) return "2-Year Program";
  if (val.toLowerCase().startsWith("3-year")) return "3-Year Program";
  const parenIdx = val.indexOf(" (");
  return parenIdx > 0 ? val.slice(0, parenIdx).trim() : val;
}

function toTierFormItems(tiers) {
  return (tiers || []).map((t, idx) => ({
    id: t.id || `tier-${idx + 1}-${Date.now()}`,
    minPercent: String(t.minPercent ?? ""),
    points: String(t.points ?? ""),
  }));
}

export default function AttendanceView() {
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState(DEFAULT_ACADEMY_PROGRAMS);
  const [records, setRecords] = useState([]);
  const [rulesDoc, setRulesDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingRules, setSavingRules] = useState(false);
  const [savingRowId, setSavingRowId] = useState("");
  const [savingBulk, setSavingBulk] = useState(false);

  const [selectedProgram, setSelectedProgram] = useState("All");
  const [selectedSemester, setSelectedSemester] = useState("Semester 1");
  const [search, setSearch] = useState("");
  const [draftPercentages, setDraftPercentages] = useState({});

  const [ruleForm, setRuleForm] = useState({
    enabled: true,
    tiers: [
      { id: "tier-1", minPercent: "90", points: "10" },
      { id: "tier-2", minPercent: "80", points: "5" },
    ],
  });

  async function loadAttendanceData() {
    try {
      const [studentRows, attendanceRows, bundle, programRows] =
        await Promise.all([
          fetchCollection("students"),
          fetchCollection("attendance"),
          fetchSettingsBundle(),
          fetchProgramsConfig(),
        ]);
      setStudents(studentRows);
      setRecords(attendanceRows);
      setPrograms(programRows || DEFAULT_ACADEMY_PROGRAMS);
      setRulesDoc(bundle?.attendanceRules || null);
      const resolved = resolveSemesterAttendanceRule(
        bundle?.attendanceRules || null,
        selectedSemester
      );
      setRuleForm({
        enabled: resolved.enabled,
        tiers: toTierFormItems(resolved.tiers),
      });
    } catch (err) {
      setError(err?.message || "Failed to load attendance data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendanceData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync dynamic tier list whenever admin switches Semester
  useEffect(() => {
    if (!rulesDoc && loading) return;
    const resolved = resolveSemesterAttendanceRule(rulesDoc, selectedSemester);
    setRuleForm({
      enabled: resolved.enabled,
      tiers: toTierFormItems(resolved.tiers),
    });
  }, [selectedSemester, rulesDoc, loading]);

  const programOptions = useMemo(() => {
    const set = new Set(
      programs.filter((p) => p.status !== "Inactive").map((p) => p.name)
    );
    students.forEach((s) => {
      if (s.program) set.add(normalizeProgramBase(s.program));
    });
    return Array.from(set);
  }, [programs, students]);

  const semesterOptions = useMemo(() => {
    if (selectedProgram !== "All") {
      const matched = programs.find(
        (p) => normalizeProgramBase(p.name) === selectedProgram
      );
      if (
        matched &&
        Array.isArray(matched.semesters) &&
        matched.semesters.length > 0
      ) {
        return matched.semesters;
      }
    }
    const semSet = new Set();
    programs.forEach((p) => {
      (p.semesters || []).forEach((s) => semSet.add(s));
    });
    return semSet.size > 0
      ? Array.from(semSet)
      : ["Semester 1", "Semester 2", "Semester 3", "Semester 4"];
  }, [programs, selectedProgram]);

  useEffect(() => {
    if (!semesterOptions.includes(selectedSemester)) {
      setSelectedSemester(semesterOptions[0]);
    }
  }, [semesterOptions, selectedSemester]);

  const activeRule = useMemo(
    () => ({
      enabled: ruleForm.enabled,
      tiers: ruleForm.tiers
        .map((t, idx) => ({
          id: t.id || `tier-${idx + 1}`,
          minPercent: Math.max(0, Math.min(100, Number(t.minPercent) || 0)),
          points: Math.max(0, Number(t.points) || 0),
        }))
        .sort((a, b) => b.minPercent - a.minPercent),
    }),
    [ruleForm]
  );

  const highestRuleTier = activeRule.tiers[0] || { minPercent: 90, points: 10 };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        const stuProg = normalizeProgramBase(s.program);
        const matchesProgram =
          selectedProgram === "All" || stuProg === selectedProgram;
        const matchesSearch =
          !q ||
          (s.name || "").toLowerCase().includes(q) ||
          (s.email || "").toLowerCase().includes(q) ||
          (s.referralCode || "").toLowerCase().includes(q);
        return matchesProgram && matchesSearch;
      })
      .map((s) => {
        const semRecord = records.find(
          (r) => r.studentId === s.id && r.semester === selectedSemester
        );
        const savedPct =
          semRecord?.percentage !== undefined
            ? String(semRecord.percentage)
            : "";
        const draftKey = `${selectedSemester}::${s.id}`;
        const inputVal =
          draftPercentages[draftKey] !== undefined
            ? draftPercentages[draftKey]
            : savedPct;
        const numericPct =
          inputVal === "" ? null : Math.max(0, Math.min(100, Number(inputVal)));
        const previewPoints =
          numericPct !== null && !Number.isNaN(numericPct)
            ? computeAttendanceRewardPoints(numericPct, activeRule)
            : 0;
        const isDirty =
          draftPercentages[draftKey] !== undefined &&
          draftPercentages[draftKey] !== savedPct;

        return {
          ...s,
          programBase: normalizeProgramBase(s.program),
          savedRecord: semRecord || null,
          savedPct,
          inputVal,
          draftKey,
          previewPoints,
          isDirty,
          awardedPoints: semRecord?.pointsAwarded || 0,
        };
      });
  }, [
    students,
    records,
    selectedProgram,
    selectedSemester,
    search,
    draftPercentages,
    activeRule,
  ]);

  const addTier = () => {
    setRuleForm((prev) => {
      const lowestExisting = prev.tiers.reduce(
        (min, t) => Math.min(min, Number(t.minPercent) || 100),
        100
      );
      const suggestedPct = Math.max(50, lowestExisting - 5);
      return {
        ...prev,
        tiers: [
          ...prev.tiers,
          {
            id: `tier-${Date.now()}`,
            minPercent: String(suggestedPct),
            points: "2",
          },
        ],
      };
    });
  };

  const updateTierField = (tierId, field, value) => {
    setRuleForm((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t) =>
        t.id === tierId ? { ...t, [field]: value } : t
      ),
    }));
  };

  const removeTier = (tierId) => {
    setRuleForm((prev) => {
      if (prev.tiers.length <= 1) return prev;
      return {
        ...prev,
        tiers: prev.tiers.filter((t) => t.id !== tierId),
      };
    });
  };

  const handleSaveRules = async () => {
    setError("");
    setNotice("");
    const cleanedTiers = ruleForm.tiers
      .map((t, idx) => ({
        id: t.id || `tier-${idx + 1}`,
        minPercent: Math.max(0, Math.min(100, Number(t.minPercent) || 0)),
        points: Math.max(0, Number(t.points) || 0),
      }))
      .sort((a, b) => b.minPercent - a.minPercent);

    if (cleanedTiers.length === 0) {
      setError("Add at least one attendance percentage rule tier.");
      return;
    }

    setSavingRules(true);
    try {
      const nextRule = {
        enabled: ruleForm.enabled,
        tiers: cleanedTiers,
        tier1MinPercent: cleanedTiers[0]?.minPercent ?? 90,
        tier1Points: cleanedTiers[0]?.points ?? 10,
        tier2MinPercent: cleanedTiers[1]?.minPercent ?? cleanedTiers[0]?.minPercent ?? 80,
        tier2Points: cleanedTiers[1]?.points ?? 0,
      };
      const nextSemesterRules = {
        ...(rulesDoc?.semesterRules || {}),
        [selectedSemester]: nextRule,
      };
      await saveAttendanceRules({
        ...nextRule,
        minAttendancePercentage: nextRule.tier1MinPercent,
        monthlyAttendanceBonus: nextRule.tier1Points,
        semesterRules: nextSemesterRules,
      });
      setRulesDoc((prev) => ({
        ...(prev || {}),
        ...nextRule,
        semesterRules: nextSemesterRules,
      }));
      setRuleForm({
        enabled: nextRule.enabled,
        tiers: toTierFormItems(cleanedTiers),
      });
      setNotice(
        `${selectedSemester} rules saved (${cleanedTiers
          .map((t) => `>=${t.minPercent}% = ${t.points} pts`)
          .join(" | ")}).`
      );
    } catch (err) {
      setError(err?.message || "Failed to save attendance rules.");
    } finally {
      setSavingRules(false);
    }
  };

  const handleSaveStudent = async (row) => {
    if (row.inputVal === "" || Number.isNaN(Number(row.inputVal))) {
      setError(`Enter a valid attendance % (0-100) for ${row.name}.`);
      return;
    }
    const pct = Number(row.inputVal);
    if (pct < 0 || pct > 100) {
      setError("Attendance percentage must be between 0 and 100.");
      return;
    }

    setError("");
    setNotice("");
    setSavingRowId(row.id);
    try {
      const res = await saveStudentSemesterAttendance({
        student: row,
        semester: selectedSemester,
        program: row.programBase,
        percentage: pct,
        ruleConfig: activeRule,
      });
      setDraftPercentages((prev) => {
        const next = { ...prev };
        delete next[row.draftKey];
        return next;
      });
      await loadAttendanceData();
      setNotice(
        res.pointsDelta > 0
          ? `${row.name}: ${res.percentage}% saved (+${res.pointsDelta} pts credited).`
          : `${row.name}: ${res.percentage}% saved for ${selectedSemester}.`
      );
    } catch (err) {
      setError(err?.message || "Failed to save student attendance.");
    } finally {
      setSavingRowId("");
    }
  };

  const dirtyRows = rows.filter(
    (r) => r.isDirty && r.inputVal !== "" && !Number.isNaN(Number(r.inputVal))
  );

  const handleSaveAllDirty = async () => {
    if (dirtyRows.length === 0) return;
    setError("");
    setNotice("");
    setSavingBulk(true);
    try {
      let creditedCount = 0;
      for (const row of dirtyRows) {
        const pct = Number(row.inputVal);
        if (pct < 0 || pct > 100) continue;
        const res = await saveStudentSemesterAttendance({
          student: row,
          semester: selectedSemester,
          program: row.programBase,
          percentage: pct,
          ruleConfig: activeRule,
        });
        if (res.pointsDelta > 0) creditedCount += 1;
      }
      setDraftPercentages({});
      await loadAttendanceData();
      setNotice(
        `Saved ${dirtyRows.length} student record(s) for ${selectedSemester}${
          creditedCount > 0 ? ` (${creditedCount} received points)` : ""
        }.`
      );
    } catch (err) {
      setError(err?.message || "Failed to save attendance updates.");
    } finally {
      setSavingBulk(false);
    }
  };

  const qualifiedCount = rows.filter(
    (r) =>
      r.savedRecord &&
      Number(r.savedRecord.percentage || 0) >=
        Number(highestRuleTier.minPercent || 90)
  ).length;

  const avgSemesterPct = (() => {
    const savedRows = rows.filter((r) => r.savedRecord?.percentage !== undefined);
    if (!savedRows.length) return 0;
    return Math.round(
      savedRows.reduce((sum, r) => sum + Number(r.savedRecord.percentage || 0), 0) /
        savedRows.length
    );
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="Configure multiple percentage tiers per semester and enter student attendance percentages."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/programs">
              <Button variant="secondary">
                <GraduationCap className="w-4 h-4" />
                Manage Programs
              </Button>
            </Link>
            <Link href="/attendance/reports">
              <Button variant="secondary">
                <FileBarChart2 className="w-4 h-4" />
                Attendance Reports
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Students in Program"
          value={rows.length}
          subtext={selectedProgram === "All" ? "All Programs" : selectedProgram}
          icon={Users}
          accent="violet"
        />
        <StatCard
          label={`>= ${highestRuleTier.minPercent}% Top Tier`}
          value={qualifiedCount}
          subtext={selectedSemester}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Semester Average %"
          value={`${avgSemesterPct}%`}
          subtext={selectedSemester}
          icon={SlidersHorizontal}
          accent="amber"
        />
      </div>

      {/* Program & Semester Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          placeholder="Search student name, email, or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={selectedProgram}
          onChange={(e) => setSelectedProgram(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700"
          aria-label="Filter by program"
        >
          <option value="All">All Programs</option>
          {programOptions.map((prog) => (
            <option key={prog} value={prog}>
              {prog}
            </option>
          ))}
        </select>
        <select
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800"
          aria-label="Select semester"
        >
          {semesterOptions.map((sem) => (
            <option key={sem} value={sem}>
              {sem}
            </option>
          ))}
        </select>
      </div>

      {/* Multi-Tier Semester Threshold Rules Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {selectedSemester} Points Rules
              </h2>
              <p className="text-xs text-slate-500">
                Add custom % slabs (e.g. 90%+, 80%+, 75%+, 70%+) for{" "}
                {selectedSemester}. Highest matching slab applies automatically.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ruleForm.enabled}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, enabled: e.target.checked })
                }
                className="rounded border-slate-300 text-violet-600"
              />
              <span>Auto Points Enabled</span>
            </label>
            <Button variant="secondary" size="sm" onClick={addTier}>
              <Plus className="w-3.5 h-3.5" />
              Add Rule Tier
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {ruleForm.tiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-end gap-2.5"
            >
              <div className="flex-1 min-w-0">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tier {idx + 1} Min %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tier.minPercent}
                  onChange={(e) =>
                    updateTierField(tier.id, "minPercent", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Points
                </label>
                <input
                  type="number"
                  min="0"
                  value={tier.points}
                  onChange={(e) =>
                    updateTierField(tier.id, "points", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </div>
              {ruleForm.tiers.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTier(tier.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Remove tier"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {activeRule.tiers.map((t) => (
              <span
                key={t.id}
                className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 text-[11.5px] font-semibold"
              >
                &gt;= {t.minPercent}% → +{t.points} pts
              </span>
            ))}
          </div>
          <Button onClick={handleSaveRules} disabled={savingRules}>
            <Save className="w-4 h-4" />
            {savingRules ? "Saving Rules..." : "Save Rule"}
          </Button>
        </div>
      </div>

      {/* Bulk save bar when multiple rows edited */}
      {dirtyRows.length > 1 && (
        <div className="rounded-xl bg-violet-50 border border-violet-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-violet-900">
            {dirtyRows.length} students have unsaved {selectedSemester}{" "}
            attendance changes.
          </p>
          <Button onClick={handleSaveAllDirty} disabled={savingBulk}>
            <Save className="w-4 h-4" />
            {savingBulk ? "Saving All..." : `Save All (${dirtyRows.length})`}
          </Button>
        </div>
      )}

      {/* Clean Minimal Student Attendance Table */}
      <DataTable
        loading={loading}
        emptyTitle="No students found"
        emptySubtitle="Try switching the Program filter or search query."
        columns={[
          {
            key: "name",
            header: "Student",
            render: (r) => (
              <div className="flex items-center gap-3 min-w-[180px]">
                <Avatar name={r.name} size="sm" />
                <div>
                  <p className="font-medium text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">
                    {r.referralCode || r.email}
                  </p>
                </div>
              </div>
            ),
          },
          {
            key: "programBase",
            header: "Program",
            render: (r) => (
              <span className="text-xs font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full">
                {r.programBase}
              </span>
            ),
          },
          {
            key: "attendanceInput",
            header: `${selectedSemester} %`,
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  placeholder="0-100"
                  value={r.inputVal}
                  onChange={(e) =>
                    setDraftPercentages((prev) => ({
                      ...prev,
                      [r.draftKey]: e.target.value,
                    }))
                  }
                  aria-label={`Attendance percentage for ${r.name}`}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
                <span className="text-xs text-slate-500 font-medium">%</span>
              </div>
            ),
          },
          {
            key: "reward",
            header: "Reward Points",
            render: (r) => {
              if (r.savedRecord && !r.isDirty) {
                return r.awardedPoints > 0 ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                    +{r.awardedPoints} pts credited
                  </span>
                ) : (
                  <StatusBadge status="Recorded" />
                );
              }
              return (
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                    r.previewPoints > 0
                      ? "bg-violet-50 text-violet-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {r.inputVal === ""
                    ? "Enter %"
                    : r.previewPoints > 0
                      ? `Will credit +${r.previewPoints} pts`
                      : "0 pts (< threshold)"}
                </span>
              );
            },
          },
          {
            key: "actions",
            header: "Action",
            align: "right",
            render: (r) => (
              <button
                type="button"
                disabled={savingRowId === r.id}
                onClick={() => handleSaveStudent(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  r.isDirty || !r.savedRecord
                    ? "bg-violet-600 text-white hover:bg-violet-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                {savingRowId === r.id
                  ? "Saving..."
                  : r.savedRecord && !r.isDirty
                    ? "Update"
                    : "Save"}
              </button>
            ),
          },
        ]}
        data={rows}
      />
    </div>
  );
}
