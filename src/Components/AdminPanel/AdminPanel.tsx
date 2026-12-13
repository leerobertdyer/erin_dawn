import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebaseConfig";
import { useEffect, useMemo, useState } from "react";
import { getOrders } from "../../firebase/getFiles";
import { IoIosArrowDown, IoIosCopy } from "react-icons/io";
import { editProductDoc, shipOrder } from "../../firebase/editDoc";
import NewProductForm from "../Forms/NewProductForm";
import EditProductForm from "../Forms/EditProductForm";
import PhotoManager from "../PhotoManager/PhotoManager";
import AdminProductList from "../AdminProductList/AdminProductList";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { IProductInfo } from "../../Interfaces/IProduct";
import { IGeneralPhoto } from "../../Interfaces/IPhotos";
import { getDateInMillis } from "../../util/productSorter";
import { useNavigate } from "react-router-dom";
import AppButton from "../Buttons/AppButton";

export default function AdminPanel() {
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [unshippedOrders, setUnshippedOrders] = useState<any[]>([]);
  const [showCopyMessage, setShowCopyMessage] = useState(false);
  const [addressCopied, setAddressCopied] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [productToEdit, setProductToEdit] = useState<IProductInfo | null>(null);
  const [showEditProductForm, setShowEditProductForm] = useState(false);
  const [productForPhotos, setProductForPhotos] = useState<IProductInfo | null>(
    null,
  );
  const currentYear = new Date().getUTCFullYear();
  const navigate = useNavigate();
  const { allProducts, setAllProducts } = useProductManagementContext();

  useEffect(() => {
    async function fetchCurrentOrders() {
      const orders = await getOrders();
      setAllOrders(orders);
      setUnshippedOrders(orders.filter((order: any) => !order.isShipped));
    }
    fetchCurrentOrders();
  }, []);

  useEffect(() => {
    if (showCopyMessage) {
      setTimeout(() => setShowCopyMessage(false), 2000);
    }
  }, [showCopyMessage]);

  const yearTotal = useMemo(
    () =>
      allOrders.reduce((acc, item) => {
        const itemDate = new Date(getDateInMillis(item.createdAt));
        return itemDate.getUTCFullYear() === currentYear
          ? acc + (item.grandTotal || 0)
          : acc;
      }, 0),
    [allOrders, currentYear],
  );

  // Website sales per month, last 6 months (Firestore orders only).
  const monthlySales = useMemo(() => {
    const months: { label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
      );
      const total = allOrders.reduce((acc, item) => {
        const itemDate = new Date(getDateInMillis(item.createdAt));
        return itemDate.getUTCFullYear() === d.getUTCFullYear() &&
          itemDate.getUTCMonth() === d.getUTCMonth()
          ? acc + (item.grandTotal || 0)
          : acc;
      }, 0);
      months.push({
        label: d.toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
        total,
      });
    }
    return months;
  }, [allOrders]);
  const maxMonth = Math.max(...monthlySales.map((m) => m.total), 1);

  const availableCount = allProducts.filter((p) => !p.sold && !p.hidden).length;
  const soldCount = allProducts.filter((p) => p.sold).length;
  const hiddenCount = allProducts.filter((p) => p.hidden).length;

  async function logout() {
    await signOut(auth).catch((error) =>
      console.error("Error signing out: ", error),
    );
  }

  function handleClickCopy(address: string) {
    navigator.clipboard.writeText(address).then(() => {
      setAddressCopied(address);
      setShowCopyMessage(true);
    });
  }

  async function handleMarkAsShipped(customerName: string, sessionId: string) {
    const idToTarget = customerName.replace(/\s/g, "_") + "_" + sessionId;
    shipOrder({ id: idToTarget });
    setUnshippedOrders(
      unshippedOrders.filter((order: any) => order.sessionId !== sessionId),
    );
  }

  async function handlePhotoSave(filesToUpload: IGeneralPhoto[]) {
    if (!productForPhotos) return;
    const updated = { ...productForPhotos, photos: filesToUpload };
    await editProductDoc(updated);
    setAllProducts(allProducts.map((p) => (p.id === updated.id ? updated : p)));
    setProductForPhotos(null);
  }

  if (productForPhotos) {
    return (
      <PhotoManager
        product={productForPhotos}
        handleBack={() => setProductForPhotos(null)}
        onSave={handlePhotoSave}
      />
    );
  }

  const tileClass =
    "bg-white border-2 border-black rounded-md p-3 text-center flex-1 min-w-32";

  return (
    <>
      {showProductForm && (
        <NewProductForm onClose={() => setShowProductForm(false)} />
      )}
      {showEditProductForm && productToEdit && (
        <EditProductForm
          onClose={() => setShowEditProductForm(false)}
          product={productToEdit}
        />
      )}

      <div className="flex justify-center gap-4 items-center w-full px-4 pt-4">
        <h1 className="text-2xl">Admin Panel</h1>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2 px-4 py-3 border-b-2 border-black mb-2 justify-center gap-4">
        <AppButton onClick={() => setShowProductForm(true)}>
          Add New Product
        </AppButton>
        <AppButton onClick={() => navigate("/newemail")}>
          Send Email Campaign
        </AppButton>
        <AppButton
          color="rose"
          className="w-full md:w-auto min-w-32"
          onClick={logout}
        >
          Log Out
        </AppButton>
      </div>

      <AdminProductList
        onEdit={(product) => {
          setProductToEdit(product);
          setShowEditProductForm(true);
        }}
        onPhotos={setProductForPhotos}
      />

      {/* Unshipped orders stay until marked shipped; nothing shows when caught up */}
      {unshippedOrders.length > 0 && (
      <div className="flex flex-col items-center justify-center w-full mb-8 px-4">
        <div className="h-fit rounded-md p-4 w-full max-w-3xl bg-rose-100 border-2 border-rose-600">
          <h2 className="text-2xl bg-white rounded-md w-fit p-2 mx-auto my-2">
            {`${unshippedOrders.length} order${unshippedOrders.length > 1 ? "s" : ""} to ship`}
          </h2>
          {unshippedOrders.map((order: any) => (
            <div
              key={order.sessionId}
              className="bg-white flex flex-col items-center justify-center gap-2 p-2 my-2 text-center border-2 border-black rounded-md"
            >
              <p>TOTAL SALE: ${order.grandTotal}</p>
              <p>CUSTOMER NAME: {order.customerName}</p>
              <p className="flex justify-between items-center gap-2 border-y-4 border-edcBlue-60 relative">
                SHIPPING ADDRESS: {order.shippingAddressString}
                <button
                  onClick={() => handleClickCopy(order.shippingAddressString)}
                  className="bg-edcBlue-80 text-white rounded-md p-2 min-h-11 min-w-11"
                  aria-label="Copy shipping address"
                >
                  <IoIosCopy />
                </button>
                {showCopyMessage &&
                  addressCopied === order.shippingAddressString && (
                    <span className="absolute top-full right-0 bg-white p-2 rounded-md border-red-500 border-2">
                      Copied!
                    </span>
                  )}
              </p>
              <p className="text-wrap text-center">
                Item Sold: "{order.itemsSold}"
              </p>
              <AppButton
                color="rose"
                onClick={() =>
                  handleMarkAsShipped(order.customerName, order.sessionId)
                }
              >
                Mark as Shipped
              </AppButton>
            </div>
          ))}
        </div>
      </div>
      )}

      <details className="group px-4 pb-8 max-w-5xl mx-auto w-full">
        <summary className="relative cursor-pointer list-none bg-edcPurple-60 text-white text-center rounded-md px-4 py-3 hover:bg-edcPurple-70">
          <span className="text-xl block">Sales &amp; stats</span>
          <span className="text-sm block">
            How many pieces are available, sold, and hidden — and website sales
            by month.
          </span>
          <IoIosArrowDown
            size={24}
            className="absolute right-4 top-1/2 -translate-y-1/2 transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="border-2 border-t-0 border-black rounded-b-md p-3">
        {/* Stats */}
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          <div className={tileClass}>
            <p className="text-2xl font-semibold">{unshippedOrders.length}</p>
            <p className="text-sm">Orders to ship</p>
          </div>
          <div className={tileClass}>
            <p className="text-2xl font-semibold">{availableCount}</p>
            <p className="text-sm">Available pieces</p>
          </div>
          <div className={tileClass}>
            <p className="text-2xl font-semibold">{soldCount}</p>
            <p className="text-sm">Sold pieces</p>
          </div>
          <div className={tileClass}>
            <p className="text-2xl font-semibold">{hiddenCount}</p>
            <p className="text-sm">Hidden pieces</p>
          </div>
          <div className={tileClass}>
            <p className="text-2xl font-semibold">${yearTotal}</p>
            <p className="text-sm">Website sales {currentYear}</p>
          </div>
        </div>

        {/* Monthly website sales */}
        <div className="px-4 pb-4">
          <div className="bg-white border-2 border-black rounded-md p-3">
            <p className="text-sm mb-2">Website sales — last 6 months</p>
            <div className="flex items-end gap-2 h-28">
              {monthlySales.map((m) => (
                <div
                  key={m.label}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                >
                  <span className="text-xs">${m.total}</span>
                  <div
                    className="w-full bg-edcBlue-60 rounded-t-md"
                    style={{ height: `${(m.total / maxMonth) * 70}%` }}
                  />
                  <span className="text-xs">{m.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
      </details>
    </>
  );
}
