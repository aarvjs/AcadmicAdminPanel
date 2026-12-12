"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  Database,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import StatCard from "@/components/common/StatCard";
import {
  STATIC_GLOBAL_CERTIFICATIONS,
  deleteGlobalCertification,
  fetchCollection,
  reviewRedemptionViaFunction,
  saveGlobalCertification,
  syncStaticCertificationsToDatabase,
} from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

const TABS = [
  { id: "catalog", label: "Global Certifications" },
  { id: "claims", label: "Certificate Claims" },
];

const CATEGORIES = [
  "Networking",
  "Cybersecurity",
  "CloudOps",
  "Cloud Identity",
  "SD-WAN",
  "Linux",
];

export default function CertificationsView() {
  const [activeTab, setActiveTab] = useState("catalog");
  const [certs, setCerts] = useState(STATIC_GLOBAL_CERTIFICATIONS);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  const [deletingCert, setDeletingCert] = useState(null);
  const [form, setForm] = useState({
    name: "",
    vendorName: "",
    examCode: "",
    category: "Networking",
    requiredPoints: "",
    availability: "25",
    shortDescription: "",
    status: "Active",
  });

  async function loadData() {
    try {
      setLoading(true);
      let [rewardRows, redemptionRows] = await Promise.all([
        fetchCollection("rewards"),
        fetchCollection("redemptions"),
      ]);

      // Automatically persist the 13 static certifications if database has none yet
      if (rewardRows.length === 0) {
        await syncStaticCertificationsToDatabase();
        rewardRows = await fetchCollection("rewards");
        setNotice("13 static Global Certifications saved to Firestore database.");
      }

      const certRows = rewardRows.filter(
        (r) => r.type === "certification" || r.examCode || r.vendorName || rewardRows.length > 0
      );
      setCerts(certRows.length > 0 ? certRows : STATIC_GLOBAL_CERTIFICATIONS);
      setClaims(redemptionRows);
    } catch (err) {
      setError(err?.message || "Failed to load certifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSyncStatic = async () => {
    try {
      setSyncing(true);
      setError("");
      setNotice("");
      const count = await syncStaticCertificationsToDatabase();
      const rows = await fetchCollection("rewards");
      setCerts(rows.length > 0 ? rows : STATIC_GLOBAL_CERTIFICATIONS);
      setNotice(`Synced all ${count} static Global Certifications into Firestore.`);
    } catch (err) {
      setError(err?.message || "Failed to sync static certifications.");
    } finally {
      setSyncing(false);
    }
  };

  const openAdd = () => {
    setEditingCert(null);
    setForm({
      name: "",
      vendorName: "",
      examCode: "",
      category: "Networking",
      requiredPoints: "",
      availability: "25",
      shortDescription: "",
      status: "Active",
    });
    setModalOpen(true);
  };

  const openEdit = (cert) => {
    setEditingCert(cert);
    setForm({
      name: cert.name || "",
      vendorName: cert.vendorName || "",
      examCode: cert.examCode || "",
      category: cert.category || "Networking",
      requiredPoints: String(cert.requiredPoints || 0),
      availability: String(cert.availability ?? 25),
      shortDescription: cert.shortDescription || cert.description || "",
      status: cert.status || "Active",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const id = await saveGlobalCertification(editingCert?.id || null, form);
      const nextDoc = {
        id,
        name: form.name.trim(),
        vendorName: form.vendorName.trim() || "IPST",
        examCode: form.examCode.trim(),
        category: form.category,
        shortDescription: form.shortDescription.trim(),
        description: form.shortDescription.trim(),
        requiredPoints: Math.max(0, Number(form.requiredPoints) || 0),
        availability: Math.max(0, Number(form.availability) || 0),
        status: form.status,
        type: "certification",
      };
      setCerts((prev) => {
        const exists = prev.some((c) => c.id === id);
        return exists
          ? prev.map((c) => (c.id === id ? { ...c, ...nextDoc } : c))
          : [nextDoc, ...prev];
      });
      setModalOpen(false);
      setNotice(`${nextDoc.name} saved to Firestore database.`);
    } catch (err) {
      setError(err?.message || "Failed to save certification.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (cert) => {
    const nextStatus = cert.status === "Active" ? "Inactive" : "Active";
    await saveGlobalCertification(cert.id, { ...cert, status: nextStatus });
    setCerts((prev) =>
      prev.map((c) => (c.id === cert.id ? { ...c, status: nextStatus } : c))
    );
  };

  const confirmDelete = async () => {
    if (!deletingCert) return;
    await deleteGlobalCertification(deletingCert.id);
    setCerts((prev) => prev.filter((c) => c.id !== deletingCert.id));
    setNotice(`Removed ${deletingCert.name}.`);
    setDeletingCert(null);
  };

  const updateClaimStatus = async (claimId, nextStatus) => {
    try {
      setError("");
      await reviewRedemptionViaFunction({
        redemptionId: claimId,
        status: nextStatus,
      });
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? { ...c, status: nextStatus } : c))
      );
    } catch (err) {
      setError(err?.message || "Failed to update claim request.");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certs
      .filter((c) => {
        const matchesQ =
          !q ||
          (c.name || "").toLowerCase().includes(q) ||
          (c.vendorName || "").toLowerCase().includes(q) ||
          (c.examCode || "").toLowerCase().includes(q);
        const matchesCat =
          categoryFilter === "All" || c.category === categoryFilter;
        const matchesStatus =
          statusFilter === "All" || c.status === statusFilter;
        return matchesQ && matchesCat && matchesStatus;
      })
      .sort((a, b) => Number(a.requiredPoints || 0) - Number(b.requiredPoints || 0));
  }, [certs, search, categoryFilter, statusFilter]);

  const activeCount = certs.filter((c) => c.status === "Active").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Certifications"
        subtitle="Manage IPST Academy Global IT Certifications, required reward points, and student claims."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleSyncStatic}
              disabled={syncing}
            >
              <Database className="w-4 h-4" />
              {syncing ? "Syncing..." : "Sync 13 Static Certs to DB"}
            </Button>
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" />
              Add Certification
            </Button>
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
          label="Total Certifications"
          value={certs.length}
          subtext={`${activeCount} Active`}
          icon={Award}
          accent="violet"
        />
        <StatCard
          label="Lowest Points Unlock"
          value={`${certs.length ? Math.min(...certs.map((c) => Number(c.requiredPoints || 0))) : 30} Pts`}
          subtext="Microsoft Associate Tracks"
          icon={Check}
          accent="emerald"
        />
        <StatCard
          label="Certificate Claims"
          value={claims.length}
          subtext="Student redemption requests"
          icon={Database}
          accent="amber"
        />
      </div>

      <div className="border-b border-slate-200 flex gap-2 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "catalog" && (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              icon={Search}
              placeholder="Search certificate, vendor, or exam code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <DataTable
            loading={loading}
            emptyTitle="No certifications found"
            emptySubtitle="Click 'Sync 13 Static Certs to DB' or add a new Global Certification."
            columns={[
              {
                key: "name",
                header: "Certification",
                render: (c) => (
                  <div className="min-w-[200px]">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">
                      {c.vendorName || "IPST"}
                      {c.examCode ? ` • ${c.examCode}` : ""}
                    </p>
                  </div>
                ),
              },
              {
                key: "category",
                header: "Category",
                render: (c) => (
                  <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                    {c.category || "Certification"}
                  </span>
                ),
              },
              {
                key: "requiredPoints",
                header: "Required Points",
                render: (c) => (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800">
                    {c.requiredPoints || 0} Points
                  </span>
                ),
              },
              {
                key: "availability",
                header: "Vouchers",
                render: (c) => `${c.availability ?? 0} available`,
              },
              {
                key: "status",
                header: "Status",
                render: (c) => <StatusBadge status={c.status || "Active"} />,
              },
              {
                key: "actions",
                header: "Actions",
                align: "right",
                render: (c) => (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                      aria-label="Edit certification"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                      aria-label="Toggle certification status"
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCert(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="Delete certification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ),
              },
            ]}
            data={filtered}
          />
        </>
      )}

      {activeTab === "claims" && (
        <DataTable
          loading={loading}
          emptyTitle="No certificate claim requests yet"
          emptySubtitle="Student certification claim requests will appear here."
          columns={[
            { key: "studentName", header: "Student" },
            {
              key: "prizeName",
              header: "Certification",
              render: (r) => r.prizeName || r.certificationName || "-",
            },
            {
              key: "requiredPoints",
              header: "Points Used",
              render: (r) => `${r.requiredPoints || 0} pts`,
            },
            {
              key: "createdAt",
              header: "Claim Date",
              render: (r) => formatDate(r.createdAt || r.redemptionDate),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status || "Pending"} />,
            },
            {
              key: "actions",
              header: "Review",
              align: "right",
              render: (r) => (
                <div className="inline-flex items-center gap-1.5">
                  {r.status !== "Approved" && (
                    <button
                      type="button"
                      onClick={() => updateClaimStatus(r.id, "Approved")}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}
                  {r.status !== "Rejected" && (
                    <button
                      type="button"
                      onClick={() => updateClaimStatus(r.id, "Rejected")}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              ),
            },
          ]}
          data={claims}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCert ? "Edit Certification" : "Add Global Certification"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Certification Name *"
            placeholder="e.g. CCNA"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Vendor Name *"
              placeholder="e.g. Cisco"
              value={form.vendorName}
              onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
            />
            <Input
              label="Exam Code"
              placeholder="e.g. 200-301"
              value={form.examCode}
              onChange={(e) => setForm({ ...form, examCode: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Required Points *"
              type="number"
              min="0"
              value={form.requiredPoints}
              onChange={(e) =>
                setForm({ ...form, requiredPoints: e.target.value })
              }
            />
            <Input
              label="Vouchers Available"
              type="number"
              min="0"
              value={form.availability}
              onChange={(e) =>
                setForm({ ...form, availability: e.target.value })
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={form.shortDescription}
              onChange={(e) =>
                setForm({ ...form, shortDescription: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
              placeholder="Brief overview of what students master..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingCert
                  ? "Save Changes"
                  : "Add Certification"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingCert)}
        onClose={() => setDeletingCert(null)}
        title="Delete Certification"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeletingCert(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to remove{" "}
          <strong className="text-slate-900">{deletingCert?.name}</strong> from
          Firestore?
        </p>
      </Modal>
    </div>
  );
}
