"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Power, Coins, Gift } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  deleteRewardPrize,
  fetchCollection,
  fetchSettingsBundle,
  reviewRedemptionViaFunction,
  saveRewardPrize,
  saveSettingsDoc,
  seedDefaultAcademyCatalog,
} from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

const TABS = [
  { id: "prizes", label: "Prize Management" },
  { id: "redemptions", label: "Prize Redemptions" },
  { id: "conversion", label: "Points-to-Money Conversion" },
];

const DEFAULT_TIERS = [
  { id: "tier-1", points: 100, amount: 10, label: "Starter Conversion" },
  { id: "tier-2", points: 500, amount: 50, label: "Standard Conversion" },
  { id: "tier-3", points: 1000, amount: 100, label: "Premium Conversion" },
];

export default function RewardsView() {
  const [activeTab, setActiveTab] = useState("prizes");
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const [prizes, setPrizes] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState(null);
  const [tierForm, setTierForm] = useState({
    label: "",
    points: "",
    amount: "",
  });

  const [prizeModalOpen, setPrizeModalOpen] = useState(false);
  const [editingPrize, setEditingPrize] = useState(null);
  const [prizeForm, setPrizeForm] = useState({
    name: "",
    description: "",
    requiredPoints: "",
    availability: "10",
    status: "Active",
  });
  const [deletingPrize, setDeletingPrize] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const handleLoadDefaults = async () => {
    try {
      setSeeding(true);
      setError("");
      await seedDefaultAcademyCatalog();
      const prizeRows = await fetchCollection("rewards");
      setPrizes(prizeRows);
    } catch (err) {
      setError(err?.message || "Failed to load default academy rewards.");
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCollection("rewards"),
      fetchCollection("redemptions"),
      fetchSettingsBundle(),
    ])
      .then(([prizeRows, redemptionRows, settings]) => {
        if (!active) return;
        setPrizes(prizeRows);
        setRedemptions(redemptionRows);
        if (Array.isArray(settings?.conversion?.tiers)) {
          setTiers(settings.conversion.tiers);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load rewards data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAddPrize = () => {
    setEditingPrize(null);
    setPrizeForm({
      name: "",
      description: "",
      requiredPoints: "",
      availability: "10",
      status: "Active",
    });
    setPrizeModalOpen(true);
  };

  const openEditPrize = (prize) => {
    setEditingPrize(prize);
    setPrizeForm({
      name: prize.name || "",
      description: prize.description || "",
      requiredPoints: String(prize.requiredPoints || 0),
      availability: String(prize.availability || 0),
      status: prize.status || "Active",
    });
    setPrizeModalOpen(true);
  };

  const savePrize = async (e) => {
    e.preventDefault();
    if (!prizeForm.name.trim()) return;
    setSaving(true);
    try {
      const id = await saveRewardPrize(editingPrize?.id || null, prizeForm);
      const nextDoc = {
        id,
        name: prizeForm.name.trim(),
        description: prizeForm.description.trim(),
        requiredPoints: Number(prizeForm.requiredPoints) || 0,
        availability: Number(prizeForm.availability) || 0,
        status: prizeForm.status,
      };
      if (editingPrize) {
        setPrizes((prev) =>
          prev.map((p) => (p.id === editingPrize.id ? { ...p, ...nextDoc } : p))
        );
      } else {
        setPrizes((prev) => [nextDoc, ...prev]);
      }
      setPrizeModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const togglePrizeStatus = async (prize) => {
    const nextStatus = prize.status === "Active" ? "Inactive" : "Active";
    await saveRewardPrize(prize.id, { ...prize, status: nextStatus });
    setPrizes((prev) =>
      prev.map((p) => (p.id === prize.id ? { ...p, status: nextStatus } : p))
    );
  };

  const openTierModal = (tier = null) => {
    setEditingTier(tier);
    setTierForm(
      tier
        ? {
            label: tier.label,
            points: String(tier.points),
            amount: String(tier.amount),
          }
        : { label: "", points: "", amount: "" }
    );
    setTierModalOpen(true);
  };

  const saveTier = async (e) => {
    e.preventDefault();
    if (!tierForm.points || !tierForm.amount) return;
    const nextTiers = editingTier
      ? tiers.map((t) =>
          t.id === editingTier.id
            ? {
                ...t,
                label: tierForm.label || t.label,
                points: Number(tierForm.points),
                amount: Number(tierForm.amount),
              }
            : t
        )
      : [
          ...tiers,
          {
            id: `tier-${Date.now()}`,
            label: tierForm.label || "Custom Conversion",
            points: Number(tierForm.points),
            amount: Number(tierForm.amount),
          },
        ];

    const firstTier = nextTiers[0];
    const rupeesPerPoint =
      firstTier && firstTier.points > 0
        ? firstTier.amount / firstTier.points
        : 0.1;

    await saveSettingsDoc("conversion", {
      tiers: nextTiers,
      rupeesPerPoint,
    });
    setTiers(nextTiers);
    setTierModalOpen(false);
  };

  const updateRedemptionStatus = async (redemptionId, nextStatus) => {
    try {
      await reviewRedemptionViaFunction({ redemptionId, status: nextStatus });
      setRedemptions((prev) =>
        prev.map((r) =>
          r.id === redemptionId ? { ...r, status: nextStatus } : r
        )
      );
    } catch (err) {
      setError(err?.message || "Failed to update redemption status.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rewards & Prizes"
        subtitle="Manage text-based prizes, points-to-money conversion rates, and review redemption requests."
        actions={
          activeTab === "prizes" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={handleLoadDefaults}
                disabled={seeding}
              >
                {seeding ? "Loading..." : "Load Default Prizes"}
              </Button>
              <Button onClick={openAddPrize}>
                <Plus className="w-4 h-4" />
                Add Prize
              </Button>
            </div>
          ) : activeTab === "conversion" ? (
            <Button onClick={() => openTierModal(null)}>
              <Plus className="w-4 h-4" />
              Add Conversion Tier
            </Button>
          ) : null
        }
      />

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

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

      {activeTab === "prizes" && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 bg-white rounded-xl border border-slate-200 animate-pulse"
                />
              ))}
            </div>
          ) : prizes.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No prizes configured yet. Click &ldquo;Add Prize&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {prizes.map((prize) => (
                <div
                  key={prize.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <Gift className="w-4 h-4" />
                      </div>
                      <StatusBadge status={prize.status || "Active"} />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {prize.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {prize.description}
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                        <Coins className="w-3.5 h-3.5" />
                        {prize.requiredPoints} pts required
                      </span>
                      <span className="text-slate-500">
                        Available: <strong>{prize.availability}</strong>
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-1 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => openEditPrize(prize)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        title="Edit prize"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePrizeStatus(prize)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          prize.status === "Active"
                            ? "text-emerald-600 hover:bg-emerald-50"
                            : "text-slate-400 hover:bg-slate-100"
                        }`}
                        title={
                          prize.status === "Active" ? "Deactivate" : "Activate"
                        }
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingPrize(prize)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete prize"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "redemptions" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "id", header: "Request ID" },
            { key: "studentName", header: "Student" },
            { key: "prizeName", header: "Prize" },
            {
              key: "requiredPoints",
              header: "Required Points",
              render: (r) => `${r.requiredPoints} pts`,
            },
            {
              key: "redemptionDate",
              header: "Redemption Date",
              render: (r) => formatDate(r.redemptionDate),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: "review",
              header: "Update Status",
              align: "right",
              render: (r) => (
                <select
                  value={r.status}
                  onChange={(e) =>
                    updateRedemptionStatus(r.id, e.target.value)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  aria-label={`Update status for ${r.studentName}`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Rejected">Rejected (Refunds Points)</option>
                </select>
              ),
            },
          ]}
          data={redemptions}
        />
      )}

      {activeTab === "conversion" && (
        <div className="space-y-4">
          <div className="bg-violet-50 border border-violet-200 rounded-xl p-4 text-xs sm:text-sm text-violet-900">
            Configure the monetary equivalence of reward points in Firestore (`settings/conversion`). Values are fully editable by administrators.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tiers.map((tier) => (
              <div
                key={tier.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {tier.label}
                  </p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {tier.points} Points = ₹{tier.amount}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openTierModal(tier)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Rate
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={prizeModalOpen}
        onClose={() => setPrizeModalOpen(false)}
        title={editingPrize ? "Edit Prize" : "Add New Prize"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPrizeModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="prize-form" disabled={saving}>
              {saving ? "Saving..." : "Save Prize"}
            </Button>
          </>
        }
      >
        <form id="prize-form" onSubmit={savePrize} className="space-y-4">
          <Input
            label="Prize Name *"
            value={prizeForm.name}
            onChange={(e) =>
              setPrizeForm({ ...prizeForm, name: e.target.value })
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={prizeForm.description}
              onChange={(e) =>
                setPrizeForm({ ...prizeForm, description: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Required Points"
              type="number"
              min="1"
              value={prizeForm.requiredPoints}
              onChange={(e) =>
                setPrizeForm({ ...prizeForm, requiredPoints: e.target.value })
              }
            />
            <Input
              label="Quantity"
              type="number"
              min="0"
              value={prizeForm.availability}
              onChange={(e) =>
                setPrizeForm({ ...prizeForm, availability: e.target.value })
              }
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Status
              </label>
              <select
                value={prizeForm.status}
                onChange={(e) =>
                  setPrizeForm({ ...prizeForm, status: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingPrize)}
        onClose={() => setDeletingPrize(null)}
        title="Delete Prize"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeletingPrize(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await deleteRewardPrize(deletingPrize.id);
                setPrizes((prev) =>
                  prev.filter((p) => p.id !== deletingPrize.id)
                );
                setDeletingPrize(null);
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Remove <strong>{deletingPrize?.name}</strong> from the rewards catalog?
        </p>
      </Modal>

      <Modal
        open={tierModalOpen}
        onClose={() => setTierModalOpen(false)}
        title={editingTier ? "Edit Conversion Rate" : "Add Conversion Rate"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setTierModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="tier-form">
              Save Rate
            </Button>
          </>
        }
      >
        <form id="tier-form" onSubmit={saveTier} className="space-y-4">
          <Input
            label="Tier Label"
            placeholder="e.g. Standard Conversion"
            value={tierForm.label}
            onChange={(e) =>
              setTierForm({ ...tierForm, label: e.target.value })
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Points"
              type="number"
              min="1"
              value={tierForm.points}
              onChange={(e) =>
                setTierForm({ ...tierForm, points: e.target.value })
              }
            />
            <Input
              label="Equivalent Value (₹)"
              type="number"
              min="1"
              value={tierForm.amount}
              onChange={(e) =>
                setTierForm({ ...tierForm, amount: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
