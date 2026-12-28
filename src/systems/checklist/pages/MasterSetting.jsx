import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Eye,
  EyeOff,
  Edit3,
  Save,
  X,
  ShieldCheck,
  RefreshCw,
  Code,
  Key,
  UserCheck,
  Building,
  Trash2,
} from "lucide-react";
import supabase from "../SupabaseClient";
import { showConfirm } from "../../../context/DialogContext";

// Systems and standard page modules in Drinqkart Master App
const AVAILABLE_SYSTEMS = [
  {
    id: "checklist",
    name: "Checklist",
    pages: [
      "Dashboard",
      "Announcements",
      "Quick Task",
      "Master Work",
      "Assign Task",
      "Work Records",
      "Delegation",
      "Task",
      "Calendar",
      "Working Day Calendar",
      "Admin Approval",
      "Settings",
    ],
  },
  {
    id: "hr",
    name: "HR System",
    pages: [
      "Dashboard",
      "Employees",
      "Joining shop",
      "Leave Management",
      "Holiday",
      "Daily Attendance",
      "Payroll",
      "Roster",
      "Admin advanced",
    ],
  },
  {
    id: "inventory",
    name: "SNACKS INVENTRY",
    pages: [
      "Dashboard",
      "Form Entry",
      "Stock Ledger",
      "Master Items",
      "Users Management",
    ],
  },
  {
    id: "petty-cash",
    name: "Petty Cash",
    pages: [
      "Dashboard",
      "Form Entry",
      "Counter 1",
      "Counter 2",
      "Counter 3",
      "Financial Reports",
    ],
  },
  {
    id: "purchase",
    name: "Purchase System",
    pages: [
      "Dashboard",
      "Purchase Report",
      "Indent",
      "Approval",
      "PO",
      "PO History",
      "Orders Pipeline",
      "Trader",
      "Transporter",
      "Receiving",
      "Settings",
    ],
  },
  {
    id: "whatsapp",
    name: "WhatsApp Broadcast",
    pages: ["Broadcast"],
  },
  {
    id: "business-overview",
    name: "Business overview",
    sections: [
      {
        title: "BUSINESS OVERVIEW MODULES",
        pages: ["Scheme Discussions", "Trader Invoices", "Shop Visit"],
      },
      {
        title: "FEEDBACK MODULE",
        pages: [
          "Customer Feedback",
          "Assigned Complaints",
          "Complaint Resolution",
        ],
      },
      {
        title: "HELP CENTER MODULE",
        pages: ["All Tickets", "Follow-Up", "Completed"],
      },
      {
        title: "GIFT STOCK MODULE",
        pages: [
          "Dashboard",
          "Stock In",
          "Stock Out",
          "Current Stock",
          "Item Master",
          "Trader Master",
        ],
      },
      {
        title: "DOCUMENT MANAGER MODULE",
        pages: [
          "Dashboard",
          "All Documents",
          "Add Document",
          "Renewal Tracker",
          "Shared History",
          "Masters & Setup",
          "Document Manager",
        ],
      },
    ],
  },
  {
    id: "sale-analytics",
    name: "Sale Analytics",
    pages: ["Dashboard"],
  },
  {
    id: "stock-report",
    pageLabels: { "Brand Wise Sales": "Monthly Sales Report", "Stock Report": "Stock Balance Report" },
    name: "IMS Liquor",
    pages: ["Stock Balance Sheet", "Valuation Report", "Current Stock", "Brand Wise Sales", "Stock Report", "Not Sold Stock", "Req Stock Report", "BIO order dashboard"],
  },
];

