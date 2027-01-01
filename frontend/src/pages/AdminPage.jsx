import { useEffect, useState } from "react";
import { api, getCachedProducts } from "../api.js";
import AdminProfileTab from "../components/AdminProfileTab.jsx";
import CatalogListingPanel from "../components/CatalogListingPanel.jsx";
import DeliveryPartnersTab from "../components/DeliveryPartnersTab.jsx";
import HeaderProductsTab from "../components/HeaderProductsTab.jsx";
import RatingsTab from "../components/RatingsTab.jsx";
import SiteEditorTab from "../components/SiteEditorTab.jsx";
import { AdminDashboardSkeleton } from "../components/Skeletons.jsx";
import VisitorAnalyticsTab from "../components/VisitorAnalyticsTab.jsx";
import NotFoundPage from "./NotFoundPage.jsx";
import { formatINR } from "../data/siteConfig.js";
import { loadRemoteSiteSettings, saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";
import { brandConfirm, brandPrompt } from "../utils/brandDialog.js";
import {
  doesPartnerMatchOrder,
  findMatchingPartner,
  getAssignedPartnerId,
  getOrderPaymentMode,
  isOrderDelivered,
  normalizePin,
} from "../utils/deliveryHelpers.js";
import { getProductVideoUrl, getYouTubeEmbedUrl } from "../utils/videoHelpers.js";

const ADMIN_TOKEN_KEY = "rebikon_admin_token_v1";
const ADMIN_UNLOCK_KEY = "majama_admin_unlocked_v1";
const ADMIN_ACCESS_KEY = "majama7359";

const ORDER_STATUSES = [
  "payment_pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES = [
  "awaiting_payment",
  "pending_cod",
  "paid",
  "voided",
];

function compressImageFile(file, maxSize = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function isBackendSkincarePlaceholder(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return false;
  const cleaned = lines.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean);
  return (
    cleaned.length === 2 &&
    cleaned[0] === "apply evenly to clean skin." &&
    cleaned[1] === "use daily for best results."
  );
}

function makeShortSlug(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 48).replace(/-$/g, "") || `product-${Math.random().toString(36).slice(2, 6)}`;
}

function isLocalWindowsPath(value) {
  const v = (value || "").trim();
  return /^[a-zA-Z]:\\/.test(v) || v.startsWith("file://");
}

function SafeThumb({ src, fallbacks = [], alt, size = 60 }) {
  const candidates = [src, ...fallbacks]
    .map((u) => (typeof u === "string" ? u.trim() : ""))
    .filter((u, i, arr) => Boolean(u) && arr.indexOf(u) === i);
  const [failedUrls, setFailedUrls] = useState([]);
  const activeSrc = candidates.find((u) => !failedUrls.includes(u)) || "";

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        overflow: "hidden",
        border: "1px solid var(--line)",
        background: "var(--surface)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 10,
        color: "var(--mute)",
        flexShrink: 0,
      }}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={alt}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          onError={() =>
            setFailedUrls((prev) =>
              prev.includes(activeSrc) ? prev : [...prev, activeSrc],
            )
          }
        />
      ) : (
        "No Img"
      )}
    </div>
  );
}

function removePhotoSlotAt(list, index) {
  const next = list.filter((_, i) => i !== index);
  return next.length > 0 ? next : [""];
}

function promotePhotoToCover(list, index) {
  if (index <= 0 || index >= list.length) return list;
  const copy = [...list];
  const [picked] = copy.splice(index, 1);
  copy.unshift(picked);
  return copy;
}

