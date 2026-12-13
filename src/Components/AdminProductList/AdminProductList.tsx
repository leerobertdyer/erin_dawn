import { useMemo, useState } from "react";
import { Timestamp, deleteField } from "firebase/firestore";
import { IProductInfo } from "../../Interfaces/IProduct";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { updateProductFields } from "../../firebase/editDoc";
import { getDateInMillis, getProductStatus } from "../../util/productSorter";
import WarningDialogue from "../WarningDialogue/WarningDialogue";
import AppButton from "../Buttons/AppButton";
import { IoTrashOutline } from "react-icons/io5";
import { IoIosArrowDown } from "react-icons/io";

type StatusFilter = "available" | "all" | "sold" | "hidden";
type SoldChannel = NonNullable<IProductInfo["soldChannel"]>;

const channels: { value: SoldChannel; label: string }[] = [
  { value: "market", label: "Market" },
  { value: "store", label: "Store" },
  { value: "online", label: "Online" },
  { value: "other", label: "Other" },
];

const badgeClass: Record<string, string> = {
  available: "bg-green-600",
  sold: "bg-rose-600",
  hidden: "bg-gray-600",
};

export default function AdminProductList({
  onEdit,
  onPhotos,
}: {
  onEdit: (product: IProductInfo) => void;
  onPhotos: (product: IProductInfo) => void;
}) {
  const { allProducts, setAllProducts, handleDeleteProduct } =
    useProductManagementContext();
  const [productToDelete, setProductToDelete] = useState<IProductInfo | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("available");
  const [soldPickerId, setSoldPickerId] = useState<string | null>(null);
  const [soldPrice, setSoldPrice] = useState("");
  const [soldChannel, setSoldChannel] = useState<SoldChannel>("market");

  const [seriesFilter, setSeriesFilter] = useState("all");
  const isSearching = search.trim() !== "" || seriesFilter !== "all";
  const [browseAll, setBrowseAll] = useState(false);
  // No wall of products on load: show them only once Erin is hunting
  // (search/collection/status chip) or explicitly asks to browse.
  const showProducts = isSearching || filter !== "available" || browseAll;

  const allSeries = useMemo(
    () =>
      Array.from(
        new Set(
          allProducts
            .map((p) => p.series)
            .filter((s) => s && s !== "--NEW SERIES--"),
        ),
      ).sort(),
    [allProducts],
  );

  const counts = useMemo(
    () => ({
      available: allProducts.filter((p) => !p.sold && !p.hidden).length,
      sold: allProducts.filter((p) => p.sold).length,
      hidden: allProducts.filter((p) => p.hidden).length,
      all: allProducts.length,
    }),
    [allProducts],
  );

  const products = useMemo(() => {
    const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return [...allProducts]
      .sort(
        (a, b) => getDateInMillis(b.createdAt) - getDateInMillis(a.createdAt),
      )
      .filter((p) => {
        if (terms.length) {
          const haystack =
            `${p.title} ${p.series ?? ""} ${p.category ?? ""} ${p.size ?? ""} ${p.dimensions ?? ""}`.toLowerCase();
          if (!terms.every((t) => haystack.includes(t))) return false;
        }
        if (seriesFilter !== "all" && p.series !== seriesFilter) return false;
        if (filter === "available") return !p.sold && !p.hidden;
        if (filter === "sold") return p.sold;
        if (filter === "hidden") return p.hidden;
        return true;
      });
  }, [allProducts, search, filter, seriesFilter]);

  const soldProducts = useMemo(
    () =>
      allProducts
        .filter((p) => p.sold)
        .sort(
          (a, b) =>
            getDateInMillis(b.soldAt ?? b.createdAt) -
            getDateInMillis(a.soldAt ?? a.createdAt),
        ),
    [allProducts],
  );
  const soldTotal = soldProducts.reduce(
    (acc, p) => acc + (p.soldPrice ?? p.price),
    0,
  );

  async function applyUpdate(
    product: IProductInfo,
    fields: Partial<IProductInfo>,
  ) {
    const ok = await updateProductFields(product.id, fields);
    if (!ok) return;
    setAllProducts(
      allProducts.map((p) => (p.id === product.id ? { ...p, ...fields } : p)),
    );
  }

  const soldPriceValid =
    soldPrice.trim() !== "" &&
    Number.isFinite(Number(soldPrice)) &&
    Number(soldPrice) >= 0;

  function downloadSalesCsv() {
    const escape = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;
    const rows = [
      [
        "Date (UTC)",
        "Title",
        "Collection",
        "Where sold",
        "List price",
        "Actual sold price",
      ],
      ...soldProducts.map((p) => [
        p.soldAt
          ? new Date(getDateInMillis(p.soldAt)).toISOString().slice(0, 10)
          : "",
        p.title,
        p.series ?? "",
        p.soldChannel ?? "",
        p.price,
        p.soldPrice ?? p.price,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((row) => row.map(escape).join(",")).join("\n")], {
        type: "text/csv",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "erin-dawn-sales-log.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function markSold(product: IProductInfo, channel: SoldChannel) {
    if (!soldPriceValid) return;
    const price = Number(soldPrice);
    await applyUpdate(product, {
      sold: true,
      hidden: false,
      soldAt: Timestamp.now(),
      soldChannel: channel,
      soldPrice: price,
    });
    setSoldPickerId(null);
  }

  async function confirmDelete() {
    if (!productToDelete) return;
    const target = productToDelete;
    setProductToDelete(null);
    setAllProducts(allProducts.filter((p) => p.id !== target.id));
    await handleDeleteProduct(target);
  }

  async function undoSold(product: IProductInfo) {
    await updateProductFields(product.id, {
      sold: false,
      // @ts-expect-error deleteField sentinel removes these in Firestore
      soldAt: deleteField(),
      // @ts-expect-error deleteField sentinel removes these in Firestore
      soldChannel: deleteField(),
      // @ts-expect-error deleteField sentinel removes these in Firestore
      soldPrice: deleteField(),
    });
    setAllProducts(
      allProducts.map((p) =>
        p.id === product.id
          ? {
              ...p,
              sold: false,
              soldAt: undefined,
              soldChannel: undefined,
              soldPrice: undefined,
            }
          : p,
      ),
    );
  }

  const chip = (value: StatusFilter, label: string) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={`min-h-11 px-4 rounded-lg border-2 border-edcPurple-60 whitespace-nowrap ${
        filter === value
          ? "bg-edcPurple-60 text-white"
          : "bg-white text-edcPurple-80"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="w-full max-w-5xl mx-auto px-3">
      {productToDelete && (
        <WarningDialogue
          closeDialogue={() => setProductToDelete(null)}
          onYes={confirmDelete}
          message={`This will remove "${productToDelete.title}" and all associated photos from the store. This cannot be undone.`}
        />
      )}
      <h2 className="text-2xl w-full text-center">Products</h2>
      <div className="bg-edcPurple-40/20 rounded-md p-3 flex flex-col md:flex-row items-center justify-around">
        <p>
          <strong>Mark as sold</strong>: Keep on site with purple banner.
        </p>
        <p>
          <strong>Hide</strong>: Remove from site.
        </p>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search title, collection, or size…"
        className="w-full border-2 border-black rounded-md p-3 mt-3 min-h-11"
      />
      {isSearching && (
        <>
          <div className="flex gap-2 py-3">
            <select
              aria-label="Filter by collection"
              value={seriesFilter}
              onChange={(e) => setSeriesFilter(e.target.value)}
              className="min-h-11 flex-1 min-w-0 border-2 border-black rounded-md px-2 bg-white text-sm"
            >
              <option value="all">All collections</option>
              {allSeries.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pb-3">
            {chip("available", `Available (${counts.available})`)}
            {chip("sold", `Sold (${counts.sold})`)}
            {chip("hidden", `Hidden (${counts.hidden})`)}
            {chip("all", `All (${counts.all})`)}
          </div>
        </>
      )}

      {!showProducts ? (
        <div className="flex justify-center py-2">
          <AppButton onClick={() => setBrowseAll(true)}>
            Show products
            <IoIosArrowDown size={20} />
          </AppButton>
        </div>
      ) : (
        <>
          <div className="flex justify-center my-2">
            <AppButton
              onClick={() => {
                setBrowseAll(false);
                setSearch("");
                setSeriesFilter("all");
                setFilter("available");
              }}
            >
              Hide products
              <IoIosArrowDown size={20} className="rotate-180" />
            </AppButton>
          </div>
          {products.length === 0 ? (
            <p className="text-center py-4">
              No pieces match — try a different search or collection.
            </p>
          ) : (
            <p className="text-sm mb-2 text-center">
              {products.length} shown — newest first
              {isSearching ? ", tap a photo to recognise the piece" : ""}
            </p>
          )}
          <div className={"grid grid-cols-2 sm:grid-cols-3 gap-2"}>
            {products.map((product) => {
              const status = getProductStatus(product);
              return (
                <div
                  key={product.id}
                  className="bg-white border-2 border-black rounded-md p-2"
                >
                  <div className={"flex flex-col gap-2"}>
                    {product.photos[0] && (
                      <img
                        src={product.photos[0].url}
                        alt={product.title}
                        className={
                          "w-full aspect-[3/4] object-cover rounded-md"
                        }
                        loading="lazy"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{product.title}</p>
                      <p className="text-sm">
                        ${product.price}
                        {product.size ? ` · ${product.size.toUpperCase()}` : ""}
                        {product.series ? ` · ${product.series}` : ""}
                      </p>
                      <span
                        className={`inline-block text-white text-xs px-2 py-1 rounded-full mt-1 ${badgeClass[status]}`}
                      >
                        {status}
                        {product.sold && product.soldChannel
                          ? ` · ${product.soldChannel}`
                          : ""}
                      </span>
                    </div>
                  </div>

                  {soldPickerId === product.id ? (
                    <div className="mt-2 border-t pt-2">
                      <p className="text-sm font-semibold">
                        1. Confirm price received
                      </p>
                      <label className="text-sm flex items-center gap-2 mt-1">
                        $
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          value={soldPrice}
                          onChange={(e) => setSoldPrice(e.target.value)}
                          className="border-2 border-black rounded-md p-2 w-28 min-h-11"
                        />
                      </label>
                      <p className="text-xs mt-1">
                        List price is ${product.price} — change it if you made a
                        deal or a store paid more. This is what goes in the
                        sales log for taxes.
                      </p>
                      <p className="text-sm font-semibold mt-3">
                        2. Where did it sell?
                      </p>
                      <select
                        aria-label="Where did it sell"
                        value={soldChannel}
                        onChange={(e) =>
                          setSoldChannel(e.target.value as SoldChannel)
                        }
                        className="w-full min-h-11 border-2 border-black rounded-md px-2 bg-white mt-1"
                      >
                        {channels.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <div className="flex flex-col gap-2 mt-3">
                        <AppButton
                          fullWidth
                          disabled={!soldPriceValid}
                          onClick={() => markSold(product, soldChannel)}
                        >
                          Mark as sold
                        </AppButton>
                        <AppButton
                          color="gray"
                          fullWidth
                          onClick={() => setSoldPickerId(null)}
                        >
                          Cancel
                        </AppButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap justify-center gap-2 mt-2">
                      {!product.sold ? (
                        <AppButton
                          fullWidth
                          onClick={() => {
                            setSoldPickerId(product.id);
                            setSoldPrice(String(product.price));
                            setSoldChannel("market");
                          }}
                        >
                          Mark as sold
                        </AppButton>
                      ) : (
                        <AppButton
                          color="gray"
                          fullWidth
                          onClick={() => undoSold(product)}
                        >
                          Undo sold
                        </AppButton>
                      )}
                      <AppButton
                        color="yellow"
                        onClick={() =>
                          applyUpdate(product, { hidden: !product.hidden })
                        }
                      >
                        {product.hidden ? "Show" : "Hide"}
                      </AppButton>
                      <AppButton onClick={() => onEdit(product)}>
                        Edit
                      </AppButton>
                      <AppButton onClick={() => onPhotos(product)}>
                        Photos
                      </AppButton>
                      <AppButton
                        color="rose"
                        className="px-3 min-w-11"
                        onClick={() => setProductToDelete(product)}
                        aria-label={`Delete ${product.title}`}
                        title="Delete"
                      >
                        <IoTrashOutline size={22} />
                      </AppButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Sales log */}
      <details className="group mt-8 mb-8">
        <summary className="relative cursor-pointer list-none bg-edcPurple-60 text-white text-center rounded-md px-4 py-3 hover:bg-edcPurple-70">
          <span className="text-xl block">Sales log</span>
          <span className="text-sm block">
            Every piece marked sold, with when, where, and for how much.
          </span>
          <IoIosArrowDown
            size={24}
            className="absolute right-4 top-1/2 -translate-y-1/2 transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="border-2 border-t-0 border-black rounded-b-md p-3">
          <p className="text-sm mt-2">
            {soldProducts.length} sold · ${soldTotal.toFixed(2)} recorded
            {channels.map((c) => {
              const rows = soldProducts.filter(
                (p) => p.soldChannel === c.value,
              );
              if (!rows.length) return null;
              const total = rows.reduce(
                (a, p) => a + (p.soldPrice ?? p.price),
                0,
              );
              return (
                <span key={c.value}>
                  {" "}
                  · {c.label}: ${total.toFixed(2)} ({rows.length})
                </span>
              );
            })}
          </p>
          <div className="flex justify-center mt-3">
            <AppButton
              color="white"
              disabled={soldProducts.length === 0}
              onClick={downloadSalesCsv}
            >
              Download sales CSV for taxes
            </AppButton>
          </div>
          <div className="flex flex-col gap-1 mt-2 mb-8">
            {soldProducts.slice(0, 20).map((p) => (
              <div
                key={p.id}
                className="bg-white border border-black rounded-md px-3 py-2 flex justify-between gap-2 text-sm"
              >
                <span className="truncate">{p.title}</span>
                <span className="whitespace-nowrap">
                  {p.soldAt
                    ? new Date(getDateInMillis(p.soldAt)).toLocaleDateString(
                        "en-US",
                        { timeZone: "UTC" },
                      )
                    : "date unknown"}{" "}
                  · {p.soldChannel ?? "—"} · ${p.soldPrice ?? p.price}
                </span>
              </div>
            ))}
            {soldProducts.length === 0 && (
              <p className="text-sm">Nothing marked sold yet.</p>
            )}
          </div>
        </div>
      </details>
    </section>
  );
}