export default function MasterSetting() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showPassword, setShowPassword] = useState({});
  const [toastMessage, setToastMessage] = useState(null);
  const [availableShops, setAvailableShops] = useState([]);

  // Modal / Editing state
  const [editingUser, setEditingUser] = useState(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [shopNameInput, setShopNameInput] = useState("");
  const [accessPermissions, setAccessPermissions] = useState({});
  const [jsonMode, setJsonMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState("[]");
  const [jsonError, setJsonError] = useState("");
  const [saving, setSaving] = useState(false);

  const showToast = (msg, type = "info") => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Fetch users on load
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .order("user_name", { ascending: true });

      if (error) {
        console.error("Error fetching users:", error);
        showToast(`Error fetching users: ${error.message}`, "error");
      } else {
        setUsers(data || []);
      }
    } catch (err) {
      console.error("Exception fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch shops from database table
  const fetchShops = async () => {
    try {
      const { data, error } = await supabase
        .from("shop")
        .select("shop_name")
        .order("shop_name", { ascending: true });
      if (!error && data) {
        const names = data.map((s) => s.shop_name).filter(Boolean);
        setAvailableShops(names);
      }
    } catch (err) {
      console.error("Exception fetching shops:", err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchShops();
  }, []);

  const selectedShopsList = shopNameInput
    ? shopNameInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const handleToggleShop = (shopName) => {
    let updated;
    if (selectedShopsList.includes(shopName)) {
      updated = selectedShopsList.filter((s) => s !== shopName);
    } else {
      updated = [...selectedShopsList, shopName];
    }
    setShopNameInput(updated.join(", "));
  };

  const handleSelectAllShops = () => {
    if (selectedShopsList.length === availableShops.length) {
      setShopNameInput("");
    } else {
      setShopNameInput(availableShops.join(", "));
    }
  };

  const togglePasswordVisibility = (userId) => {
    setShowPassword((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleDeleteUser = async (userToDelete) => {
    const name = userToDelete.user_name || userToDelete.username || "this user";
    const ok = await showConfirm({
      title: "Delete User",
      message: `Are you sure you want to delete user "${name}"? This action cannot be undone.`,
      confirmText: "Delete",
      type: "danger"
    });
    if (!ok) return;

    try {
      const { error } = await supabase
        .from("users")
        .delete()
        .eq("id", userToDelete.id);

      if (error) {
        showToast(`Failed to delete user: ${error.message}`, "error");
      } else {
        showToast(`User "${name}" deleted successfully!`, "success");
        fetchUsers();
      }
    } catch (err) {
      console.error("Error deleting user:", err);
      showToast("Unexpected error deleting user", "error");
    }
  };

  // Open Edit User Modal
  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setPasswordInput(user.password || "");
    setShopNameInput(user.shop_name || "");

    // Parse master_user_system_page_access
    let permObj = {};
    const rawVal = user.master_user_system_page_access;
    let parsed = rawVal;

    if (typeof rawVal === "string") {
      try {
        parsed = JSON.parse(rawVal);
      } catch (e) {
        parsed = [];
      }
    }

    if (Array.isArray(parsed)) {
      parsed.forEach((item) => {
        if (typeof item === "string") {
          permObj[item] = item;
        }
      });
    } else if (parsed && typeof parsed === "object") {
      permObj = { ...parsed };
    } else if (Array.isArray(user.page_access)) {
      user.page_access.forEach((p) => {
        const key = `checklist.${p}.modify`;
        permObj[key] = key;
      });
    }

    setAccessPermissions(permObj);
    const initialArray = Object.keys(permObj);
    setRawJsonText(JSON.stringify(initialArray, null, 2));
    setJsonMode(false);
    setJsonError("");
  };

  // Permission Key Helpers
  const getPageLevel = (systemId, pageName) => {
    if (accessPermissions[`${systemId}.${pageName}.modify`]) return "modify";
    if (accessPermissions[`${systemId}.${pageName}.view`]) return "view";
    return "none";
  };

  const setPageLevel = (systemId, pageName, level) => {
    const viewKey = `${systemId}.${pageName}.view`;
    const modifyKey = `${systemId}.${pageName}.modify`;
    const updated = { ...accessPermissions };

    delete updated[viewKey];
    delete updated[modifyKey];

    if (level === "view") {
      updated[viewKey] = viewKey;
    } else if (level === "modify") {
      updated[modifyKey] = modifyKey;
    }

    setAccessPermissions(updated);
    setRawJsonText(JSON.stringify(Object.keys(updated), null, 2));
  };

  const handleJsonChange = (val) => {
    setRawJsonText(val);
    try {
      const parsed = JSON.parse(val);
      let updated = {};
      if (Array.isArray(parsed)) {
        parsed.forEach((k) => {
          updated[k] = k;
        });
      } else if (parsed && typeof parsed === "object") {
        updated = { ...parsed };
      }
      setAccessPermissions(updated);
      setJsonError("");
    } catch (err) {
      setJsonError("Invalid JSON format");
    }
  };

  // Save changes to database
  const handleSaveUser = async () => {
    if (!editingUser) return;
    setSaving(true);

    const finalAccess = Object.keys(accessPermissions);

    const shopVal = shopNameInput.trim() || null;
    try {
      const { error } = await supabase
        .from("users")
        .update({
          password: passwordInput,
          shop_name: shopVal,
          user_access: shopVal,
          master_user_system_page_access: finalAccess,
        })
        .eq("id", editingUser.id);

      if (error) {
        showToast(`Failed to update user: ${error.message}`, "error");
      } else {
        showToast(
          `User ${editingUser.user_name || editingUser.username} updated successfully!`,
          "success",
        );
        setEditingUser(null);
        fetchUsers();
      }
    } catch (err) {
      console.error("Update error:", err);
      showToast("Unexpected error during update", "error");
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const name = (u.user_name || u.username || "").toLowerCase();
    return name.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="min-w-0 text-[#1E293B] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3 rounded border text-xs font-bold uppercase tracking-wider shadow-xl transition-all ${
            toastMessage.type === "error"
              ? "bg-red-950 text-red-100 border-red-800"
              : "bg-slate-800 text-white border-[#4353FF]"
          }`}
        >
          {toastMessage.msg}
        </div>
      )}

      {/* Header Banner - Drinqkart Home Styling */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#4353FF]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-lg font-sans text-[#1E293B] font-bold tracking-wide">
            Master Settings & System Access
          </h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-white text-xs font-bold font-mono rounded-full border border-[#4353FF]/30 shadow-sm">
            Total Users: {users.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-[#3544D9] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors border border-[#4353FF]/30 shadow-sm"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Search Filter & Count Summary */}
      <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
        <div className="relative max-w-md flex-1 min-w-[240px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E293B]/40"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by username..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs text-[#1E293B] placeholder-[#1E293B]/40 focus:outline-none focus:border-[#4353FF] transition-colors shadow-xs font-medium"
          />
        </div>
        <div className="text-xs font-bold text-[#1E293B]/70 px-1 font-mono">
          Showing{" "}
          <span className="text-[#4353FF] font-extrabold">
            {filteredUsers.length}
          </span>{" "}
          of{" "}
          <span className="text-[#1E293B] font-extrabold">{users.length}</span>{" "}
          users
        </div>
      </div>

      {/* Users Table with Actions in Column 1 */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 border-b border-[#1E293B] uppercase font-sans text-white tracking-[0.15em] text-[10.5px]">
                <th className="py-4 px-4 w-28">Actions</th>
                <th className="py-4 px-4">User Name</th>
                <th className="py-4 px-4">Role</th>
                <th className="py-4 px-4">Shop Access (shop_name)</th>
                <th className="py-4 px-4">Password</th>
                <th className="py-4 px-4">Master System Page Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]/10">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-16 text-center text-[#1E293B]/50"
                  >
                    <RefreshCw
                      size={24}
                      className="animate-spin mx-auto mb-3 text-[#4353FF]"
                    />
                    <span className="uppercase tracking-wider text-xs font-bold">
                      Loading User Directory...
                    </span>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-16 text-center text-[#1E293B]/50 font-sans"
                  >
                    No users found matching your search term.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const name = u.user_name || u.username || "N/A";
                  const isPassVisible = !!showPassword[u.id];

                  // Parse master access tags
                  let accessKeys = [];
                  if (u.master_user_system_page_access) {
                    let raw = u.master_user_system_page_access;
                    if (typeof raw === "string") {
                      try {
                        raw = JSON.parse(raw);
                      } catch (e) {
                        raw = [];
                      }
                    }
                    if (Array.isArray(raw)) {
                      accessKeys = raw;
                    } else if (raw && typeof raw === "object") {
                      accessKeys = Object.keys(raw);
                    }
                  }

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      {/* Column 1: Actions */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="px-3.5 py-1.5 bg-[#4353FF] hover:bg-[#3544D9] text-white font-bold text-[10.5px] uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Edit3 size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-[10.5px] uppercase tracking-wider transition-colors inline-flex items-center gap-1 shadow-xs cursor-pointer"
                            title="Delete User"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>

                      {/* Column 2: User Name */}
                      <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-800 text-white border border-[#4353FF]/30 flex items-center justify-center font-bold text-[10px] uppercase">
                            {name.slice(0, 2)}
                          </div>
                          <span className="font-sans text-sm">{name}</span>
                        </div>
                      </td>

                      {/* Column 3: Role */}
                      <td className="py-3.5 px-4 capitalize font-medium text-[#1E293B]/70">
                        <span className="px-2.5 py-1 bg-[#F8FAFC] border border-[#1E293B]/15 rounded text-[10px] font-bold uppercase tracking-wider text-[#1E293B]">
                          {u.role || "user"}
                        </span>
                      </td>

                      {/* Column 4: Shop Access (shop_name) */}
                      <td className="py-3.5 px-4 font-medium text-[#1E293B]">
                        {u.shop_name ? (
                          <span className="px-2.5 py-1 bg-[#4353FF]/15 border border-[#4353FF]/40 rounded text-[10.5px] font-semibold font-mono text-[#1E293B]">
                            {u.shop_name}
                          </span>
                        ) : (
                          <span className="text-[#1E293B]/40 italic text-[11px]">
                            N/A
                          </span>
                        )}
                      </td>

                      {/* Column 5: Password */}
                      <td className="py-3.5 px-4 font-mono">
                        <div className="flex items-center gap-2">
                          <span className="text-[#1E293B] font-medium">
                            {isPassVisible ? u.password : "••••••••"}
                          </span>
                          <button
                            onClick={() => togglePasswordVisibility(u.id)}
                            className="text-[#1E293B]/40 hover:text-[#4353FF] p-1 transition-colors"
                            title={
                              isPassVisible ? "Hide Password" : "Show Password"
                            }
                          >
                            {isPassVisible ? (
                              <EyeOff size={14} />
                            ) : (
                              <Eye size={14} />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Column 6: Master System Page Access */}
                      <td className="py-3.5 px-4 max-w-md">
                        {accessKeys.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar">
                            {accessKeys.map((key) => {
                              const isModify = key.endsWith(".modify");
                              return (
                                <span
                                  key={key}
                                  className={`px-2 py-0.5 border rounded text-[10px] font-mono font-medium ${
                                    isModify
                                      ? "bg-[#4353FF]/15 text-[#1E293B] border-[#4353FF]/40 font-bold"
                                      : "bg-[#1E293B]/5 text-[#1E293B] border-slate-200"
                                  }`}
                                >
                                  {key}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[#1E293B]/40 italic text-[11px]">
                            No permissions configured
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- Edit User Modal --- */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-[#1E293B]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <span className="text-[#4353FF] uppercase tracking-[0.25em] text-[9.5px] font-bold block mb-1">
                  Access Management
                </span>
                <h3 className="text-xl font-sans font-bold text-[#1E293B] flex items-center gap-2">
                  <UserCheck size={20} className="text-[#4353FF]" />
                  Edit User Access:{" "}
                  {editingUser.user_name || editingUser.username}
                </h3>
              </div>

              <button
                onClick={() => setEditingUser(null)}
                className="text-[#1E293B]/40 hover:text-[#1E293B] p-2 rounded hover:bg-[#1E293B]/5 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
              {/* Credentials Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F8FAFC] p-5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1E293B]/60 mb-1.5">
                    User Name
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editingUser.user_name || editingUser.username || ""}
                    className="w-full bg-[#1E293B]/5 border border-slate-200 text-[#1E293B] px-3.5 py-2.5 text-xs font-semibold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1E293B]/60 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter user password"
                      className="w-full bg-white border border-slate-200 rounded-2xl text-[#1E293B] px-3.5 py-2.5 text-xs font-mono font-medium focus:outline-none focus:border-[#4353FF]"
                    />
                    <Key
                      size={14}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1E293B]/30 pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* Shop Access (user_access) Section - Multi-shop access across all systems */}
              <div className="p-4 bg-white border border-[#4353FF]/40 rounded-xl shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] font-sans flex items-center gap-2">
                    <Building size={16} className="text-[#4353FF]" />
                    Shop Access (
                    <code className="font-mono text-[#3544D9] lowercase">
                      user_access
                    </code>
                    )
                  </label>
                  {availableShops.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllShops}
                      className="text-[10px] font-bold text-[#4353FF] hover:underline uppercase tracking-wider cursor-pointer"
                    >
                      {selectedShopsList.length === availableShops.length
                        ? "Deselect All"
                        : "Select All Shops"}
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 font-medium">
                  Select allowed shop locations for multi-shop system access (stored in{" "}
                  <code className="font-mono font-bold text-[#1E293B]">
                    user_access
                  </code>
                  ):
                </p>

                {/* Dynamic Shop Badges / Checkboxes from 'shop' table */}
                {availableShops.length > 0 ? (
                  <div className="flex flex-wrap gap-2 py-1 max-h-36 overflow-y-auto custom-scrollbar bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {availableShops.map((shop) => {
                      const isSelected = selectedShopsList.includes(shop);
                      return (
                        <button
                          key={shop}
                          type="button"
                          onClick={() => handleToggleShop(shop)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                            isSelected
                              ? "bg-[#1E293B] text-[#4353FF] border-[#4353FF] shadow-xs"
                              : "bg-white text-slate-700 border-slate-300 hover:border-[#4353FF]/60 hover:bg-slate-100"
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] font-bold ${
                              isSelected
                                ? "bg-[#4353FF] text-white border-[#4353FF]"
                                : "border-slate-400 bg-white"
                            }`}
                          >
                            {isSelected && "✓"}
                          </span>
                          <span>{shop}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400 italic">
                    Loading options from shop table...
                  </div>
                )}

                {/* Comma-Separated Text Input */}
                <div className="pt-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Assigned Shop Locations (Comma-separated text)
                  </label>
                  <input
                    type="text"
                    value={shopNameInput}
                    onChange={(e) => setShopNameInput(e.target.value)}
                    placeholder="e.g. BALAJI, FRIENDS, KUNAL ULWE"
                    className="w-full bg-slate-50 border border-slate-300 text-[#1E293B] px-3.5 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-[#4353FF] focus:bg-white rounded-md transition-colors shadow-xs"
                  />
                </div>
              </div>

              {/* Permission Mode Switch */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                      master_user_system_page_access
                    </h4>
                    <p className="text-[11px] text-[#1E293B]/60 mt-0.5">
                      Set permission level per page:{" "}
                      <code className="font-mono text-[#4353FF] font-bold">
                        .view
                      </code>{" "}
                      or{" "}
                      <code className="font-mono text-[#4353FF] font-bold">
                        .modify
                      </code>
                    </p>
                  </div>
                </div>

                {/* Interactive UI - One Row Per Page */}
                <div className="space-y-6 border border-slate-200 p-5 bg-white">
                  {AVAILABLE_SYSTEMS.map((sys) => (
                    <div
                      key={sys.id}
                      className="space-y-3 border-b border-slate-200 pb-5 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-sans font-bold text-[#1E293B] uppercase tracking-wider bg-[#F8FAFC] border border-slate-200 px-3 py-1">
                          {sys.name} (
                          <span className="font-mono text-[#4353FF] font-bold">
                            {sys.id}
                          </span>
                          )
                        </span>
                      </div>

                      {/* One Row Per Page List */}
                      <div className="space-y-3 pt-1">
                        {(sys.sections || [{ title: null, pages: sys.pages || [] }]).map((sec, secIdx) => (
                          <div key={secIdx} className="space-y-2">
                            {sec.title && (
                              <div className="flex items-center gap-2 border-l-4 border-[#4353FF] bg-[#4353FF]/10 px-3 py-1.5 rounded-r-md mt-2">
                                <span className="text-[11px] font-black text-[#1E293B] uppercase tracking-wider font-sans">
                                  {sec.title}
                                </span>
                              </div>
                            )}
                            {sec.pages.map((pg) => {
                              const currentLevel = getPageLevel(sys.id, pg);

                              return (
                                <div
                                  key={pg}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#F8FAFC] border border-slate-200 hover:border-[#4353FF]/40 transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#4353FF] shrink-0" />
                                    <span className="text-xs font-sans font-bold text-[#1E293B] truncate">
                                      {sys.pageLabels?.[pg] ?? pg}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1 bg-white p-1 border border-slate-200 shadow-xs shrink-0">
                                    {/* None Button */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPageLevel(sys.id, pg, "none")
                                      }
                                      className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                        currentLevel === "none"
                                          ? "bg-[#1E293B]/10 text-[#1E293B] font-bold border border-slate-200"
                                          : "text-[#1E293B]/50 hover:text-[#1E293B]"
                                      }`}
                                    >
                                      None
                                    </button>

                                    {/* View Button */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPageLevel(sys.id, pg, "view")
                                      }
                                      className={`px-3 py-1 text-[10px] font-mono font-bold transition-all cursor-pointer ${
                                        currentLevel === "view"
                                          ? "bg-[#1E293B] text-white font-bold shadow-sm"
                                          : "text-[#1E293B]/60 hover:text-[#1E293B]"
                                      }`}
                                    >
                                      .view
                                    </button>

                                    {/* Modify Button */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPageLevel(sys.id, pg, "modify")
                                      }
                                      className={`px-3 py-1 text-[10px] font-mono font-bold transition-all cursor-pointer ${
                                        currentLevel === "modify"
                                          ? "bg-[#4353FF] text-white font-bold shadow-sm"
                                          : "text-[#1E293B]/60 hover:text-[#1E293B]"
                                      }`}
                                    >
                                      .modify
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-5 py-2.5 bg-white hover:bg-gray-100 text-[#1E293B] border border-slate-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveUser}
                disabled={saving}
                className="px-6 py-2.5 bg-[#4353FF] hover:bg-[#3544D9] text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 shadow-sm"
              >
                <Save size={14} />
                <span>{saving ? "Saving..." : "Save User Access"}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