const ORDER_PROCESS_TABS = [
  { id: "pending", label: "Pending", statuses: ["payment_pending", "confirmed"] },
  { id: "ready", label: "Ready to Ship", statuses: ["processing"] },
  { id: "shipped", label: "Shipped", statuses: ["shipped"] },
  { id: "delivered", label: "Delivered", statuses: ["delivered"] },
  { id: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { id: "all", label: "All", statuses: null },
];

function getOrderTab(status) {
  const s = (status || "confirmed").toLowerCase();
  if (s === "processing") return "ready";
  if (s === "shipped") return "shipped";
  if (s === "delivered") return "delivered";
  if (s === "cancelled") return "cancelled";
  return "pending";
}

export default function AdminPage() {
  const [token, setToken] = useState(() => {
    try {
      return window.localStorage.getItem(ADMIN_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });
  const [tab, setTab] = useState("orders");
  const [orderTab, setOrderTab] = useState("pending");
  const [ordersUnlocked, setOrdersUnlocked] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderPartnerFilter, setOrderPartnerFilter] = useState("all");
  const [bulkPin, setBulkPin] = useState("");
  const [bulkPartnerId, setBulkPartnerId] = useState("");
  const [selectDeleteMode, setSelectDeleteMode] = useState(false);
  const [selectedOrderNums, setSelectedOrderNums] = useState([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteCodeInput, setDeleteCodeInput] = useState("");
  const [deleteCodeError, setDeleteCodeError] = useState("");
  const [changeCodeModalOpen, setChangeCodeModalOpen] = useState(false);
  const [changeCodeForm, setChangeCodeForm] = useState({ current: "", next: "", confirm: "" });
  const [changeCodeError, setChangeCodeError] = useState("");
  const [resetCodeMode, setResetCodeMode] = useState(false);
  const [resetAdminForm, setResetAdminForm] = useState({ username: "", password: "" });
  const [resetBusy, setResetBusy] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoreCodeInput, setRestoreCodeInput] = useState("");
  const [restoreCodeError, setRestoreCodeError] = useState("");
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotChannel, setForgotChannel] = useState("email");
  const [forgotTarget, setForgotTarget] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotMsg, setForgotMsg] = useState("");

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [adminCatScroll, setAdminCatScroll] = useState(true);
  const [adminCatUiMode, setAdminCatUiMode] = useState("pills"); // "pills" | "dropdown"
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [adminUnlocked, setAdminUnlocked] = useState(() => {
    try {
      const key = new URLSearchParams(window.location.search).get("key");
      if (key === ADMIN_ACCESS_KEY) {
        window.localStorage.setItem(ADMIN_UNLOCK_KEY, "1");
        window.history.replaceState({}, "", "/admin");
        return true;
      }
      if (window.localStorage.getItem(ADMIN_UNLOCK_KEY) === "1") return true;
      if (window.localStorage.getItem(ADMIN_TOKEN_KEY)) return true;
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    if (!adminUnlocked && !token) {
      document.body.classList.remove("admin-app-mode");
      return undefined;
    }
    document.body.classList.add("admin-app-mode");
    return () => {
      document.body.classList.remove("admin-app-mode");
    };
  }, [adminUnlocked, token]);

  const siteSettings = useSiteSettings();
  const categories = Array.isArray(siteSettings.categories)
    ? siteSettings.categories
    : [];
  const productCategories = siteSettings.productCategories || {};
  const deliveryPartners = Array.isArray(siteSettings.deliveryPartners)
    ? siteSettings.deliveryPartners
    : [];
  const orderAssignments = siteSettings.orderAssignments || {};
  const deletedOrderNumbers = Array.isArray(siteSettings.deletedOrderNumbers)
    ? siteSettings.deletedOrderNumbers
    : [];
  const activeDeleteCode = String(siteSettings.orderDeleteCode || "1234");
  const visibleOrders = orders.filter(
    (o) => !deletedOrderNumbers.includes(o.orderNumber),
  );

  function toggleSelectOrder(orderNumber) {
    setSelectedOrderNums((prev) =>
      prev.includes(orderNumber)
        ? prev.filter((n) => n !== orderNumber)
        : [...prev, orderNumber],
    );
  }

  function handleConfirmSecureDelete(e) {
    e.preventDefault();
    if (selectedOrderNums.length === 0) {
      setDeleteModalOpen(false);
      return;
    }
    if (deleteCodeInput.trim() !== activeDeleteCode) {
      setDeleteCodeError("Wrong security code! Orders were NOT deleted.");
      return;
    }
    const nextDeleted = Array.from(
      new Set([...deletedOrderNumbers, ...selectedOrderNums]),
    );
    const nextAssignments = { ...(siteSettings.orderAssignments || {}) };
    const nextPayments = { ...(siteSettings.deliveryPayments || {}) };
    selectedOrderNums.forEach((num) => {
      delete nextAssignments[num];
      delete nextPayments[num];
    });
    try {
      saveSiteSettings({
        ...siteSettings,
        deletedOrderNumbers: nextDeleted,
        orderAssignments: nextAssignments,
        deliveryPayments: nextPayments,
      });
      setError("");
      setNotice(
        `Safely deleted ${selectedOrderNums.length} order(s) from history.`,
      );
      setSelectedOrderNums([]);
      setSelectDeleteMode(false);
      setDeleteModalOpen(false);
      setDeleteCodeInput("");
      setDeleteCodeError("");
    } catch (err) {
      setDeleteCodeError(err.message);
    }
  }

  async function handleSaveNewDeleteCode(e) {
    e.preventDefault();
    setChangeCodeError("");
    const nextCode = changeCodeForm.next.trim();
    if (nextCode.length < 4) {
      setChangeCodeError("New security code must be at least 4 characters.");
      return;
    }
    if (nextCode !== changeCodeForm.confirm.trim()) {
      setChangeCodeError("New code and confirm code do not match.");
      return;
    }

    if (resetCodeMode) {
      const u = resetAdminForm.username.trim();
      const p = resetAdminForm.password;
      if (!u || !p) {
        setChangeCodeError("Enter your Admin Username and Password to reset the code.");
        return;
      }
      setResetBusy(true);
      try {
        const res = await api.adminLogin(u, p);
        if (res?.token) {
          setToken(res.token);
          try {
            window.localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
          } catch {
            // Ignore storage errors
          }
        }
        saveSiteSettings({
          ...siteSettings,
          orderDeleteCode: nextCode,
          orderDeleteCodeCustomized: true,
        });
        setChangeCodeModalOpen(false);
        setResetCodeMode(false);
        setResetAdminForm({ username: "", password: "" });
        setChangeCodeForm({ current: "", next: "", confirm: "" });
        setChangeCodeError("");
        setNotice("Security delete code reset successfully via Admin verification!");
      } catch {
        setChangeCodeError("Wrong Admin Username or Password! Cannot reset security code.");
      } finally {
        setResetBusy(false);
      }
      return;
    }

    if (changeCodeForm.current.trim() !== activeDeleteCode) {
      setChangeCodeError("Current security code is wrong. Use 'Forgot Code?' below to reset with Admin Login.");
      return;
    }
    try {
      saveSiteSettings({
        ...siteSettings,
        orderDeleteCode: nextCode,
        orderDeleteCodeCustomized: true,
      });
      setChangeCodeModalOpen(false);
      setChangeCodeForm({ current: "", next: "", confirm: "" });
      setChangeCodeError("");
      setNotice("Security delete code updated successfully!");
    } catch (err) {
      setChangeCodeError(err.message);
    }
  }

  function handleConfirmRestoreOrders(e) {
    e.preventDefault();
    if (restoreCodeInput.trim() !== activeDeleteCode) {
      setRestoreCodeError("Wrong security code! Cannot restore.");
      return;
    }
    const count = deletedOrderNumbers.length;
    try {
      saveSiteSettings({ ...siteSettings, deletedOrderNumbers: [] });
      setRestoreModalOpen(false);
      setRestoreCodeInput("");
      setRestoreCodeError("");
      setNotice(`Restored ${count} deleted order(s) back to Order History!`);
    } catch (err) {
      setRestoreCodeError(err.message);
    }
  }

  function handleAssignOrder(orderNumber, partnerId) {
    const nextAssignments = { ...orderAssignments };
    if (!partnerId) {
      delete nextAssignments[orderNumber];
    } else {
      nextAssignments[orderNumber] = {
        partnerId,
        assignedAt: new Date().toISOString(),
      };
    }
    try {
      saveSiteSettings({ ...siteSettings, orderAssignments: nextAssignments });
      const pName = deliveryPartners.find((p) => p.id === partnerId)?.name;
      setError("");
      setNotice(
        partnerId
          ? `Assigned ${orderNumber} to ${pName || "Delivery Partner"}.`
          : `Removed delivery partner assignment from ${orderNumber}.`,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleBulkAssignByPin(pin, partnerId) {
    const cleanPin = normalizePin(pin);
    if (!cleanPin || !partnerId) {
      setError("Please select both a PIN code and a Delivery Partner.");
      return;
    }
    const matching = orders.filter(
      (o) =>
        (o.orderStatus || "").toLowerCase() !== "cancelled" &&
        !isOrderDelivered(o, siteSettings) &&
        normalizePin(o.address?.pincode) === cleanPin,
    );
    if (matching.length === 0) {
      setError(`No active orders found for PIN ${cleanPin}.`);
      return;
    }
    const nextAssignments = { ...orderAssignments };
    const now = new Date().toISOString();
    matching.forEach((o) => {
      nextAssignments[o.orderNumber] = { partnerId, assignedAt: now };
    });
    try {
      saveSiteSettings({ ...siteSettings, orderAssignments: nextAssignments });
      const pName = deliveryPartners.find((p) => p.id === partnerId)?.name;
      setError("");
      setNotice(
        `Assigned ${matching.length} order(s) in PIN ${cleanPin} to ${pName || "partner"}!`,
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleAutoAssignAllMatching() {
    const nextAssignments = { ...orderAssignments };
    const now = new Date().toISOString();
    let count = 0;
    orders.forEach((o) => {
      if (
        (o.orderStatus || "").toLowerCase() === "cancelled" ||
        isOrderDelivered(o, siteSettings) ||
        getAssignedPartnerId(o, siteSettings)
      ) {
        return;
      }
      const match = findMatchingPartner(deliveryPartners, o);
      if (match) {
        nextAssignments[o.orderNumber] = { partnerId: match.partner.id, assignedAt: now };
        count++;
      }
    });
    if (count === 0) {
      setError("No unassigned active orders matched any partner's PIN code / Area.");
      return;
    }
    try {
      saveSiteSettings({ ...siteSettings, orderAssignments: nextAssignments });
      setError("");
      setNotice(`Auto-assigned ${count} order(s) by matching PIN code / Area!`);
    } catch (err) {
      setError(err.message);
    }
  }
  const [newCategoryName, setNewCategoryName] = useState("");
  const [adminCategoryFilter, setAdminCategoryFilter] = useState("All");
  const [adminProductSearch, setAdminProductSearch] = useState("");
  const [categoriesUnlocked, setCategoriesUnlocked] = useState(false);
  const [listingMode, setListingMode] = useState("single"); // "single" | "catalog"

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    originalPrice: "",
    volume: "100 g",
    sku: "",
    stock: "50",
    category: "",
    tagline: "",
    benefit: "",
    shortDescription: "",
    description: "",
    aboutItems: "",
    benefitsText: "",
    howToUseText: "",
    badgesText: "Made in India, Cruelty Free",
  });
  const [editingSlug, setEditingSlug] = useState(null);
  const [photoUrls, setPhotoUrls] = useState([""]);
  const [productVideoUrl, setProductVideoUrl] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [activeSectionTab, setActiveSectionTab] = useState("benefits");
  const [sectionOverride, setSectionOverride] = useState({
    hideBenefits: false,
    hideBenefitsEyebrow: false,
    hideBenefitsTitle: false,
    benefitsEyebrow: "",
    benefitsTitle: "",
    hideIngredients: false,
    hideIngredientsEyebrow: false,
    hideIngredientsTitle: false,
    ingredientsEyebrow: "",
    ingredientsTitle: "",
    hideHowToUse: false,
    hideHowToUseEyebrow: false,
    hideHowToUseTitle: false,
    howToUseEyebrow: "",
    howToUseTitle: "",
    hideDescription: false,
    hideDescriptionTitle: false,
    hideSpecsTitle: false,
    descriptionTitle: "",
    specsTitle: "",
    hideReviews: false,
    hideReviewsEyebrow: false,
    hideReviewsTitle: false,
    reviewsEyebrow: "",
    reviewsTitle: "",
  });

  function resetSectionOverride() {
    setSectionOverride({
      hideBenefits: false,
      hideBenefitsEyebrow: false,
      hideBenefitsTitle: false,
      benefitsEyebrow: "",
      benefitsTitle: "",
      hideIngredients: false,
      hideIngredientsEyebrow: false,
      hideIngredientsTitle: false,
      ingredientsEyebrow: "",
      ingredientsTitle: "",
      hideHowToUse: false,
      hideHowToUseEyebrow: false,
      hideHowToUseTitle: false,
      howToUseEyebrow: "",
      howToUseTitle: "",
      hideDescription: false,
      hideDescriptionTitle: false,
      hideSpecsTitle: false,
      descriptionTitle: "",
      descriptionImage: "",
      specsTitle: "",
      hideReviews: false,
      hideReviewsEyebrow: false,
      hideReviewsTitle: false,
      reviewsEyebrow: "",
      reviewsTitle: "",
    });
  }

  function handleAddCategory(e) {
    e?.preventDefault();
    const cleaned = newCategoryName.trim();
    if (!cleaned) return;
    if (categories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setNotice(`Category "${cleaned}" already exists.`);
      return;
    }
    saveSiteSettings({
      ...siteSettings,
      categories: [...categories, cleaned],
    });
    setNewCategoryName("");
    setNotice(`Added category "${cleaned}".`);
  }

  async function handleRemoveCategory(cat) {
    const usedCount = products.filter((p) => productCategories[p.slug] === cat).length;
    const msg =
      usedCount > 0
        ? `Delete category "${cat}"?\n\n${usedCount} product(s) currently use this category and will become Uncategorized.`
        : `Delete category "${cat}"?`;
    if (!(await brandConfirm(msg, { title: "Delete Category", confirmText: "Delete" }))) return;
    const nextMap = { ...productCategories };
    Object.keys(nextMap).forEach((slug) => {
      if (nextMap[slug] === cat) delete nextMap[slug];
    });
    saveSiteSettings({
      ...siteSettings,
      categories: categories.filter((c) => c !== cat),
      productCategories: nextMap,
    });
    if (adminCategoryFilter === cat) setAdminCategoryFilter("All");
    setNotice(`Removed category "${cat}".`);
  }

  function handleAssignProductCategory(slug, categoryName) {
    const nextMap = { ...productCategories };
    if (categoryName) {
      nextMap[slug] = categoryName;
    } else {
      delete nextMap[slug];
    }
    saveSiteSettings({
      ...siteSettings,
      productCategories: nextMap,
    });
    setNotice(`Updated category to "${categoryName || "Uncategorized"}".`);
  }

  function resetProductForm() {
    setEditingSlug(null);
    setNewProduct({
      name: "",
      price: "",
      originalPrice: "",
      volume: "100 g",
      sku: "",
      stock: "50",
      category: "",
      tagline: "",
      benefit: "",
      shortDescription: "",
      description: "",
      aboutItems: "",
      benefitsText: "",
      howToUseText: "",
      badgesText: "",
    });
    setPhotoUrls([""]);
    setProductVideoUrl("");
    resetSectionOverride();
  }

  function populateFormFromProduct(product, { isDuplicate = false } = {}) {
    setListingMode("single");
    setEditingSlug(isDuplicate ? null : product.slug);
    setNewProduct({
      name: isDuplicate ? `${product.name || ""} (Copy)` : product.name || "",
      price: String(product.price ?? ""),
      originalPrice: String(product.originalPrice ?? ""),
      volume: product.volume || "",
      sku: isDuplicate ? (product.sku ? `${product.sku}-COPY` : "") : product.sku || "",
      stock: String(product.stock ?? 50),
      category: productCategories[product.slug] || "",
      tagline: product.tagline || "",
      benefit: product.benefit || "",
      shortDescription: product.shortDescription || "",
      description: product.description || "",
      aboutItems: (product.highlights || []).join("\n"),
      benefitsText: (product.benefits || []).join("\n"),
      howToUseText: isBackendSkincarePlaceholder(product.howToUse)
        ? ""
        : (product.howToUse || []).join("\n"),
      badgesText: (product.badges || []).join(", "),
    });
    const imgs = product.images?.length
      ? product.images.slice(0, 10)
      : product.listingImage
        ? [product.listingImage]
        : [""];
    setPhotoUrls(imgs);
    setProductVideoUrl(getProductVideoUrl(product, siteSettings));
    const existingOv = siteSettings.productPageOverrides?.[product.slug] || {};
    setSectionOverride({
      highlightStyle: existingOv.highlightStyle || "",
      hideBenefits: Boolean(existingOv.hideBenefits),
      hideBenefitsEyebrow: Boolean(existingOv.hideBenefitsEyebrow),
      hideBenefitsTitle: Boolean(existingOv.hideBenefitsTitle),
      benefitsEyebrow: existingOv.benefitsEyebrow || "",
      benefitsTitle: existingOv.benefitsTitle || "",
      hideIngredients: Boolean(existingOv.hideIngredients),
      hideIngredientsEyebrow: Boolean(existingOv.hideIngredientsEyebrow),
      hideIngredientsTitle: Boolean(existingOv.hideIngredientsTitle),
      ingredientsEyebrow: existingOv.ingredientsEyebrow || "",
      ingredientsTitle: existingOv.ingredientsTitle || "",
      hideHowToUse: Boolean(existingOv.hideHowToUse),
      hideHowToUseEyebrow: Boolean(existingOv.hideHowToUseEyebrow),
      hideHowToUseTitle: Boolean(existingOv.hideHowToUseTitle),
      howToUseEyebrow: existingOv.howToUseEyebrow || "",
      howToUseTitle: existingOv.howToUseTitle || "",
      hideDescription: Boolean(existingOv.hideDescription),
      hideDescriptionTitle: Boolean(existingOv.hideDescriptionTitle),
      hideSpecsTitle: Boolean(existingOv.hideSpecsTitle),
      descriptionTitle: existingOv.descriptionTitle || "",
      descriptionImage: existingOv.descriptionImage || "",
      specsTitle: existingOv.specsTitle || "",
      hideReviews: Boolean(existingOv.hideReviews),
      hideReviewsEyebrow: Boolean(existingOv.hideReviewsEyebrow),
      hideReviewsTitle: Boolean(existingOv.hideReviewsTitle),
      reviewsEyebrow: existingOv.reviewsEyebrow || "",
      reviewsTitle: existingOv.reviewsTitle || "",
    });
    setError("");
    setNotice(
      isDuplicate
        ? `Copied "${product.name}" into Add Product form — update Name / SKU / Photo if needed and click Add Product.`
        : "",
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startEditProduct(product) {
    populateFormFromProduct(product, { isDuplicate: false });
  }

  function startDuplicateProduct(product) {
    populateFormFromProduct(product, { isDuplicate: true });
  }

  function updatePhoto(index, value) {
    setPhotoUrls((prev) => prev.map((url, i) => (i === index ? value : url)));
  }

  function addPhotoSlot() {
    if (photoUrls.length >= 10) return;
    setPhotoUrls((prev) => [...prev, ""]);
  }

  function removePhotoSlot(index) {
    setPhotoUrls((prev) => removePhotoSlotAt(prev, index));
  }

  function makeCoverPhoto(index) {
    setPhotoUrls((prev) => promotePhotoToCover(prev, index));
  }

  async function handleUploadPhotos(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const existingValid = photoUrls.filter((u) => u && u.trim());
    const remainingSlots = 10 - existingValid.length;
    if (remainingSlots <= 0) {
      setError("Maximum 10 photos allowed per product.");
      return;
    }

    setError("");
    setNotice("");
    setUploadingPhotos(true);
    try {
      const toProcess = files.slice(0, remainingSlots);
      const uploaded = [];
      for (const file of toProcess) {
        const dataUrl = await compressImageFile(file);
        uploaded.push(dataUrl);
      }
      setPhotoUrls([...existingValid, ...uploaded]);
      setNotice(
        `Uploaded ${uploaded.length} photo${uploaded.length > 1 ? "s" : ""}! Click "${editingSlug ? "Save Changes & Offer" : "+ Add Product"}" to save.`,
      );
    } catch (err) {
      setError(err.message || "Could not upload image.");
    } finally {
      setUploadingPhotos(false);
    }
  }

  async function handleManualRefresh() {
    if (!token || refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      window.sessionStorage.removeItem("majama_admin_orders_cache_v1");
    } catch {
      // ignore
    }
    try {
      await Promise.all([loadData(token), loadRemoteSiteSettings()]);
      setNotice("Refreshed latest orders, products & settings!");
    } finally {
      setRefreshing(false);
    }
  }

  async function loadData(activeToken) {
    if (!activeToken) return;
    let hasCached = false;
    try {
      const rawOrders = window.sessionStorage.getItem("majama_admin_orders_cache_v1");
      const cachedProds = getCachedProducts()?.products;
      if (rawOrders) {
        const parsedOrders = JSON.parse(rawOrders);
        if (Array.isArray(parsedOrders)) {
          setOrders(parsedOrders);
          hasCached = true;
        }
      }
      if (Array.isArray(cachedProds) && cachedProds.length > 0) {
        setProducts(cachedProds);
      }
    } catch {
      // ignore cache errors
    }
    setLoading(!hasCached);
    setError("");
    try {
      const [ordersRes, productsRes] = await Promise.all([
        api.adminGetOrders(activeToken),
        api.getProducts(),
      ]);
      const nextOrders = ordersRes.orders || [];
      setOrders(nextOrders);
      setProducts(productsRes.products || []);
      try {
        window.sessionStorage.setItem("majama_admin_orders_cache_v1", JSON.stringify(nextOrders));
      } catch {
        // ignore quota errors
      }
    } catch (err) {
      if (err.message.toLowerCase().includes("authentication")) {
        handleLogout();
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadData(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await api.adminLogin(loginForm.username.trim(), loginForm.password);
      try {
        window.localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      } catch {
        // Ignore storage errors
      }
      setToken(res.token);
      setLoginForm({ username: "", password: "" });
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    setToken("");
    setAdminUnlocked(false);
    setOrders([]);
    try {
      window.localStorage.removeItem(ADMIN_TOKEN_KEY);
      window.localStorage.removeItem(ADMIN_UNLOCK_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  async function handleUpdateOrder(orderNumber, updates) {
    setError("");
    setNotice("");
    const currentOrder = orders.find((o) => o.orderNumber === orderNumber);
    const payload = { ...updates };
    const nextStatus = payload.orderStatus ? String(payload.orderStatus).toLowerCase() : "";
    const oldStatus = String(currentOrder?.orderStatus || "").toLowerCase();
    const hasDeliveryRec = Boolean(siteSettings.deliveryPayments?.[orderNumber]);

    // When moving an order BACK from Delivered (or clearing a stale delivery entry)
    // automatically reset Payment Status appropriately so COD becomes PENDING COD,
    // Prepaid/Online becomes AWAITING PAYMENT (if not explicitly chosen), and Cancelled becomes VOIDED.
    const revertingFromDelivered =
      Boolean(nextStatus) &&
      nextStatus !== "delivered" &&
      (oldStatus === "delivered" || hasDeliveryRec);

    if (revertingFromDelivered && !payload.paymentStatus) {
      if (nextStatus === "cancelled") {
        payload.paymentStatus = "voided";
      } else if ((currentOrder?.payment?.method || "").toLowerCase() === "online") {
        payload.paymentStatus = "awaiting_payment";
      } else {
        payload.paymentStatus = "pending_cod";
      }
    }

    try {
      const res = await api.adminUpdateOrder(token, orderNumber, payload);
      setOrders((prev) =>
        prev.map((order) => (order.orderNumber === orderNumber ? res.order : order)),
      );

      // Clear stale Delivery App Cash/Online record when moving away from Delivered
      // or manually resetting payment back to pending / awaiting / voided.
      const nextPayStatus = payload.paymentStatus
        ? String(payload.paymentStatus).toLowerCase()
        : "";
      const shouldClearDeliveryPayment =
        (nextStatus && nextStatus !== "delivered" && hasDeliveryRec) ||
        (["pending_cod", "awaiting_payment", "voided"].includes(nextPayStatus) &&
          hasDeliveryRec);

      if (shouldClearDeliveryPayment) {
        const nextPayments = { ...(siteSettings.deliveryPayments || {}) };
        delete nextPayments[orderNumber];
        try {
          saveSiteSettings({ ...siteSettings, deliveryPayments: nextPayments });
        } catch {
          // Non-fatal
        }
      }

      if (revertingFromDelivered) {
        setNotice(
          `Updated ${orderNumber} → ${nextStatus.replace("_", " ").toUpperCase()} · Payment reset to ${String(payload.paymentStatus || "").replace("_", " ").toUpperCase()} (cleared old Delivery entry).`,
        );
      } else {
        setNotice(`Updated order ${orderNumber}.`);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddProduct(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const splitLines = (text) =>
        text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);

      const rawImages = photoUrls.map((u) => u.trim()).filter(Boolean).slice(0, 10);
      if (rawImages.some((u) => isLocalWindowsPath(u))) {
        setError(
          'Local computer path (like C:\\...) cannot show in browsers. Please click "Upload Photo (JPG / PNG)" button to upload the image directly.',
        );
        return;
      }
      const cleanImages = rawImages;

      const payload = {
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        originalPrice: newProduct.originalPrice ? Number(newProduct.originalPrice) : undefined,
        volume: newProduct.volume.trim(),
        sku: newProduct.sku.trim(),
        stock: Number(newProduct.stock) || 0,
        tagline: newProduct.tagline.trim(),
        benefit: newProduct.benefit.trim(),
        shortDescription: newProduct.shortDescription.trim(),
        description: newProduct.description.trim(),
        images: cleanImages,
        highlights: splitLines(newProduct.aboutItems),
        benefits: splitLines(newProduct.benefitsText),
        howToUse: splitLines(newProduct.howToUseText),
        badges: newProduct.badgesText
          .split(",")
          .map((b) => b.trim())
          .filter(Boolean),
      };
      if (!editingSlug) {
        payload.slug = makeShortSlug(newProduct.name);
      }
      if (editingSlug) {
        const res = await api.adminUpdateProduct(token, editingSlug, payload);
        setProducts((prev) =>
          prev.map((p) => (p.slug === editingSlug ? res.product : p)),
        );
        const nextCatMap = { ...(siteSettings.productCategories || {}) };
        if (newProduct.category) nextCatMap[res.product.slug] = newProduct.category;
        else delete nextCatMap[res.product.slug];
        const allOverrides = { ...(siteSettings.productPageOverrides || {}) };
        const cleanedOv = {};
        Object.entries(sectionOverride).forEach(([k, v]) => {
          if (typeof v === "boolean" && v) cleanedOv[k] = true;
          else if (typeof v === "string" && v.trim()) cleanedOv[k] = v.trim();
        });
        if (!newProduct.benefitsText.trim()) cleanedOv.hideBenefits = true;
        if (!newProduct.howToUseText.trim()) cleanedOv.hideHowToUse = true;
        if (!newProduct.description.trim()) cleanedOv.hideDescription = true;
        if (Object.keys(cleanedOv).length > 0) allOverrides[res.product.slug] = cleanedOv;
        else delete allOverrides[res.product.slug];
        const nextVideos = { ...(siteSettings.productVideos || {}) };
        if (productVideoUrl.trim()) nextVideos[res.product.slug] = productVideoUrl.trim();
        else delete nextVideos[res.product.slug];
        saveSiteSettings({
          ...siteSettings,
          productCategories: nextCatMap,
          productPageOverrides: allOverrides,
          productVideos: nextVideos,
        });
        setNotice(`Updated product "${res.product.name}".`);
      } else {
        const res = await api.adminCreateProduct(token, payload);
        setProducts((prev) => [...prev, res.product]);
        const nextCatMap = { ...(siteSettings.productCategories || {}) };
        if (newProduct.category) nextCatMap[res.product.slug] = newProduct.category;
        const allOverrides = { ...(siteSettings.productPageOverrides || {}) };
        const cleanedOv = {};
        Object.entries(sectionOverride).forEach(([k, v]) => {
          if (typeof v === "boolean" && v) cleanedOv[k] = true;
          else if (typeof v === "string" && v.trim()) cleanedOv[k] = v.trim();
        });
        if (!newProduct.benefitsText.trim()) cleanedOv.hideBenefits = true;
        if (!newProduct.howToUseText.trim()) cleanedOv.hideHowToUse = true;
        if (!newProduct.description.trim()) cleanedOv.hideDescription = true;
        if (Object.keys(cleanedOv).length > 0) allOverrides[res.product.slug] = cleanedOv;
        const nextVideos = { ...(siteSettings.productVideos || {}) };
        if (productVideoUrl.trim()) nextVideos[res.product.slug] = productVideoUrl.trim();
        saveSiteSettings({
          ...siteSettings,
          productCategories: nextCatMap,
          productPageOverrides: allOverrides,
          productVideos: nextVideos,
        });
        setNotice(`Added product "${res.product.name}".`);
      }
      resetProductForm();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleFixLongSlug(product) {
    setError("");
    setNotice("");
    const shortSlug = makeShortSlug(product.name);
    try {
      const payload = {
        slug: shortSlug,
        name: product.name,
        price: Number(product.price) || 1,
        originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
        volume: product.volume || "100 g",
        sku: product.sku || "",
        stock: Number(product.stock ?? 50),
        tagline: product.tagline || "",
        benefit: product.benefit || product.name,
        shortDescription: product.shortDescription || product.benefit || "",
        description: product.description || "",
        images: (product.images || []).slice(0, 10),
        highlights: product.highlights || [],
        benefits: product.benefits || [],
        howToUse: product.howToUse || [],
        badges: (product.badges || []).filter(
          (b) => b && b.trim().toLowerCase() !== "made in india",
        ),
      };
      const createdRes = await api.adminCreateProduct(token, payload);
      const newSlug = createdRes.product.slug;
      await api.adminDeleteProduct(token, product.slug);

      // Migrate category, hero, specials, overrides & catalog groups to the new short slug
      const nextSettings = structuredClone(siteSettings);
      const oldSlug = product.slug;

      if (nextSettings.productCategories?.[oldSlug]) {
        nextSettings.productCategories[newSlug] = nextSettings.productCategories[oldSlug];
        delete nextSettings.productCategories[oldSlug];
      }
      if (nextSettings.productVideos?.[oldSlug]) {
        nextSettings.productVideos[newSlug] = nextSettings.productVideos[oldSlug];
        delete nextSettings.productVideos[oldSlug];
      }
      if (nextSettings.productPageOverrides?.[oldSlug]) {
        nextSettings.productPageOverrides[newSlug] = nextSettings.productPageOverrides[oldSlug];
        delete nextSettings.productPageOverrides[oldSlug];
      }
      if (nextSettings.hero) {
        if (Array.isArray(nextSettings.hero.selectedSlugs)) {
          nextSettings.hero.selectedSlugs = nextSettings.hero.selectedSlugs.map((s) =>
            s === oldSlug ? newSlug : s,
          );
        }
        if (nextSettings.hero.slides?.[oldSlug]) {
          nextSettings.hero.slides[newSlug] = nextSettings.hero.slides[oldSlug];
          delete nextSettings.hero.slides[oldSlug];
        }
      }
      ["todaySpecial", "weekSpecial", "monthSpecial", "bestsellers", "newArrival"].forEach((k) => {
        const sec = nextSettings[k];
        if (!sec) return;
        if (sec.productSlug === oldSlug) sec.productSlug = newSlug;
        if (Array.isArray(sec.productSlugs)) {
          sec.productSlugs = sec.productSlugs.map((s) => (s === oldSlug ? newSlug : s));
        }
      });
      if (Array.isArray(nextSettings.catalogGroups)) {
        nextSettings.catalogGroups = nextSettings.catalogGroups.map((g) => ({
          ...g,
          variants: (g.variants || []).map((v) =>
            v.slug === oldSlug ? { ...v, slug: newSlug } : v,
          ),
        }));
      }
      saveSiteSettings(nextSettings);

      setProducts((prev) =>
        prev.map((p) => (p.slug === oldSlug ? createdRes.product : p)),
      );
      setNotice(
        `Fixed "${product.name}"! Checkout will now work smoothly (new short ID: ${newSlug}).`,
      );
    } catch (err) {
      setError(err.message || "Could not fix product slug.");
    }
  }

  async function handleDeleteProduct(slug, name) {
    if (!(await brandConfirm(`Delete "${name}"?`, { title: "Delete Product", confirmText: "Delete" }))) return;
    setError("");
    setNotice("");
    try {
      await api.adminDeleteProduct(token, slug);
      setProducts((prev) => prev.filter((p) => p.slug !== slug));
      setNotice(`Deleted "${name}".`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!token && !adminUnlocked) {
    return <NotFoundPage />;
  }

  async function handleRequestOtp(e) {
    e.preventDefault();
    setForgotError("");
    setForgotMsg("");
    setForgotBusy(true);
    try {
      const res = await fetch("/api/admin/forgot-password/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: forgotChannel, target: forgotTarget.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not send OTP.");
      setForgotMsg(data.message || "OTP sent!");
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setForgotError("");
    setForgotBusy(true);
    try {
      const res = await fetch("/api/admin/forgot-password/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: forgotOtp.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Invalid OTP.");
      setResetToken(data.resetToken || "");
      setForgotMsg("Verified! Now enter your new password.");
      setForgotStep(3);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setForgotError("");
    if (newPass.length < 6) {
      setForgotError("Password must be at least 6 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setForgotError("Passwords do not match.");
      return;
    }
    setForgotBusy(true);
    try {
      const res = await fetch("/api/admin/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToken, newPassword: newPass }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not reset password.");
      setForgotMode(false);
      setForgotStep(1);
      setForgotOtp("");
      setNewPass("");
      setConfirmPass("");
      setResetToken("");
      setAuthError("");
      setNotice(data.message || "Password reset! Sign in with your new password.");
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="admin-app-login-wrap">
        <div className="admin-app-login-card">
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            <img
              src={siteSettings.logoUrl || "/logo.png"}
              alt="Majama Ahmedabad"
              style={{ height: 66, width: "auto", objectFit: "contain", margin: "0 auto 10px" }}
            />
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#142D4E", fontFamily: "var(--font-body)" }}>
              {forgotMode ? "Reset Admin Password" : "Admin App Login"}
            </h1>
            <p className="form-note" style={{ marginTop: 4 }}>
              {forgotMode
                ? "2-Step Verification via Email OTP or Mobile Number OTP"
                : "Sign in to manage orders, delivery partners & store products."}
            </p>
          </div>

          {!forgotMode ? (
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="field">
                <label htmlFor="admin-user">Username</label>
                <input
                  id="admin-user"
                  className="input"
                  required
                  value={loginForm.username}
                  onChange={(e) => setLoginForm((p) => ({ ...p, username: e.target.value }))}
                  placeholder="admin"
                />
              </div>
              <div className="field">
                <label htmlFor="admin-pass">Password</label>
                <input
                  id="admin-pass"
                  type="password"
                  className="input"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                />
              </div>
              {authError && <div className="form-error">{authError}</div>}
              {notice && (
                <div style={{ padding: "8px 12px", borderRadius: 8, background: "#eef2f7", color: "#142D4E", fontSize: 12.5, fontWeight: 700 }}>
                  {notice}
                </div>
              )}
              <button type="submit" className="btn btn-primary btn-block" style={{ borderRadius: 10 }} disabled={loggingIn}>
                {loggingIn ? "Signing in..." : "Open Admin App"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setForgotStep(1);
                  setForgotError("");
                  setForgotMsg("");
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#800020",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  padding: "4px 0",
                }}
              >
                Forgot Password? (2-Step OTP)
              </button>
            </form>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {forgotStep === 1 && (
                <form onSubmit={handleRequestOtp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => { setForgotChannel("email"); setForgotTarget(""); setForgotError(""); }}
                      style={{
                        padding: "9px 10px",
                        borderRadius: 10,
                        border: forgotChannel === "email" ? "2px solid #800020" : "1px solid #cbd5e1",
                        background: forgotChannel === "email" ? "#800020" : "#FFFFFF",
                        color: forgotChannel === "email" ? "#FFFFFF" : "#142D4E",
                        fontWeight: 700,
                        fontSize: 12.5,
                        cursor: "pointer",
                      }}
                    >
                      📧 Email OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => { setForgotChannel("phone"); setForgotTarget(""); setForgotError(""); }}
                      style={{
                        padding: "9px 10px",
                        borderRadius: 10,
                        border: forgotChannel === "phone" ? "2px solid #800020" : "1px solid #cbd5e1",
                        background: forgotChannel === "phone" ? "#800020" : "#FFFFFF",
                        color: forgotChannel === "phone" ? "#FFFFFF" : "#142D4E",
                        fontWeight: 700,
                        fontSize: 12.5,
                        cursor: "pointer",
                      }}
                    >
                      📱 Mobile OTP
                    </button>
                  </div>
                  <div className="field">
                    <label>
                      {forgotChannel === "email"
                        ? "Enter Fixed Admin Profile Email *"
                        : "Enter Fixed 10-Digit Admin Mobile *"}
                    </label>
                    <input
                      className="input"
                      type={forgotChannel === "email" ? "email" : "tel"}
                      required
                      value={forgotTarget}
                      onChange={(e) => setForgotTarget(e.target.value)}
                      placeholder={forgotChannel === "email" ? "admin@email.com" : "9876543210"}
                    />
                  </div>
                  {forgotError && <div className="form-error">{forgotError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" style={{ borderRadius: 10 }} disabled={forgotBusy}>
                    {forgotBusy ? "Sending OTP..." : "Send 6-Digit OTP →"}
                  </button>
                </form>
              )}

              {forgotStep === 2 && (
                <form onSubmit={handleVerifyOtp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {forgotMsg && (
                    <div style={{ padding: "8px 12px", borderRadius: 8, background: "#eef2f7", color: "#142D4E", fontSize: 12.5, fontWeight: 700 }}>
                      {forgotMsg}
                    </div>
                  )}
                  <div className="field">
                    <label>Enter 6-Digit OTP *</label>
                    <input
                      className="input"
                      required
                      maxLength={6}
                      inputMode="numeric"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                    />
                  </div>
                  {forgotError && <div className="form-error">{forgotError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" style={{ borderRadius: 10 }} disabled={forgotBusy}>
                    {forgotBusy ? "Verifying..." : "Verify OTP ✓"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setForgotStep(1); setForgotError(""); }}
                    style={{ border: "none", background: "transparent", color: "#142D4E", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                  >
                    ← Change Email / Mobile
                  </button>
                </form>
              )}

              {forgotStep === 3 && (
                <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="field">
                    <label>New Password (min 6 chars) *</label>
                    <input
                      type="password"
                      className="input"
                      required
                      minLength={6}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="field">
                    <label>Confirm New Password *</label>
                    <input
                      type="password"
                      className="input"
                      required
                      minLength={6}
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  {forgotError && <div className="form-error">{forgotError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" style={{ borderRadius: 10 }} disabled={forgotBusy}>
                    {forgotBusy ? "Updating..." : "Reset Password & Continue"}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => { setForgotMode(false); setForgotError(""); }}
                style={{ border: "none", background: "transparent", color: "#800020", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
              >
                ← Back to Admin Login
              </button>
            </div>
          )}

          <div style={{ marginTop: 18, textAlign: "center", display: "flex", justifyContent: "center", gap: 16, fontSize: 13 }}>
            <a href="/" style={{ color: "#142D4E", fontWeight: 600 }}>← Back to Store</a>
            <a href="/delivery.html" style={{ color: "#800020", fontWeight: 700 }}>Delivery App ↗</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-app-shell">
      <header className="admin-app-header">
        <div className="admin-app-brand">
          <img src={siteSettings.logoUrl || "/logo.png"} alt="Majama Ahmedabad" />
          <div>
            <h1>Admin App</h1>
            <p>Orders · Partners · Products · Editor</p>
          </div>
        </div>
        <div className="admin-app-actions">
          <a
            href="/delivery.html"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-app-icon-btn navy"
          >
            🚚 Delivery App ↗
          </a>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-app-icon-btn"
          >
            Store ↗
          </a>
          <button
            type="button"
            className="admin-app-icon-btn"
            disabled={refreshing}
            onClick={handleManualRefresh}
            title="Refresh latest orders, products & settings"
          >
            {refreshing ? "↻..." : "↻"}
          </button>
          <button
            type="button"
            className="admin-app-icon-btn maroon"
            onClick={handleLogout}
          >
            🔒 Logout
          </button>
        </div>
      </header>

      <nav className="admin-app-nav" aria-label="Admin sections">
        <div className="admin-app-nav-inner">
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "orders" ? " active" : ""}`}
            onClick={() => setTab("orders")}
          >
            📦 Orders
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "partners" ? " active" : ""}`}
            onClick={() => setTab("partners")}
          >
            🚚 Delivery Partners
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "analytics" ? " active" : ""}`}
            onClick={() => setTab("analytics")}
          >
            📊 Visitors
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "ratings" ? " active" : ""}`}
            onClick={() => setTab("ratings")}
          >
            ⭐ Ratings ({siteSettings.ratingSystemEnabled === true ? "ON" : "OFF"})
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "products" ? " active" : ""}`}
            onClick={() => setTab("products")}
          >
            🛍 Products ({products.length})
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "header" ? " active" : ""}`}
            onClick={() => setTab("header")}
          >
            ⭐ Header (3)
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "editor" ? " active" : ""}`}
            onClick={() => setTab("editor")}
          >
            🎨 Website Editor
          </button>
          <button
            type="button"
            className={`admin-app-nav-btn${tab === "profile" ? " active" : ""}`}
            onClick={() => setTab("profile")}
          >
            👤 Profile
          </button>
        </div>
      </nav>

      <main className="admin-app-main">
          {(() => {
            const TAB_GUIDES = {
              orders: {
                title: "Orders",
                tip: "View customer orders, change status, assign Delivery Partners, or revert accidental deliveries.",
              },
              partners: {
                title: "Delivery Partners",
                tip: "Add or manage delivery riders so they can log in to the Delivery App and update order deliveries.",
              },
              analytics: {
                title: "Visitors & Leads",
                tip: "Track Daily / Weekly / Monthly / Yearly store visitors, conversion funnel, and customer leads.",
              },
              ratings: {
                title: "Ratings & Reviews",
                tip: "Turn Website Ratings ON/OFF, share 1-time rating links, or select & delete review cards.",
              },
              products: {
                title: "Products",
                tip: "Add new products, upload photos/videos, edit prices & bullet styles, or remove items.",
              },
              header: {
                title: "Header Showcase",
                tip: "Pick up to 3 featured products for your homepage hero banner and customize their backgrounds.",
              },
              editor: {
                title: "Website Editor",
                tip: "Edit banners, homepage sections, product page, checkout & footer — then click Save All Changes.",
              },
              profile: {
                title: "Profile & Brand",
                tip: "Change Admin Username, OTP-verified Recovery Email & Mobile, and Store Brand Name / Logo.",
              },
            };
            const guide = TAB_GUIDES[tab];
            if (!guide) return null;
            return (
              <div
                style={{
                  marginBottom: 16,
                  padding: "10px 16px",
                  background: "#FFFFFF",
                  border: "1px solid #d5dce6",
                  borderLeft: "4px solid #142D4E",
                  borderRadius: 10,
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  fontSize: 13,
                  color: "#142D4E",
                }}
              >
                <span
                  style={{
                    background: "#800020",
                    color: "#FFFFFF",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                    letterSpacing: "0.02em",
                  }}
                >
                  {guide.title}
                </span>
                <span style={{ fontWeight: 500 }}>{guide.tip}</span>
              </div>
            );
          })()}

          {error && <div className="form-error" style={{ marginBottom: 18 }}>{error}</div>}
          {notice && (
            <div
              style={{
                marginBottom: 18,
                padding: "12px 16px",
                border: "1px solid #142D4E",
                borderLeft: "5px solid #800020",
                background: "#FFFFFF",
                color: "#142D4E",
                fontSize: 13.5,
                fontWeight: 700,
                borderRadius: 10,
                boxShadow: "0 2px 10px rgba(20, 45, 78, 0.06)",
              }}
            >
              ✓ {notice}
            </div>
          )}

          {loading ? (
            <AdminDashboardSkeleton />
          ) : tab === "analytics" ? (
            <VisitorAnalyticsTab
              token={token}
              products={products}
              orders={orders.filter((o) => !(siteSettings.deletedOrderNumbers || []).includes(o.orderNumber))}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
              }}
            />
          ) : tab === "profile" ? (
            <AdminProfileTab
              token={token}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
              }}
            />
          ) : tab === "ratings" ? (
            <RatingsTab
              products={products}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onError={(msg) => {
                setNotice("");
                setError(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : tab === "partners" ? (
            <DeliveryPartnersTab
              orders={visibleOrders}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onError={(msg) => {
                setNotice("");
                setError(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : tab === "header" ? (
            <HeaderProductsTab
              products={products}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : tab === "editor" ? (
            <SiteEditorTab
              products={products}
              onNotice={(msg) => {
                setError("");
                setNotice(msg);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : tab === "orders" ? (
            (() => {
              const counts = {
                pending: 0,
                ready: 0,
                shipped: 0,
                delivered: 0,
                cancelled: 0,
                all: visibleOrders.length,
              };
              visibleOrders.forEach((o) => {
                const key = getOrderTab(o.orderStatus);
                counts[key] = (counts[key] || 0) + 1;
              });

              const q = orderSearch.trim().toLowerCase();
              const filteredOrders = visibleOrders.filter((o) => {
                if (orderTab !== "all" && getOrderTab(o.orderStatus) !== orderTab) {
                  return false;
                }
                const assignedId = getAssignedPartnerId(o, siteSettings);
                if (orderPartnerFilter === "unassigned" && assignedId) {
                  return false;
                }
                if (
                  orderPartnerFilter !== "all" &&
                  orderPartnerFilter !== "unassigned" &&
                  assignedId !== orderPartnerFilter
                ) {
                  return false;
                }
                if (!q) return true;
                return [
                  o.orderNumber,
                  o.customer?.fullName,
                  o.customer?.phone,
                  o.address?.city,
                  o.address?.landmark,
                  o.address?.pincode,
                ]
                  .filter(Boolean)
                  .some((val) => String(val).toLowerCase().includes(q));
              });

              // Group active orders by PIN code for Bulk Same-PIN assign
              const pinCounts = {};
              let autoMatchable = 0;
              visibleOrders.forEach((o) => {
                if (
                  (o.orderStatus || "").toLowerCase() === "cancelled" ||
                  isOrderDelivered(o, siteSettings)
                ) {
                  return;
                }
                const p = normalizePin(o.address?.pincode);
                if (p) pinCounts[p] = (pinCounts[p] || 0) + 1;
                if (
                  !getAssignedPartnerId(o, siteSettings) &&
                  findMatchingPartner(deliveryPartners, o)
                ) {
                  autoMatchable++;
                }
              });
              const activePinList = Object.entries(pinCounts).sort((a, b) =>
                a[0].localeCompare(b[0]),
              );

              const protectedTab = ["shipped", "delivered", "cancelled", "all"].includes(orderTab);
              const isOrderLocked = protectedTab && !ordersUnlocked;
              const deliveredRevenue = visibleOrders.reduce(
                (sum, o) =>
                  isOrderDelivered(o, siteSettings) &&
                  (o.orderStatus || "").toLowerCase() !== "cancelled"
                    ? sum + Number(o.pricing?.total || 0)
                    : sum,
                0,
              );

              return (
                <div>
                  {/* 3-Color Executive Orders KPI Strip */}
                  <div className="admin-kpi-grid">
                    <button
                      type="button"
                      className={`admin-kpi-card burgundy${orderTab === "pending" ? " is-active" : ""}`}
                      onClick={() => {
                        setOrderTab("pending");
                        setOrdersUnlocked(false);
                      }}
                    >
                      <span className="admin-kpi-label">Pending Orders</span>
                      <strong className="admin-kpi-value">{counts.pending}</strong>
                      <span className="admin-kpi-sub">Needs accept &amp; assign</span>
                    </button>

                    <button
                      type="button"
                      className={`admin-kpi-card navy${orderTab === "ready" ? " is-active" : ""}`}
                      onClick={() => {
                        setOrderTab("ready");
                        setOrdersUnlocked(false);
                      }}
                    >
                      <span className="admin-kpi-label">Ready to Ship</span>
                      <strong className="admin-kpi-value">{counts.ready}</strong>
                      <span className="admin-kpi-sub">Pack &amp; dispatch</span>
                    </button>

                    <button
                      type="button"
                      className={`admin-kpi-card white-navy${orderTab === "shipped" ? " is-active" : ""}`}
                      onClick={() => {
                        setOrderTab("shipped");
                        setOrdersUnlocked(false);
                      }}
                    >
                      <span className="admin-kpi-label">Shipped / Out</span>
                      <strong className="admin-kpi-value">{counts.shipped}</strong>
                      <span className="admin-kpi-sub">With delivery partners</span>
                    </button>

                    <button
                      type="button"
                      className={`admin-kpi-card white-burgundy${orderTab === "delivered" ? " is-active" : ""}`}
                      onClick={() => {
                        setOrderTab("delivered");
                        setOrdersUnlocked(false);
                      }}
                    >
                      <span className="admin-kpi-label">Delivered Revenue</span>
                      <strong className="admin-kpi-value">{formatINR(deliveredRevenue)}</strong>
                      <span className="admin-kpi-sub">{counts.delivered} delivered · {counts.cancelled} cancelled</span>
                    </button>
                  </div>

                  {/* Meesho/Seller-style Underline Order Status Tabs */}
                  <div className="order-process-tabs" role="tablist" aria-label="Order stages">
                    {ORDER_PROCESS_TABS.map((stage) => {
                      const active = orderTab === stage.id;
                      const count = counts[stage.id] ?? 0;
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          className={`order-process-tab${active ? " active" : ""}`}
                          onClick={() => {
                            setOrderTab(stage.id);
                            setOrdersUnlocked(false);
                          }}
                        >
                          {stage.label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Accidental-Change Lock Bar on Shipped / Delivered / Cancelled / All */}
                  {protectedTab && (
                    <div
                      style={{
                        marginTop: 14,
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: isOrderLocked
                          ? "1px solid var(--line)"
                          : "1px solid rgba(128, 0, 32, 0.35)",
                        borderLeft: isOrderLocked
                          ? "4px solid #142D4E"
                          : "4px solid #800020",
                        background: isOrderLocked ? "#f6f8fb" : "#fdf2f4",
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: isOrderLocked ? "#142D4E" : "#800020",
                        }}
                      >
                        {isOrderLocked
                          ? "🔒 Safe Lock ON — Changes disabled so nothing gets changed by mistake."
                          : "🔓 Edit Mode ON — You can change status, payment or partner now."}
                      </span>
                      <button
                        type="button"
                        className={isOrderLocked ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm"}
                        style={{
                          padding: "5px 12px",
                          fontSize: 12,
                          borderColor: isOrderLocked ? "#142D4E" : "#800020",
                          background: isOrderLocked ? "#FFFFFF" : "#800020",
                          color: isOrderLocked ? "#142D4E" : "#FFFFFF",
                        }}
                        onClick={() => setOrdersUnlocked((prev) => !prev)}
                      >
                        {isOrderLocked ? "🔓 Unlock to Edit" : "🔒 Lock Again"}
                      </button>
                    </div>
                  )}

                  {/* Quick Order Search + Partner Filter + Bulk Same-PIN Assign */}
                  <div
                    style={{
                      margin: "16px 0 20px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                      <input
                        type="search"
                        className="input"
                        style={{ flex: "1 1 260px", maxWidth: 420 }}
                        placeholder="Search by Order ID, Name, Phone, City, PIN..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                      />
                      {deliveryPartners.length > 0 && (
                        <select
                          className="input"
                          style={{ width: "auto", minWidth: 190 }}
                          value={orderPartnerFilter}
                          onChange={(e) => setOrderPartnerFilter(e.target.value)}
                          aria-label="Filter orders by delivery partner"
                        >
                          <option value="all">All Delivery Partners</option>
                          <option value="unassigned">Unassigned Only</option>
                          {deliveryPartners.map((p) => (
                            <option key={p.id} value={p.id}>
                              🚚 {p.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        className={selectDeleteMode ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"}
                        style={{
                          padding: "8px 13px",
                          fontSize: 12.5,
                          borderColor: "#800020",
                          background: selectDeleteMode ? "#800020" : "#FFFFFF",
                          color: selectDeleteMode ? "#FFFFFF" : "#800020",
                          fontWeight: 700,
                        }}
                        onClick={() => {
                          setSelectDeleteMode((prev) => !prev);
                          setSelectedOrderNums([]);
                        }}
                      >
                        {selectDeleteMode ? "✕ Close Delete Mode" : "🗑 Select & Delete Orders"}
                      </button>
                    </div>

                    {selectDeleteMode && (
                      <div
                        style={{
                          padding: "12px 14px",
                          borderRadius: 12,
                          background: "#fdf2f4",
                          border: "1.5px solid #800020",
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong style={{ fontSize: 13, color: "#800020" }}>
                            Selected: {selectedOrderNums.length} order(s)
                          </strong>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            onClick={() =>
                              setSelectedOrderNums(filteredOrders.map((o) => o.orderNumber))
                            }
                          >
                            Select All ({filteredOrders.length})
                          </button>
                          {selectedOrderNums.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "4px 10px", fontSize: 12 }}
                              onClick={() => setSelectedOrderNums([])}
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: "5px 10px", fontSize: 12 }}
                            onClick={() => {
                              setChangeCodeForm({ current: "", next: "", confirm: "" });
                              setChangeCodeError("");
                              setChangeCodeModalOpen(true);
                            }}
                          >
                            🔐 Security Code
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={selectedOrderNums.length === 0}
                            style={{
                              padding: "6px 14px",
                              fontSize: 12.5,
                              background: "#800020",
                              borderColor: "#800020",
                            }}
                            onClick={() => {
                              setDeleteCodeInput("");
                              setDeleteCodeError("");
                              setDeleteModalOpen(true);
                            }}
                          >
                            🗑 Delete Selected ({selectedOrderNums.length})
                          </button>
                        </div>
                      </div>
                    )}

                    {!isOrderLocked && deliveryPartners.length > 0 && activePinList.length > 0 && (
                      <div
                        style={{
                          padding: "10px 12px",
                          borderRadius: 10,
                          background: "#f6f8fb",
                          border: "1px solid var(--line)",
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#142D4E" }}>
                          📍 Same PIN Bulk Assign:
                        </span>
                        <select
                          className="input"
                          style={{ width: "auto", padding: "5px 10px", fontSize: 12 }}
                          value={bulkPin}
                          onChange={(e) => setBulkPin(e.target.value)}
                        >
                          <option value="">Select PIN...</option>
                          {activePinList.map(([pin, cnt]) => (
                            <option key={pin} value={pin}>
                              PIN {pin} ({cnt} order{cnt > 1 ? "s" : ""})
                            </option>
                          ))}
                        </select>
                        <select
                          className="input"
                          style={{ width: "auto", padding: "5px 10px", fontSize: 12 }}
                          value={bulkPartnerId}
                          onChange={(e) => setBulkPartnerId(e.target.value)}
                        >
                          <option value="">Select Partner...</option>
                          {deliveryPartners.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: "5px 12px", fontSize: 12 }}
                          onClick={() => handleBulkAssignByPin(bulkPin, bulkPartnerId)}
                        >
                          Assign All
                        </button>
                        {autoMatchable > 0 && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{
                              padding: "5px 12px",
                              fontSize: 12,
                              borderColor: "#800020",
                              color: "#800020",
                            }}
                            onClick={handleAutoAssignAllMatching}
                          >
                            ⚡ Auto-Assign ({autoMatchable})
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="empty-state">
                      <h3>
                        No {ORDER_PROCESS_TABS.find((t) => t.id === orderTab)?.label} orders
                      </h3>
                      <p>
                        {orderSearch.trim()
                          ? "Try clearing your search text."
                          : "Orders in this stage will appear here automatically."}
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {filteredOrders.map((order) => {
                        const stage = getOrderTab(order.orderStatus);
                        const isPicked = selectedOrderNums.includes(order.orderNumber);
                        return (
                          <article
                            key={order.orderNumber}
                            className="order-card"
                            style={{
                              marginBottom: 0,
                              borderColor: isPicked ? "#800020" : undefined,
                              boxShadow: isPicked ? "0 0 0 2px #800020" : undefined,
                            }}
                          >
                            <div
                              className="order-card-head"
                              onClick={
                                selectDeleteMode
                                  ? () => toggleSelectOrder(order.orderNumber)
                                  : undefined
                              }
                              style={selectDeleteMode ? { cursor: "pointer" } : undefined}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                {selectDeleteMode && (
                                  <input
                                    type="checkbox"
                                    checked={isPicked}
                                    onChange={() => toggleSelectOrder(order.orderNumber)}
                                    onClick={(e) => e.stopPropagation()}
                                    aria-label={`Select order ${order.orderNumber}`}
                                    style={{
                                      width: 20,
                                      height: 20,
                                      accentColor: "#800020",
                                      cursor: "pointer",
                                    }}
                                  />
                                )}
                                <div>
                                  <strong>{order.orderNumber}</strong>
                                  <p className="form-note" style={{ margin: "2px 0 0" }}>
                                    {new Date(order.createdAt).toLocaleString("en-IN", {
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    })}
                                  </p>
                                </div>
                              </div>
                              <div style={{ textAlign: "right" }}>
                                <strong style={{ fontSize: 18 }}>
                                  {formatINR(order.pricing?.total)}
                                </strong>
                                <p className="form-note" style={{ margin: 0, fontWeight: 600 }}>
                                  {order.payment?.method === "online" ? "ONLINE" : "COD"}
                                </p>
                              </div>
                            </div>

                            {/* Prominent Customer Name & Phone Number */}
                            <div
                              style={{
                                marginTop: 14,
                                padding: "12px 14px",
                                borderRadius: 8,
                                background: "var(--surface)",
                                border: "1px solid var(--line)",
                                display: "flex",
                                flexWrap: "wrap",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 10,
                              }}
                            >
                              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <div style={{ fontSize: 15, color: "#142D4E", fontWeight: 700 }}>
                                  👤 {order.customer?.fullName || "Customer"}
                                </div>
                                <div style={{ fontSize: 13, color: "var(--mute)" }}>
                                  <strong>Address:</strong> {order.address?.street}
                                  {order.address?.landmark ? `, ${order.address.landmark}` : ""},{" "}
                                  {order.address?.city}, {order.address?.state} —{" "}
                                  {order.address?.pincode}
                                </div>
                              </div>

                              {order.customer?.phone && (
                                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                  <a
                                    href={`tel:+91${String(order.customer.phone).replace(/\D/g, "").slice(-10)}`}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 6,
                                      padding: "6px 12px",
                                      borderRadius: 6,
                                      background: "#FFFFFF",
                                      border: "1px solid #142D4E",
                                      color: "#142D4E",
                                      fontSize: 14,
                                      fontWeight: 700,
                                      textDecoration: "none",
                                    }}
                                  >
                                    📞 {order.customer.phone}
                                  </a>
                                  <a
                                    href={`https://wa.me/91${String(order.customer.phone).replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Hi ${order.customer?.fullName || ""}, regarding your order ${order.orderNumber}.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4,
                                      padding: "6px 10px",
                                      borderRadius: 6,
                                      background: "#16a34a",
                                      color: "#FFFFFF",
                                      fontSize: 12,
                                      fontWeight: 600,
                                      textDecoration: "none",
                                    }}
                                  >
                                    WhatsApp
                                  </a>
                                </div>
                              )}
                            </div>

                            {/* Ordered Products with Thumbnail Images */}
                            <div
                              style={{
                                marginTop: 12,
                                display: "flex",
                                flexDirection: "column",
                                gap: 10,
                              }}
                            >
                              {(order.items || []).map((item, idx) => {
                                const liveProduct = products.find((p) => p.slug === item.slug);
                                const primaryImg =
                                  liveProduct?.listingImage ||
                                  liveProduct?.images?.[0] ||
                                  item.image ||
                                  "";
                                return (
                                  <div
                                    key={`${order.orderNumber}-${item.slug || idx}`}
                                    style={{
                                      display: "grid",
                                      gridTemplateColumns: "64px minmax(0, 1fr) auto",
                                      gap: 12,
                                      alignItems: "center",
                                      padding: 10,
                                      border: "1px solid var(--line)",
                                      borderRadius: 8,
                                      background: "#FFFFFF",
                                    }}
                                  >
                                    <SafeThumb
                                      src={primaryImg}
                                      fallbacks={[
                                        liveProduct?.images?.[0],
                                        liveProduct?.heroImage,
                                        item.image,
                                      ]}
                                      alt={item.name}
                                      size={64}
                                    />
                                    <div style={{ minWidth: 0 }}>
                                      <p
                                        style={{
                                          margin: 0,
                                          fontSize: 14,
                                          fontWeight: 600,
                                          color: "#142D4E",
                                        }}
                                      >
                                        {item.name}
                                      </p>
                                      <p
                                        style={{
                                          margin: "3px 0 0",
                                          fontSize: 13,
                                          color: "var(--mute)",
                                        }}
                                      >
                                        Qty: <strong>{item.quantity}</strong> × {formatINR(item.price)}
                                        {item.volume ? ` · ${item.volume}` : ""}
                                        {item.sku ? ` · ${item.sku}` : ""}
                                      </p>
                                    </div>
                                    <strong style={{ fontSize: 14, color: "#142D4E" }}>
                                      {formatINR(item.lineTotal || item.price * item.quantity)}
                                    </strong>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Quick 1-Click Stage Buttons + Delivery Partner Assign */}
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 10,
                                marginTop: 14,
                                paddingTop: 14,
                                borderTop: "1px solid var(--line)",
                              }}
                            >
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                                {(() => {
                                  const assignedPartnerId = getAssignedPartnerId(order, siteSettings);
                                  const assignedPartner = deliveryPartners.find(
                                    (p) => p.id === assignedPartnerId,
                                  );
                                  const match = !assignedPartnerId
                                    ? findMatchingPartner(deliveryPartners, order)
                                    : null;
                                  const delivPayMode = isOrderDelivered(order, siteSettings)
                                    ? getOrderPaymentMode(order, siteSettings)
                                    : null;

                                  return (
                                    <>
                                      {deliveryPartners.length > 0 && stage !== "cancelled" && (
                                        isOrderLocked ? (
                                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                            <span style={{ fontSize: 12, fontWeight: 700, color: "#142D4E" }}>
                                              🚚 Partner:
                                            </span>
                                            <span
                                              style={{
                                                fontSize: 12,
                                                fontWeight: 700,
                                                padding: "3px 10px",
                                                borderRadius: 999,
                                                background: assignedPartner ? "#eef2f7" : "#f1f5f9",
                                                color: assignedPartner ? "#142D4E" : "var(--mute)",
                                                border: "1px solid var(--line)",
                                              }}
                                            >
                                              {assignedPartner ? assignedPartner.name : "Unassigned"}
                                            </span>
                                          </div>
                                        ) : (
                                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                            <label
                                              style={{
                                                fontSize: 12,
                                                fontWeight: 700,
                                                color: "#142D4E",
                                              }}
                                            >
                                              🚚 Partner:
                                            </label>
                                            <select
                                              className="input"
                                              style={{
                                                width: "auto",
                                                minWidth: 170,
                                                padding: "5px 10px",
                                                fontSize: 12,
                                                borderColor: assignedPartner ? "#142D4E" : undefined,
                                                fontWeight: assignedPartner ? 700 : 400,
                                              }}
                                              value={assignedPartnerId}
                                              onChange={(e) =>
                                                handleAssignOrder(order.orderNumber, e.target.value)
                                              }
                                            >
                                              <option value="">-- Select Partner --</option>
                                              {deliveryPartners.map((p) => {
                                                const reason = doesPartnerMatchOrder(p, order);
                                                return (
                                                  <option key={p.id} value={p.id}>
                                                    {p.name}
                                                    {reason ? ` (★ ${reason})` : ""}
                                                  </option>
                                                );
                                              })}
                                            </select>
                                            {match && (
                                              <button
                                                type="button"
                                                className="btn btn-outline btn-sm"
                                                style={{
                                                  padding: "4px 9px",
                                                  fontSize: 11,
                                                  borderColor: "#800020",
                                                  color: "#800020",
                                                }}
                                                onClick={() =>
                                                  handleAssignOrder(order.orderNumber, match.partner.id)
                                                }
                                              >
                                                ★ {match.partner.name}
                                              </button>
                                            )}
                                          </div>
                                        )
                                      )}
                                      {delivPayMode && (
                                        <span
                                          style={{
                                            fontSize: 11,
                                            fontWeight: 700,
                                            padding: "3px 10px",
                                            borderRadius: 999,
                                            background:
                                              delivPayMode === "online" ? "#800020" : "#142D4E",
                                            color: "#FFFFFF",
                                          }}
                                        >
                                          {delivPayMode.toUpperCase()} ✓
                                        </span>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>

                              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                              {stage === "pending" && !isOrderLocked && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() =>
                                      handleUpdateOrder(order.orderNumber, {
                                        orderStatus: "processing",
                                      })
                                    }
                                  >
                                    Accept → Ready to Ship
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={async () => {
                                      if (await brandConfirm(`Cancel order ${order.orderNumber}?`, { title: "Cancel Order", confirmText: "Cancel Order" })) {
                                        handleUpdateOrder(order.orderNumber, {
                                          orderStatus: "cancelled",
                                        });
                                      }
                                    }}
                                  >
                                    Cancel Order
                                  </button>
                                </>
                              )}
                              {stage === "ready" && !isOrderLocked && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() =>
                                      handleUpdateOrder(order.orderNumber, {
                                        orderStatus: "shipped",
                                      })
                                    }
                                  >
                                    Mark Shipped →
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={async () => {
                                      if (await brandConfirm(`Cancel order ${order.orderNumber}?`, { title: "Cancel Order", confirmText: "Cancel Order" })) {
                                        handleUpdateOrder(order.orderNumber, {
                                          orderStatus: "cancelled",
                                        });
                                      }
                                    }}
                                  >
                                    Cancel Order
                                  </button>
                                </>
                              )}
                              {stage === "shipped" && !isOrderLocked && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={async () => {
                                    if (await brandConfirm(`Mark order ${order.orderNumber} as DELIVERED?`, { title: "Confirm Delivery", confirmText: "Mark Delivered", danger: false })) {
                                      handleUpdateOrder(order.orderNumber, {
                                        orderStatus: "delivered",
                                      });
                                    }
                                  }}
                                >
                                  Mark Delivered ✓
                                </button>
                              )}
                              {isOrderLocked && (stage === "pending" || stage === "ready" || stage === "shipped") && (
                                <span
                                  style={{
                                    padding: "5px 12px",
                                    borderRadius: 999,
                                    background: "#f1f5f9",
                                    color: "#142D4E",
                                    border: "1px solid var(--line)",
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  🔒 {stage === "pending" ? "Pending" : stage === "ready" ? "Ready to Ship" : "Shipped"}
                                </span>
                              )}
                              {stage === "delivered" && (() => {
                                const p10 = String(order.customer?.phone || "").replace(/\D/g, "").slice(-10);
                                const reviewLink = `${window.location.origin}/review.html?order=${encodeURIComponent(order.orderNumber)}${p10 ? `&phone=${p10}` : ""}`;
                                const waMsg = `Hi ${order.customer?.fullName || ""}, thank you for your order (${order.orderNumber})! Please give your 1-time rating & photo review here: ${reviewLink}`;
                                return (
                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                                    <span
                                      style={{
                                        padding: "5px 12px",
                                        borderRadius: 999,
                                        background: "#142D4E",
                                        color: "#FFFFFF",
                                        fontSize: 12,
                                        fontWeight: 600,
                                      }}
                                    >
                                      ✓ Delivered
                                    </span>
                                    {siteSettings.ratingSystemEnabled === true && p10 && (
                                      <a
                                        href={`https://wa.me/91${p10}?text=${encodeURIComponent(waMsg)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-outline btn-sm"
                                        style={{
                                          padding: "4px 10px",
                                          fontSize: 11.5,
                                          borderColor: "#800020",
                                          color: "#800020",
                                        }}
                                      >
                                        ⭐ Send Review Link
                                      </a>
                                    )}
                                    {siteSettings.ratingSystemEnabled === true && (
                                      <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        style={{ padding: "4px 10px", fontSize: 11.5 }}
                                        onClick={() => {
                                          navigator.clipboard?.writeText(reviewLink).then(
                                            () => setNotice(`Copied review link for ${order.orderNumber}!`),
                                            () => brandPrompt("Copy review link:", reviewLink),
                                          );
                                        }}
                                      >
                                        Copy Review Link
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}
                              {stage === "cancelled" && (
                                <span
                                  style={{
                                    padding: "5px 12px",
                                    borderRadius: 999,
                                    background: "var(--danger-bg)",
                                    color: "var(--danger)",
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  Cancelled
                                </span>
                              )}
                              </div>
                            </div>

                            <div
                              className="form-grid-2"
                              style={{ marginTop: 14, maxWidth: 520 }}
                            >
                              <div className="field">
                                <label>Order Status</label>
                                {isOrderLocked ? (
                                  <div
                                    style={{
                                      padding: "9px 12px",
                                      borderRadius: 6,
                                      border: "1px solid var(--line)",
                                      background: "#f8fafc",
                                      color: "#142D4E",
                                      fontSize: 13,
                                      fontWeight: 700,
                                    }}
                                  >
                                    🔒 {(order.orderStatus || "confirmed").replace("_", " ").toUpperCase()}
                                  </div>
                                ) : (
                                  <select
                                    className="select"
                                    value={order.orderStatus || "confirmed"}
                                    onChange={async (e) => {
                                      const nextVal = e.target.value;
                                      if (
                                        protectedTab &&
                                        !(await brandConfirm(
                                          `Change order ${order.orderNumber} status to ${nextVal.replace("_", " ").toUpperCase()}?`,
                                          { title: "Confirm Status Change", confirmText: "Update", danger: false },
                                        ))
                                      ) {
                                        return;
                                      }
                                      handleUpdateOrder(order.orderNumber, {
                                        orderStatus: nextVal,
                                      });
                                    }}
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s.replace("_", " ").toUpperCase()}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>

                              <div className="field">
                                <label>Payment Status</label>
                                {isOrderLocked ? (
                                  <div
                                    style={{
                                      padding: "9px 12px",
                                      borderRadius: 6,
                                      border: "1px solid var(--line)",
                                      background: "#f8fafc",
                                      color: "#142D4E",
                                      fontSize: 13,
                                      fontWeight: 700,
                                    }}
                                  >
                                    🔒 {(order.payment?.status || "pending_cod").replace("_", " ").toUpperCase()}
                                  </div>
                                ) : (
                                  <select
                                    className="select"
                                    value={order.payment?.status || "pending_cod"}
                                    onChange={async (e) => {
                                      const nextVal = e.target.value;
                                      if (
                                        protectedTab &&
                                        !(await brandConfirm(
                                          `Change order ${order.orderNumber} payment status to ${nextVal.replace("_", " ").toUpperCase()}?`,
                                          { title: "Confirm Payment Change", confirmText: "Update", danger: false },
                                        ))
                                      ) {
                                        return;
                                      }
                                      handleUpdateOrder(order.orderNumber, {
                                        paymentStatus: nextVal,
                                      });
                                    }}
                                  >
                                    {PAYMENT_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s.replace("_", " ").toUpperCase()}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {deletedOrderNumbers.length > 0 && (
                    <div style={{ marginTop: 18, textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setRestoreCodeInput("");
                          setRestoreCodeError("");
                          setRestoreModalOpen(true);
                        }}
                        style={{
                          border: "1px solid #dbe2ec",
                          background: "#FFFFFF",
                          color: "#142D4E",
                          borderRadius: 999,
                          padding: "6px 14px",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        🔐 {deletedOrderNumbers.length} deleted order(s) hidden · Restore with Code
                      </button>
                    </div>
                  )}

                  {/* Confirm Delete Selected Orders Modal (Security Code) */}
                  {deleteModalOpen && (
                    <div
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(20, 45, 78, 0.55)",
                        zIndex: 90,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 16,
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) setDeleteModalOpen(false);
                      }}
                    >
                      <form
                        onSubmit={handleConfirmSecureDelete}
                        style={{
                          width: "100%",
                          maxWidth: 420,
                          background: "#FFFFFF",
                          borderRadius: 16,
                          borderTop: "5px solid #800020",
                          padding: 24,
                          boxShadow: "0 20px 48px rgba(20, 45, 78, 0.25)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 14,
                        }}
                      >
                        <h3 style={{ margin: 0, color: "#142D4E", fontSize: 18 }}>
                          🔒 Confirm Delete ({selectedOrderNums.length} Order{selectedOrderNums.length > 1 ? "s" : ""})
                        </h3>
                        <p className="form-note" style={{ margin: 0, fontSize: 13 }}>
                          Enter your secret <strong>Security Code</strong> to remove these selected orders from Order History &amp; Delivery App:
                        </p>
                        <div
                          style={{
                            maxHeight: 96,
                            overflowY: "auto",
                            padding: "8px 10px",
                            borderRadius: 8,
                            background: "#f6f8fb",
                            border: "1px solid #dbe2ec",
                            fontSize: 12,
                            color: "#142D4E",
                            fontWeight: 600,
                          }}
                        >
                          {selectedOrderNums.join(", ")}
                        </div>
                        <div className="field">
                          <label>Security Code</label>
                          <input
                            type="password"
                            className="input"
                            autoFocus
                            required
                            placeholder="Enter security code"
                            value={deleteCodeInput}
                            onChange={(e) => {
                              setDeleteCodeInput(e.target.value);
                              setDeleteCodeError("");
                            }}
                          />
                          {!siteSettings.orderDeleteCodeCustomized && (
                            <span style={{ fontSize: 11, color: "var(--mute)", marginTop: 4 }}>
                              Default code: <strong>1234</strong> (change it via 🔐 Security Code button)
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteModalOpen(false);
                              setChangeCodeForm({ current: "", next: "", confirm: "" });
                              setResetAdminForm({ username: "", password: "" });
                              setChangeCodeError("");
                              setResetCodeMode(true);
                              setChangeCodeModalOpen(true);
                            }}
                            style={{
                              alignSelf: "flex-start",
                              border: "none",
                              background: "none",
                              padding: 0,
                              marginTop: 6,
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#800020",
                              cursor: "pointer",
                              textDecoration: "underline",
                            }}
                          >
                            Forgot code? Reset with Admin Login
                          </button>
                        </div>
                        {deleteCodeError && <div className="form-error">{deleteCodeError}</div>}
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setDeleteModalOpen(false)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="btn btn-primary btn-sm"
                            style={{ background: "#800020", borderColor: "#800020" }}
                          >
                            Delete {selectedOrderNums.length} Order(s)
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Change Security Code Modal */}
                  {changeCodeModalOpen && (
                    <div
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(20, 45, 78, 0.55)",
                        zIndex: 90,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 16,
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) setChangeCodeModalOpen(false);
                      }}
                    >
                      <form
                        onSubmit={handleSaveNewDeleteCode}
                        style={{
                          width: "100%",
                          maxWidth: 400,
                          background: "#FFFFFF",
                          borderRadius: 16,
                          borderTop: "5px solid #142D4E",
                          padding: 24,
                          boxShadow: "0 20px 48px rgba(20, 45, 78, 0.25)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                        }}
                      >
                        <h3 style={{ margin: 0, color: "#142D4E", fontSize: 18 }}>
                          {resetCodeMode
                            ? "🔓 Reset Code (Admin Verify)"
                            : "🔐 Change Delete Security Code"}
                        </h3>
                        {resetCodeMode ? (
                          <>
                            <p className="form-note" style={{ margin: 0, fontSize: 12.5 }}>
                              Enter your <strong>Admin Username &amp; Password</strong> to reset the Delete Security Code safely.
                            </p>
                            <div className="field">
                              <label>Admin Username</label>
                              <input
                                className="input"
                                required
                                placeholder="admin"
                                value={resetAdminForm.username}
                                onChange={(e) =>
                                  setResetAdminForm((p) => ({ ...p, username: e.target.value }))
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Admin Password</label>
                              <input
                                type="password"
                                className="input"
                                required
                                placeholder="Enter admin password"
                                value={resetAdminForm.password}
                                onChange={(e) =>
                                  setResetAdminForm((p) => ({ ...p, password: e.target.value }))
                                }
                              />
                            </div>
                          </>
                        ) : (
                          <div className="field">
                            <label>Current Code</label>
                            <input
                              type="password"
                              className="input"
                              required
                              placeholder={!siteSettings.orderDeleteCodeCustomized ? "Default: 1234" : "Current code"}
                              value={changeCodeForm.current}
                              onChange={(e) =>
                                setChangeCodeForm((p) => ({ ...p, current: e.target.value }))
                              }
                            />
                          </div>
                        )}
                        <div className="field">
                          <label>New Security Code (min 4 chars)</label>
                          <input
                            type="password"
                            className="input"
                            required
                            value={changeCodeForm.next}
                            onChange={(e) =>
                              setChangeCodeForm((p) => ({ ...p, next: e.target.value }))
                            }
                          />
                        </div>
                        <div className="field">
                          <label>Confirm New Code</label>
                          <input
                            type="password"
                            className="input"
                            required
                            value={changeCodeForm.confirm}
                            onChange={(e) =>
                              setChangeCodeForm((p) => ({ ...p, confirm: e.target.value }))
                            }
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setResetCodeMode((prev) => !prev);
                            setChangeCodeError("");
                          }}
                          style={{
                            alignSelf: "flex-start",
                            border: "none",
                            background: "none",
                            padding: 0,
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#800020",
                            cursor: "pointer",
                            textDecoration: "underline",
                          }}
                        >
                          {resetCodeMode
                            ? "← I know my current code"
                            : "Forgot code? Reset with Admin Login"}
                        </button>
                        {changeCodeError && <div className="form-error">{changeCodeError}</div>}
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setChangeCodeModalOpen(false);
                              setResetCodeMode(false);
                              setChangeCodeError("");
                            }}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn btn-primary btn-sm" disabled={resetBusy}>
                            {resetBusy
                              ? "Verifying..."
                              : resetCodeMode
                                ? "Verify & Reset Code"
                                : "Save New Code"}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Restore Deleted Orders Modal */}
                  {restoreModalOpen && (
                    <div
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(20, 45, 78, 0.55)",
                        zIndex: 90,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 16,
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) setRestoreModalOpen(false);
                      }}
                    >
                      <form
                        onSubmit={handleConfirmRestoreOrders}
                        style={{
                          width: "100%",
                          maxWidth: 400,
                          background: "#FFFFFF",
                          borderRadius: 16,
                          borderTop: "5px solid #142D4E",
                          padding: 24,
                          boxShadow: "0 20px 48px rgba(20, 45, 78, 0.25)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                        }}
                      >
                        <h3 style={{ margin: 0, color: "#142D4E", fontSize: 18 }}>
                          ↩ Restore Deleted History ({deletedOrderNumbers.length})
                        </h3>
                        <p className="form-note" style={{ margin: 0 }}>
                          Enter your Security Code to bring back all hidden orders.
                        </p>
                        <div className="field">
                          <label>Security Code</label>
                          <input
                            type="password"
                            className="input"
                            autoFocus
                            required
                            value={restoreCodeInput}
                            onChange={(e) => {
                              setRestoreCodeInput(e.target.value);
                              setRestoreCodeError("");
                            }}
                          />
                        </div>
                        {restoreCodeError && <div className="form-error">{restoreCodeError}</div>}
                        <div style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setRestoreModalOpen(false);
                              setChangeCodeForm({ current: "", next: "", confirm: "" });
                              setResetAdminForm({ username: "", password: "" });
                              setChangeCodeError("");
                              setResetCodeMode(true);
                              setChangeCodeModalOpen(true);
                            }}
                            style={{
                              border: "none",
                              background: "none",
                              padding: 0,
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#800020",
                              cursor: "pointer",
                              textDecoration: "underline",
                            }}
                          >
                            Forgot code?
                          </button>
                          <div style={{ display: "flex", gap: 10 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setRestoreModalOpen(false)}
                            >
                              Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                              Restore All Orders
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="shop-layout">
              <div className="panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                  <h2 className="panel-title" style={{ marginBottom: 0 }}>
                    {editingSlug
                      ? "Edit Product & Offer"
                      : listingMode === "catalog"
                        ? "Catalog Listing (Colors / Sizes)"
                        : "Add New Product"}
                  </h2>
                  {editingSlug && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={resetProductForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {!editingSlug && (
                  <div className="tab-switch" style={{ marginBottom: 18, maxWidth: "100%" }}>
                    <button
                      type="button"
                      className={listingMode === "single" ? "active" : ""}
                      onClick={() => setListingMode("single")}
                    >
                      Single Listing
                    </button>
                    <button
                      type="button"
                      className={listingMode === "catalog" ? "active" : ""}
                      onClick={() => setListingMode("catalog")}
                    >
                      Catalog (Colors / Sizes)
                    </button>
                  </div>
                )}

                {!editingSlug && listingMode === "catalog" ? (
                  <CatalogListingPanel
                    token={token}
                    categories={categories}
                    onProductsCreated={(created) =>
                      setProducts((prev) => [...prev, ...created])
                    }
                    onNotice={(msg) => {
                      setError("");
                      setNotice(msg);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    onError={(msg) => setError(msg)}
                  />
                ) : (
                <form onSubmit={handleAddProduct} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="field">
                    <label htmlFor="p-name">Product Name</label>
                    <input
                      id="p-name"
                      className="input"
                      required
                      placeholder="Majama Amdavad Product Name"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-grid-3">
                    <div className="field">
                      <label htmlFor="p-price">Price (₹)</label>
                      <input
                        id="p-price"
                        type="number"
                        min="1"
                        className="input"
                        required
                        value={newProduct.price}
                        onChange={(e) => setNewProduct((p) => ({ ...p, price: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="p-mrp">MRP (₹)</label>
                      <input
                        id="p-mrp"
                        type="number"
                        min="1"
                        className="input"
                        value={newProduct.originalPrice}
                        onChange={(e) => setNewProduct((p) => ({ ...p, originalPrice: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="p-stock">Stock</label>
                      <input
                        id="p-stock"
                        type="number"
                        min="0"
                        className="input"
                        value={newProduct.stock}
                        onChange={(e) => setNewProduct((p) => ({ ...p, stock: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="p-vol">Volume / Weight</label>
                      <input
                        id="p-vol"
                        className="input"
                        placeholder="30 ml / 100 g"
                        value={newProduct.volume}
                        onChange={(e) => setNewProduct((p) => ({ ...p, volume: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="p-sku">SKU (Optional)</label>
                      <input
                        id="p-sku"
                        className="input"
                        placeholder="RE-VC-0555-26"
                        value={newProduct.sku}
                        onChange={(e) => setNewProduct((p) => ({ ...p, sku: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="p-category">Category</label>
                    <select
                      id="p-category"
                      className="select"
                      value={newProduct.category}
                      onChange={(e) =>
                        setNewProduct((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      <option value="">Select Category (Optional)</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="p-tagline">Tagline (Optional)</label>
                    <input
                      id="p-tagline"
                      className="input"
                      placeholder="Brightens · Hydrates · Protects"
                      value={newProduct.tagline}
                      onChange={(e) => setNewProduct((p) => ({ ...p, tagline: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="p-benefit">Short Benefit</label>
                    <input
                      id="p-benefit"
                      className="input"
                      required
                      placeholder="Brightening daily serum for glowing skin"
                      value={newProduct.benefit}
                      onChange={(e) => setNewProduct((p) => ({ ...p, benefit: e.target.value }))}
                    />
                  </div>

                  {/* Up to 10 Product Photos — Upload JPG/PNG OR paste URL */}
                  <div className="field">
                    <label>
                      Product Photos ({photoUrls.filter((u) => u.trim()).length} / 10)
                    </label>

                    <div
                      style={{
                        border: "1px dashed #142D4E",
                        borderRadius: 8,
                        padding: 12,
                        background: "#f6f8fb",
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ fontSize: 12, color: "var(--mute)" }}>
                        Upload any <strong>JPG, PNG, or WebP</strong> directly from your PC or mobile.
                      </div>
                      <label
                        className="btn btn-primary btn-sm"
                        style={{ cursor: uploadingPhotos ? "wait" : "pointer" }}
                      >
                        {uploadingPhotos ? "Uploading..." : "📤 Upload Photo (JPG / PNG)"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/*"
                          multiple
                          disabled={uploadingPhotos}
                          onChange={handleUploadPhotos}
                          style={{ display: "none" }}
                        />
                      </label>
                    </div>

                    {/* Visual Thumbnails Grid for Uploaded / Valid Photos */}
                    {photoUrls.some((u) => u.trim()) && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
                          gap: 10,
                          marginBottom: 10,
                        }}
                      >
                        {photoUrls.map((url, idx) => {
                          const trimmed = url.trim();
                          if (!trimmed) return null;
                          const badLocal = isLocalWindowsPath(trimmed);
                          return (
                            <div
                              key={idx}
                              style={{
                                border: idx === 0 ? "2px solid #142D4E" : "1px solid var(--line)",
                                borderRadius: 6,
                                overflow: "hidden",
                                background: "#FFFFFF",
                                display: "flex",
                                flexDirection: "column",
                              }}
                            >
                              <div
                                style={{
                                  aspectRatio: "1 / 1",
                                  background: "var(--surface)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: 10,
                                  color: badLocal ? "var(--danger)" : "var(--mute)",
                                  textAlign: "center",
                                  padding: badLocal ? 4 : 0,
                                  position: "relative",
                                }}
                              >
                                {badLocal ? (
                                  "Use Upload!"
                                ) : (
                                  <img
                                    src={trimmed}
                                    alt={`Product ${idx + 1}`}
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                  />
                                )}
                                {idx === 0 && (
                                  <span
                                    style={{
                                      position: "absolute",
                                      top: 4,
                                      left: 4,
                                      background: "#142D4E",
                                      color: "#FFFFFF",
                                      fontSize: 9,
                                      fontWeight: 700,
                                      padding: "2px 6px",
                                      borderRadius: 999,
                                    }}
                                  >
                                    Cover
                                  </span>
                                )}
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  borderTop: "1px solid var(--line)",
                                }}
                              >
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => makeCoverPhoto(idx)}
                                    style={{
                                      flex: 1,
                                      border: "none",
                                      background: "#eef2f7",
                                      color: "#142D4E",
                                      fontSize: 10,
                                      fontWeight: 600,
                                      padding: "4px 2px",
                                      cursor: "pointer",
                                    }}
                                  >
                                    Cover
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removePhotoSlot(idx)}
                                  style={{
                                    flex: idx > 0 ? 0.6 : 1,
                                    border: "none",
                                    background: "#fef2f2",
                                    color: "#b91c1c",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: "4px 2px",
                                    cursor: "pointer",
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Optional URL inputs for pasting external https:// links */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {photoUrls.map((url, idx) => (
                        <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            className="input"
                            style={{ fontSize: 12, padding: "6px 10px" }}
                            placeholder={`Photo ${idx + 1}: Upload above OR paste https:// image URL`}
                            value={url.startsWith("data:image/") ? `Uploaded Photo #${idx + 1} (Ready ✓)` : url}
                            readOnly={url.startsWith("data:image/")}
                            onChange={(e) => updatePhoto(idx, e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => removePhotoSlot(idx)}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      {photoUrls.length < 10 && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ width: "fit-content" }}
                          onClick={addPhotoSlot}
                        >
                          + Add URL Slot ({photoUrls.length}/10)
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Optional Product Video (Shows directly on Product Card & Gallery) */}
                  <div
                    className="field"
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: "1px dashed #142D4E",
                      background: "#f6f8fb",
                    }}
                  >
                    <label htmlFor="p-video" style={{ color: "#142D4E", fontWeight: 700 }}>
                      🎬 Product Video (Optional — shows on Product Card, Specials &amp; Product Page)
                    </label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                      <input
                        id="p-video"
                        className="input"
                        style={{ flex: "1 1 220px", fontSize: 12.5 }}
                        placeholder="Paste YouTube / Shorts / .mp4 / .webm video URL"
                        value={
                          productVideoUrl.startsWith("data:video/")
                            ? "Uploaded Video File (Ready ✓)"
                            : productVideoUrl
                        }
                        readOnly={productVideoUrl.startsWith("data:video/")}
                        onChange={(e) => setProductVideoUrl(e.target.value)}
                      />
                      <label
                        className="btn btn-outline btn-sm"
                        style={{ cursor: "pointer", whiteSpace: "nowrap" }}
                      >
                        📤 Upload .mp4
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            if (file.size > 2.5 * 1024 * 1024) {
                              setError(
                                "Video is larger than 2.5 MB. For best speed & storage, please upload to YouTube (or hosting) and paste the video URL.",
                              );
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = () => {
                              setProductVideoUrl(String(reader.result || ""));
                              setError("");
                              setNotice("Video attached! Click Save to publish it on the Product Card.");
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {productVideoUrl && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: "#800020", borderColor: "#800020" }}
                          onClick={() => setProductVideoUrl("")}
                        >
                          Clear Video
                        </button>
                      )}
                    </div>
                    {productVideoUrl && (
                      <div style={{ marginTop: 10, maxWidth: 220, borderRadius: 10, overflow: "hidden", border: "1px solid #dbe2ec", background: "#000" }}>
                        {getYouTubeEmbedUrl(productVideoUrl) ? (
                          <iframe
                            src={getYouTubeEmbedUrl(productVideoUrl, { autoplay: false, mute: true, loop: false, controls: true })}
                            title="Product video preview"
                            style={{ width: "100%", height: 150, border: "none", display: "block" }}
                          />
                        ) : (
                          <video
                            src={productVideoUrl}
                            controls
                            muted
                            playsInline
                            style={{ width: "100%", height: 150, objectFit: "cover", display: "block" }}
                          />
                        )}
                      </div>
                    )}
                    <p className="form-note" style={{ margin: "6px 0 0", fontSize: 11.5 }}>
                      Tip: YouTube / Shorts link or direct <code>.mp4</code> URL works best for any video size!
                    </p>
                  </div>

                  <div className="field">
                    <label htmlFor="p-about">About this item (1 bullet point per line)</label>
                    <textarea
                      id="p-about"
                      className="textarea"
                      placeholder={"Enriched with Vitamin C & Hyaluronic Acid\nSuitable for all skin types\nLightweight, non-sticky formula"}
                      value={newProduct.aboutItems}
                      onChange={(e) => setNewProduct((p) => ({ ...p, aboutItems: e.target.value }))}
                    />
                    <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <label htmlFor="p-highlight-style" style={{ fontSize: 12.5, fontWeight: 700, color: "#142D4E", margin: 0 }}>
                        List Style:
                      </label>
                      <select
                        id="p-highlight-style"
                        className="select"
                        style={{ width: "auto", minWidth: 210, padding: "6px 10px", fontSize: 13 }}
                        value={sectionOverride.highlightStyle || ""}
                        onChange={(e) =>
                          setSectionOverride((prev) => ({ ...prev, highlightStyle: e.target.value }))
                        }
                      >
                        <option value="">Default (Website Editor Setting)</option>
                        <option value="check">✓ Checkmark (✓ Point 1, ✓ Point 2)</option>
                        <option value="bullet">• Bullet Point (• Point 1, • Point 2)</option>
                        <option value="number">1. 2. 3. Numbered (1. Point 1, 2. Point 2)</option>
                        <option value="star">★ Star (★ Point 1, ★ Point 2)</option>
                        <option value="arrow">→ Arrow (→ Point 1, → Point 2)</option>
                        <option value="none">None (Plain Text)</option>
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="p-benefits">Key Benefits (1 per line, Optional)</label>
                    <textarea
                      id="p-benefits"
                      className="textarea"
                      placeholder={"Brightens dull skin\nDeep hydration for 24 hours"}
                      value={newProduct.benefitsText}
                      onChange={(e) => setNewProduct((p) => ({ ...p, benefitsText: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="p-howto">How to Use (1 step per line, Optional)</label>
                    <textarea
                      id="p-howto"
                      className="textarea"
                      placeholder={"Wash face gently\nApply 2-3 drops and massage evenly"}
                      value={newProduct.howToUseText}
                      onChange={(e) => setNewProduct((p) => ({ ...p, howToUseText: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="p-badges">Badges (comma-separated, Optional)</label>
                    <input
                      id="p-badges"
                      className="input"
                      placeholder="Made in India, Cruelty Free, Paraben Free"
                      value={newProduct.badgesText}
                      onChange={(e) => setNewProduct((p) => ({ ...p, badgesText: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="p-desc">Full Description (Optional)</label>
                    <textarea
                      id="p-desc"
                      className="textarea"
                      value={newProduct.description}
                      onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
                    />
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
                      <label className="btn btn-outline btn-sm" style={{ cursor: "pointer", fontSize: 12 }}>
                        {sectionOverride.descriptionImage
                          ? "📷 Change Description Photo"
                          : "📷 Upload Description Side Photo (Optional)"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/*"
                          style={{ display: "none" }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (!f) return;
                            try {
                              const dataUrl = await compressImageFile(f, 800, 0.8);
                              setSectionOverride((prev) => ({
                                ...prev,
                                descriptionImage: dataUrl,
                              }));
                              setNotice("Description photo added! Click Save to publish.");
                            } catch (err) {
                              setError(err.message);
                            }
                          }}
                        />
                      </label>
                      {sectionOverride.descriptionImage && (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <img
                            src={sectionOverride.descriptionImage}
                            alt="Description preview"
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 8,
                              objectFit: "cover",
                              border: "1px solid #142D4E",
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: "#800020", borderColor: "#800020", padding: "4px 10px", fontSize: 11.5 }}
                            onClick={() =>
                              setSectionOverride((prev) => ({
                                ...prev,
                                descriptionImage: "",
                              }))
                            }
                          >
                            Remove Photo
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compact Collapsible Per-Product Section Customizer */}
                  <details
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                      background: "var(--surface)",
                      overflow: "hidden",
                    }}
                  >
                    <summary
                      style={{
                        padding: "11px 14px",
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#142D4E",
                        listStyle: "none",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        userSelect: "none",
                      }}
                    >
                      <span>⚙ Section Names &amp; Hide/Show (Optional)</span>
                      <span className="form-note" style={{ margin: 0, fontWeight: 500 }}>
                        Click to expand ▾
                      </span>
                    </summary>

                    <div
                      style={{
                        padding: "0 12px 12px",
                        borderTop: "1px solid var(--line)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <p className="form-note" style={{ margin: "10px 0 0" }}>
                        Empty sections hide automatically. Pick a section below to rename or hide it:
                      </p>

                      {/* Compact 1-row selector pills */}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {[
                          { id: "benefits", short: "Benefits" },
                          { id: "ingredients", short: "Ingredients" },
                          { id: "howto", short: "How to Use" },
                          { id: "desc", short: "Description" },
                          { id: "reviews", short: "Reviews" },
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className={`btn btn-sm ${activeSectionTab === t.id ? "btn-primary" : "btn-outline"}`}
                            style={{ padding: "5px 10px", fontSize: 11 }}
                            onClick={() => setActiveSectionTab(t.id)}
                          >
                            {t.short}
                          </button>
                        ))}
                      </div>

                    {[
                      {
                        id: "benefits",
                        label: "Key Benefits",
                        hideKey: "hideBenefits",
                        eyeHideKey: "hideBenefitsEyebrow",
                        titleHideKey: "hideBenefitsTitle",
                        eyeKey: "benefitsEyebrow",
                        titleKey: "benefitsTitle",
                        eyePh: "Why You'll Love It",
                        titlePh: "Key Benefits",
                      },
                      {
                        id: "ingredients",
                        label: "Key Ingredients",
                        hideKey: "hideIngredients",
                        eyeHideKey: "hideIngredientsEyebrow",
                        titleHideKey: "hideIngredientsTitle",
                        eyeKey: "ingredientsEyebrow",
                        titleKey: "ingredientsTitle",
                        eyePh: "What's Inside",
                        titlePh: "Key Ingredients",
                      },
                      {
                        id: "howto",
                        label: "How to Use",
                        hideKey: "hideHowToUse",
                        eyeHideKey: "hideHowToUseEyebrow",
                        titleHideKey: "hideHowToUseTitle",
                        eyeKey: "howToUseEyebrow",
                        titleKey: "howToUseTitle",
                        eyePh: "Your Ritual",
                        titlePh: "How to Use",
                      },
                      {
                        id: "desc",
                        label: "Product Description / Specs",
                        hideKey: "hideDescription",
                        eyeHideKey: "hideDescriptionTitle",
                        titleHideKey: "hideSpecsTitle",
                        eyeKey: "descriptionTitle",
                        titleKey: "specsTitle",
                        eyePh: "Product Description",
                        titlePh: "Specifications",
                      },
                      {
                        id: "reviews",
                        label: "Reviews",
                        hideKey: "hideReviews",
                        eyeHideKey: "hideReviewsEyebrow",
                        titleHideKey: "hideReviewsTitle",
                        eyeKey: "reviewsEyebrow",
                        titleKey: "reviewsTitle",
                        eyePh: "Reviews",
                        titlePh: "What Our Customers Say",
                      },
                    ]
                      .filter((row) => row.id === activeSectionTab)
                      .map((row) => {
                      const isHidden = Boolean(sectionOverride[row.hideKey]);
                      const eyeHidden = Boolean(sectionOverride[row.eyeHideKey]);
                      const titleHidden = Boolean(sectionOverride[row.titleHideKey]);
                      return (
                        <div
                          key={row.hideKey}
                          style={{
                            border: "1px solid var(--line)",
                            borderRadius: 6,
                            padding: 10,
                            background: isHidden ? "#f9fafb" : "#FFFFFF",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <strong
                              style={{
                                fontSize: 12,
                                color: isHidden ? "var(--mute)" : "var(--ink)",
                                textDecoration: isHidden ? "line-through" : "none",
                              }}
                            >
                              {row.label}
                            </strong>
                            <button
                              type="button"
                              className={`btn btn-sm ${isHidden ? "btn-outline" : "btn-primary"}`}
                              style={{ padding: "4px 10px", fontSize: 11, minWidth: 96 }}
                              onClick={() =>
                                setSectionOverride((prev) => ({
                                  ...prev,
                                  [row.hideKey]: !prev[row.hideKey],
                                }))
                              }
                            >
                              {isHidden ? "Section Off" : "Section On ✓"}
                            </button>
                          </div>

                          {!isHidden && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <input
                                  className="input"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: 12,
                                    flex: 1,
                                    minWidth: 0,
                                    opacity: eyeHidden ? 0.5 : 1,
                                  }}
                                  placeholder={row.eyePh}
                                  disabled={eyeHidden}
                                  value={sectionOverride[row.eyeKey]}
                                  onChange={(e) =>
                                    setSectionOverride((prev) => ({
                                      ...prev,
                                      [row.eyeKey]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="button"
                                  className={`btn btn-sm ${eyeHidden ? "btn-outline" : "btn-primary"}`}
                                  style={{ padding: "6px 10px", fontSize: 11, minWidth: 74, flexShrink: 0 }}
                                  onClick={() =>
                                    setSectionOverride((prev) => ({
                                      ...prev,
                                      [row.eyeHideKey]: !prev[row.eyeHideKey],
                                    }))
                                  }
                                >
                                  {eyeHidden ? "Hidden" : "Show ✓"}
                                </button>
                              </div>

                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <input
                                  className="input"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: 12,
                                    flex: 1,
                                    minWidth: 0,
                                    opacity: titleHidden ? 0.5 : 1,
                                  }}
                                  placeholder={row.titlePh}
                                  disabled={titleHidden}
                                  value={sectionOverride[row.titleKey]}
                                  onChange={(e) =>
                                    setSectionOverride((prev) => ({
                                      ...prev,
                                      [row.titleKey]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="button"
                                  className={`btn btn-sm ${titleHidden ? "btn-outline" : "btn-primary"}`}
                                  style={{ padding: "6px 10px", fontSize: 11, minWidth: 74, flexShrink: 0 }}
                                  onClick={() =>
                                    setSectionOverride((prev) => ({
                                      ...prev,
                                      [row.titleHideKey]: !prev[row.titleHideKey],
                                    }))
                                  }
                                >
                                  {titleHidden ? "Hidden" : "Show ✓"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    </div>
                  </details>
                  {Number(newProduct.originalPrice) > Number(newProduct.price) && Number(newProduct.price) > 0 && (
                    <p className="form-note" style={{ color: "var(--success)", fontWeight: 600 }}>
                      Offer Discount:{" "}
                      {Math.round(
                        ((Number(newProduct.originalPrice) - Number(newProduct.price)) /
                          Number(newProduct.originalPrice)) *
                          100,
                      )}
                      % OFF (Customer saves{" "}
                      {formatINR(Number(newProduct.originalPrice) - Number(newProduct.price))})
                    </p>
                  )}
                  <button type="submit" className="btn btn-primary">
                    {editingSlug ? "Save Changes & Offer" : "+ Add Product"}
                  </button>
                </form>
                )}
              </div>

              <div className="panel">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 14,
                    flexWrap: "wrap",
                  }}
                >
                  <h2 className="panel-title" style={{ marginBottom: 0 }}>
                    Categories ({categories.length})
                  </h2>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ padding: "5px 10px", fontSize: 11 }}
                      onClick={() =>
                        setAdminCatUiMode((prev) =>
                          prev === "pills" ? "dropdown" : "pills",
                        )
                      }
                      title="Switch Existing Products filter between Pills and Dropdown"
                    >
                      {adminCatUiMode === "pills" ? "▾ Dropdown" : "☷ Pills"}
                    </button>
                    {adminCatUiMode === "pills" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        style={{ padding: "5px 10px", fontSize: 11 }}
                        onClick={() => setAdminCatScroll((prev) => !prev)}
                        title="Switch between 1-row horizontal scroll and multi-row wrap"
                      >
                        {adminCatScroll ? "↔ Scroll" : "⊞ Wrap"}
                      </button>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${categoriesUnlocked ? "btn-primary" : "btn-outline"}`}
                      style={{ padding: "5px 10px", fontSize: 11 }}
                      onClick={() => setCategoriesUnlocked((prev) => !prev)}
                    >
                      {categoriesUnlocked ? "🔓 Done (Lock)" : "🔒 Unlock Delete"}
                    </button>
                  </div>
                </div>
                <form
                  onSubmit={handleAddCategory}
                  style={{ display: "flex", gap: 8, marginBottom: 12 }}
                >
                  <input
                    className="input"
                    placeholder="Add category (e.g. Gadgets, Combos)"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    + Add
                  </button>
                </form>

                <div
                  style={{
                    display: "flex",
                    flexWrap: adminCatScroll ? "nowrap" : "wrap",
                    overflowX: adminCatScroll ? "auto" : "visible",
                    gap: 8,
                    marginBottom: 22,
                    paddingBottom: adminCatScroll ? 4 : 0,
                  }}
                >
                  {categories.map((cat) => (
                    <span
                      key={cat}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 12px",
                        borderRadius: 999,
                        background: categoriesUnlocked ? "#fef2f2" : "#eef2f7",
                        color: categoriesUnlocked ? "#b91c1c" : "#142D4E",
                        border: categoriesUnlocked ? "1px solid #fecaca" : "1px solid transparent",
                        fontSize: 12,
                        fontWeight: 600,
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cat}
                      {categoriesUnlocked && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(cat)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#b91c1c",
                            cursor: "pointer",
                            fontWeight: 700,
                            padding: 0,
                            lineHeight: 1,
                          }}
                          aria-label={`Remove ${cat}`}
                        >
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <h2 className="panel-title" style={{ marginBottom: 0 }}>
                    Existing Products
                  </h2>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(products, null, 2)], {
                          type: "application/json",
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "majama-products.json";
                        a.click();
                        URL.revokeObjectURL(url);
                        setNotice(`Exported ${products.length} product(s) to majama-products.json`);
                      }}
                    >
                      ⬇ Export JSON
                    </button>
                    <label
                      className="btn btn-outline btn-sm"
                      style={{ cursor: "pointer", margin: 0 }}
                    >
                      ⬆ Import JSON
                      <input
                        type="file"
                        accept="application/json,.json"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          try {
                            const text = await file.text();
                            const list = JSON.parse(text);
                            if (!Array.isArray(list) || list.length === 0) {
                              setError("Invalid or empty products JSON file.");
                              return;
                            }
                            const removeDemo = await brandConfirm(
                              `Import ${list.length} product(s) into this store?\n\nAlso remove any old demo products (facewash, sunscreen, scrub, moisturiser) if present?`,
                              {
                                title: "Import Products",
                                confirmText: "Import & Clean Demo",
                                cancelText: "Cancel",
                                danger: false,
                              },
                            );
                            if (!removeDemo) return;
                            setError("");
                            let imported = 0;
                            for (const item of list) {
                              if (!item?.slug || !item?.name) continue;
                              const payload = {
                                slug: item.slug,
                                sku: item.sku || item.slug,
                                name: item.name,
                                tagline: item.tagline || "",
                                benefit: item.benefit || item.tagline || "",
                                volume: item.volume || "Standard",
                                price: Number(item.price) || 0,
                                originalPrice: Number(item.originalPrice || item.price) || 0,
                                shortDescription: item.shortDescription || "",
                                description: item.description || "",
                                listingImage: item.listingImage || item.images?.[0] || "",
                                images: Array.isArray(item.images) ? item.images : [],
                                highlights: Array.isArray(item.highlights) ? item.highlights : [],
                                benefits: Array.isArray(item.benefits) ? item.benefits : [],
                                keyIngredients: Array.isArray(item.keyIngredients) ? item.keyIngredients : [],
                                howToUse: Array.isArray(item.howToUse) ? item.howToUse : [],
                                specs: Array.isArray(item.specs) ? item.specs : [],
                                badges: Array.isArray(item.badges) ? item.badges : [],
                                stock: item.stock ?? 50,
                                featured: Boolean(item.featured),
                              };
                              const exists = products.some((p) => p.slug === item.slug);
                              if (exists) {
                                await api.adminUpdateProduct(token, item.slug, payload);
                              } else {
                                await api.adminCreateProduct(token, payload);
                              }
                              imported += 1;
                            }
                            for (const demoSlug of ["facewash", "sunscreen", "scrub", "moisturiser"]) {
                              if (
                                products.some((p) => p.slug === demoSlug) &&
                                !list.some((x) => x.slug === demoSlug)
                              ) {
                                await api.adminDeleteProduct(token, demoSlug).catch(() => {});
                              }
                            }
                            const refreshed = await api.getProducts();
                            setProducts(refreshed.products || []);
                            setNotice(`Imported ${imported} product(s) successfully!`);
                          } catch (err) {
                            setError(err.message || "Failed to import products JSON.");
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <input
                    type="search"
                    className="input"
                    placeholder="Search by SKU or Product Name..."
                    value={adminProductSearch}
                    onChange={(e) => setAdminProductSearch(e.target.value)}
                  />
                </div>

                {adminCatUiMode === "dropdown" ? (
                  <div style={{ marginBottom: 14 }}>
                    <select
                      className="select"
                      value={adminCategoryFilter}
                      onChange={(e) => setAdminCategoryFilter(e.target.value)}
                    >
                      {["All", ...categories, "Uncategorized"].map((cat) => {
                        const count =
                          cat === "All"
                            ? products.length
                            : cat === "Uncategorized"
                              ? products.filter((p) => !productCategories[p.slug]).length
                              : products.filter((p) => productCategories[p.slug] === cat).length;
                        return (
                          <option key={cat} value={cat}>
                            {cat === "All" ? `All Categories (${count})` : `${cat} (${count})`}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : (
                  <div
                    className={`category-pills-bar${adminCatScroll ? " scroll-row" : ""}`}
                    style={{ marginBottom: 14 }}
                  >
                    {["All", ...categories, "Uncategorized"].map((cat) => {
                      const count =
                        cat === "All"
                          ? products.length
                          : cat === "Uncategorized"
                            ? products.filter((p) => !productCategories[p.slug]).length
                            : products.filter((p) => productCategories[p.slug] === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          className={`category-pill${adminCategoryFilter === cat ? " active" : ""}`}
                          style={{ padding: "6px 12px", fontSize: 12 }}
                          onClick={() => setAdminCategoryFilter(cat)}
                        >
                          <span>{cat}</span>
                          <span className="category-pill-count">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {(() => {
                    const pq = adminProductSearch.trim().toLowerCase();
                    const matchedProducts = products.filter((p) => {
                      if (adminCategoryFilter !== "All") {
                        if (adminCategoryFilter === "Uncategorized") {
                          if (productCategories[p.slug]) return false;
                        } else if (productCategories[p.slug] !== adminCategoryFilter) {
                          return false;
                        }
                      }
                      if (!pq) return true;
                      return [
                        p.sku,
                        p.name,
                        p.slug,
                        productCategories[p.slug],
                      ]
                        .filter(Boolean)
                        .some((val) => String(val).toLowerCase().includes(pq));
                    });

                    if (matchedProducts.length === 0) {
                      return (
                        <p className="form-note" style={{ textAlign: "center", padding: "16px 0" }}>
                          No products found matching &ldquo;{adminProductSearch}&rdquo;.
                        </p>
                      );
                    }

                    return matchedProducts.map((p) => (
                      <div key={p.slug} className="checkout-item-mini">
                        <SafeThumb
                          src={p.listingImage || p.images?.[0] || ""}
                          alt={p.name}
                          size={60}
                        />
                        <div style={{ minWidth: 0 }}>
                          <p className="name">{p.name}</p>
                          <p className="qty">
                            {p.sku ? `SKU: ${p.sku} · ` : ""}
                            {p.volume} · {formatINR(p.price)} · Stock: {p.stock ?? 50}
                          </p>
                          {(p.slug || "").length > 55 && (
                            <div
                              style={{
                                marginTop: 6,
                                padding: "6px 8px",
                                borderRadius: 6,
                                background: "#fef3c7",
                                border: "1px solid #f59e0b",
                                fontSize: 11,
                                color: "#92400e",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <span>⚠ Name ID too long ({p.slug.length} chars) — blocks Checkout!</span>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ padding: "3px 8px", fontSize: 11 }}
                                onClick={() => handleFixLongSlug(p)}
                              >
                                Fix Now
                              </button>
                            </div>
                          )}
                          <select
                            className="select"
                            style={{ marginTop: 6, padding: "4px 8px", fontSize: 12, maxWidth: 180 }}
                            value={productCategories[p.slug] || ""}
                            onChange={(e) =>
                              handleAssignProductCategory(p.slug, e.target.value)
                            }
                          >
                            <option value="">Uncategorized</option>
                            {categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => startEditProduct(p)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              title="Copy all details of this product to add a similar product quickly"
                              onClick={() => startDuplicateProduct(p)}
                            >
                              Duplicate
                            </button>
                          </div>
                          <button
                            type="button"
                            className="remove-link"
                            onClick={() => handleDeleteProduct(p.slug, p.name)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}
      </main>
    </div>
  );
}
