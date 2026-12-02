"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Power, Coins } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  POINTS_CONVERSION_TIERS,
  PRIZES,
  REDEMPTIONS,
} from "@/lib/mockData";
import { formatDate } from "@/utils/formatters";

const TABS = [
  { id: "prizes", label: "Prize Management" },
  { id: "redemptions", label: "Prize Redemptions" },
  { id: "conversion", label: "Points-to-Money Conversion" },
];

const PRIZE_IMAGES = [
  { label: "Cloud Voucher", value: "/images/course-cloud.svg" },
  { label: "Networking Voucher", value: "/images/course-networking.svg" },
  { label: "Security Voucher", value: "/images/course-security.svg" },
  { label: "Systems Voucher", value: "/images/course-systems.svg" },
];

export default function RewardsView() {
  const [activeTab, setActiveTab] = useState("prizes");
  const [tiers, setTiers] = useState(POINTS_CONVERSION_TIERS);
  const [prizes, setPrizes] = useState(PRIZES);
  const [redemptions, setRedemptions] = useState(REDEMPTIONS);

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
    availability: "",
    image: PRIZE_IMAGES[0].value,
    status: "Active",
  });
  const [deletingPrize, setDeletingPrize] = useState(null);

  const openAddPrize = () => {
    setEditingPrize(null);
    setPrizeForm({
      name: "",
      description: "",
      requiredPoints: "",
      availability: "10",
      image: PRIZE_IMAGES[0].value,
      status: "Active",
    });
    setPrizeModalOpen(true);
  };

  const openEditPrize = (prize) => {
    setEditingPrize(prize);
    setPrizeForm({
      name: prize.name,
      description: prize.description,
      requiredPoints: String(prize.requiredPoints),
      availability: String(prize.availability),
      image: prize.image,
      status: prize.status,
    });
    setPrizeModalOpen(true);
  };

  const savePrize = (e) => {
    e.preventDefault();
    if (!prizeForm.name.trim()) return;
    if (editingPrize) {
      setPrizes((prev) =>
        prev.map((p) =>
          p.id === editingPrize.id
            ? {
                ...p,
                name: prizeForm.name,
                description: prizeForm.description,
                requiredPoints: Number(prizeForm.requiredPoints) || 0,
                availability: Number(prizeForm.availability) || 0,
                image: prizeForm.image,
                status: prizeForm.status,
              }
            : p
        )
      );
    } else {
      setPrizes((prev) => [
        {
          id: `prz-${Date.now()}`,
          name: prizeForm.name,
          description: prizeForm.description,
          requiredPoints: Number(prizeForm.requiredPoints) || 0,
          availability: Number(prizeForm.availability) || 0,
          image: prizeForm.image,
          status: prizeForm.status,
        },
        ...prev,
      ]);
    }
    setPrizeModalOpen(false);
  };

  const togglePrizeStatus = (id) => {
    setPrizes((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: p.status === "Active" ? "Inactive" : "Active" }
          : p
      )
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

  const saveTier = (e) => {
    e.preventDefault();
    if (!tierForm.points || !tierForm.amount) return;
    if (editingTier) {
      setTiers((prev) =>
        prev.map((t) =>
          t.id === editingTier.id
            ? {
                ...t,
                label: tierForm.label || t.label,
                points: Number(tierForm.points),
                amount: Number(tierForm.amount),
              }
            : t
        )
      );
    } else {
      setTiers((prev) => [
        ...prev,
        {
          id: `tier-${Date.now()}`,
          label: tierForm.label || "Custom Conversion",
          points: Number(tierForm.points),
          amount: Number(tierForm.amount),
        },
      ]);
    }
    setTierModalOpen(false);
  };

  const updateRedemptionStatus = (id, nextStatus) => {
    setRedemptions((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rewards & Prizes"
        subtitle="Define points-to-money conversion rates, manage prizes, and review redemption requests."
        actions={
          activeTab === "prizes" ? (
            <Button onClick={openAddPrize}>
              <Plus className="w-4 h-4" />
              Add Prize
            </Button>
          ) : activeTab === "conversion" ? (
            <Button onClick={() => openTierModal(null)}>
              <Plus className="w-4 h-4" />
              Add Conversion Tier
            </Button>
          ) : null
        }
      />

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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {prizes.map((prize) => (
            <div
              key={prize.id}
              className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col"
            >
              <div className="relative h-36 bg-slate-50 border-b border-slate-100">
                <Image
                  src={prize.image}
                  alt={prize.name}
                  fill
                  className="object-cover"
                />
                <div className="absolute top-3 right-3">
                  <StatusBadge status={prize.status} />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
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
                      onClick={() => togglePrizeStatus(prize.id)}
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
            </div>
          ))}
        </div>
      )}

      {activeTab === "redemptions" && (
        <DataTable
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
                  onChange={(e) => updateRedemptionStatus(r.id, e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  aria-label={`Update status for ${r.studentName}`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Rejected">Rejected</option>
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
            Configure the monetary equivalence of reward points below. Values shown are sample editable tiers and are not hardcoded business logic.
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

      {/* Add/Edit Prize Modal */}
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
            <Button type="submit" form="prize-form">
              Save Prize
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              label="Availability / Stock"
              type="number"
              min="0"
              value={prizeForm.availability}
              onChange={(e) =>
                setPrizeForm({ ...prizeForm, availability: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Prize Image
              </label>
              <select
                value={prizeForm.image}
                onChange={(e) =>
                  setPrizeForm({ ...prizeForm, image: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                {PRIZE_IMAGES.map((img) => (
                  <option key={img.value} value={img.value}>
                    {img.label}
                  </option>
                ))}
              </select>
            </div>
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

      {/* Delete Prize Confirmation */}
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
              onClick={() => {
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

      {/* Edit/Add Conversion Tier Modal */}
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
