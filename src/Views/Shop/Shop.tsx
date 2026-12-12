import Frame from "../../Components/Frame/Frame";
import { useEffect, useMemo, useState } from "react";
import { IProductInfo } from "../../Interfaces/IProduct";
import ProductDetails from "../../Components/ProductDetails/ProductDetails";
import AdminButtons from "../../Components/Buttons/AdminButtons";
import PhotoManager from "../../Components/PhotoManager/PhotoManager";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { useLocation, useNavigate } from "react-router-dom";
import { useUserContext } from "../../Context/UserContext";
import { editProductDoc } from "../../firebase/editDoc";
import { getDateInMillis, isProductVisibleInShop } from "../../util/productSorter";
import { IGeneralPhoto } from "../../Interfaces/IPhotos";
import NewProductForm from "../../Components/Forms/NewProductForm";
import AddProductCard from "../../Components/AddProductCard/AddProductCard";
import EditProductForm from "../../Components/Forms/EditProductForm";
import SpinningCard from "../../Components/SpinningCard/SpinningCard";
import { isPlaceholderSeries } from "../../util/constants";
import { setPageSeo } from "../../util/seo";

type SortBy = "newest" | "oldest" | "low" | "high";

function categoryLabel(name: string) {
  if (name.toLowerCase().includes("vintage")) return "Upcycled";
  if (name.toLowerCase().includes("handmade")) return "Handmade";
  return name;
}

export default function Shop({
  mainAppScrollRef,
}: {
  mainAppScrollRef: React.RefObject<HTMLDivElement>;
}) {
  const { user } = useUserContext();
  const isAdmin = !!user;
  const location = useLocation();
  const navigate = useNavigate();
  const { allProducts, setAllProducts } = useProductManagementContext();
  const [showDetails, setShowDetails] = useState(false);
  const [showPhotoManager, setShowPhotoManager] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productToEdit, setProductToEdit] = useState<IProductInfo | null>(null);
  const [showEditProductForm, setShowEditProductForm] = useState(false);
  const [productAddedName, setProductAddedName] = useState("");
  const [showCartPopup, setShowCartPopup] = useState(false);

  const [category, setCategory] = useState("all");
  const [seriesFilter, setSeriesFilter] = useState("all");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortBy>("newest");

  // Filter options only cover pieces a shopper can actually see, so a
  // collection/size made up entirely of hidden or sold pieces never appears.
  const shoppableProducts = useMemo(
    () => allProducts.filter((p) => isProductVisibleInShop(p, isAdmin)),
    [allProducts, isAdmin],
  );
  const categories = useMemo(
    () =>
      Array.from(
        new Set(shoppableProducts.map((p) => p.category).filter(Boolean)),
      ) as string[],
    [shoppableProducts],
  );
  const seriesNames = useMemo(
    () =>
      Array.from(
        new Set(
          shoppableProducts
            .map((p) => p.series)
            .filter((s) => s && !isPlaceholderSeries(s)),
        ),
      ).sort() as string[],
    [shoppableProducts],
  );
  const sizes = useMemo(
    () =>
      Array.from(
        new Set(shoppableProducts.map((p) => p.size).filter(Boolean)),
      ).sort() as string[],
    [shoppableProducts],
  );

  // Pick up ?id=, ?series=, ?category= from Home links and shared URLs.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const productId = params.get("id");
    const series = params.get("series");
    const categoryParam = params.get("category");

    if (series) setSeriesFilter(series);
    if (categoryParam) setCategory(categoryParam);

    if (productId) {
      const product = allProducts.find((p) => p.id === productId);
      if (product && isProductVisibleInShop(product, isAdmin)) {
        setProductToEdit(product);
        setShowDetails(true);
        return;
      }
    }
    if (!productId) setShowDetails(false);
  }, [location.search, allProducts, isAdmin]);

  useEffect(() => {
    setPageSeo(location.pathname, productToEdit?.title);
  }, [location.pathname, productToEdit]);

  const visibleProducts = useMemo(() => {
    const filtered = allProducts.filter(
      (p) =>
        isProductVisibleInShop(p, isAdmin) &&
        (category === "all" || p.category === category) &&
        (seriesFilter === "all" || p.series === seriesFilter) &&
        (sizeFilter === "all" || p.size === sizeFilter),
    );
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return getDateInMillis(a.createdAt) - getDateInMillis(b.createdAt);
        case "low":
          return a.price - b.price;
        case "high":
          return b.price - a.price;
        default:
          return getDateInMillis(b.createdAt) - getDateInMillis(a.createdAt);
      }
    });
  }, [allProducts, isAdmin, category, seriesFilter, sizeFilter, sortBy]);

  const isFiltered =
    category !== "all" || seriesFilter !== "all" || sizeFilter !== "all";

  function clearFilters() {
    setCategory("all");
    setSeriesFilter("all");
    setSizeFilter("all");
    navigate("/shop", { replace: true });
  }

  function handleBack() {
    setProductToEdit(null);
    setShowDetails(false);
    setShowPhotoManager(false);
    navigate("/shop", { replace: true });
  }

  function handleShowProductDetails(product: IProductInfo) {
    setProductToEdit(product);
    setShowDetails(true);
    mainAppScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCloseProductDetails() {
    setProductToEdit(null);
    setShowDetails(false);
    navigate("/shop", { replace: true });
  }

  function handleAddPhotoToSeries(product: IProductInfo) {
    setProductToEdit(product);
    setShowPhotoManager(true);
  }

  function handleEdit(product: IProductInfo) {
    setProductToEdit(product);
    setShowEditProductForm(true);
  }

  async function hideProduct(p: IProductInfo) {
    const updated = { ...p, hidden: !p.hidden };
    await editProductDoc(updated);
    setAllProducts(
      allProducts.map((product) =>
        product.id === p.id ? updated : product,
      ),
    );
  }

  async function handleSave(filesToUpload: IGeneralPhoto[]) {
    setShowPhotoManager(false);
    if (productToEdit)
      await editProductDoc({ ...productToEdit, photos: filesToUpload });
  }

  function handleShowCartPopup(product: IProductInfo) {
    setShowCartPopup(true);
    setProductAddedName(product.title);
  }

  if (showDetails && productToEdit) {
    return (
      <ProductDetails
        handleAddToCart={handleShowCartPopup}
        product={productToEdit}
        handleCloseProductDetails={handleCloseProductDetails}
      />
    );
  }

  if (showPhotoManager && productToEdit) {
    return (
      <PhotoManager
        product={productToEdit}
        handleBack={handleBack}
        onSave={handleSave}
      />
    );
  }

  const selectClass =
    "min-h-11 flex-1 min-w-0 border-2 border-black rounded-md px-2 bg-white text-sm";

  return (
    <div
      className="w-full h-fit min-h-screen bg-contain bg-repeat"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.6), rgba(255,255,255,0.6)), url('/images/background.jpg')",
      }}
    >
      {showCartPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[1001] p-8">
          <div className="flex flex-col justify-center items-center gap-2 bg-white bg-opacity-90 p-4 rounded-xl w-full max-w-sm">
            You've added{" "}
            <span className="font-retro text-xl bg-white px-2 rounded-md text-center">
              {productAddedName}
            </span>{" "}
            to your cart!
            <button
              className="bg-edcYellow-60 text-white p-2 rounded-md w-48 min-h-11"
              onClick={() => navigate("/cart", { replace: true })}
            >
              Go to Cart!
            </button>
            <button
              className="bg-edcPurple-60 text-white p-2 rounded-md w-48 min-h-11"
              onClick={() => setShowCartPopup(false)}
            >
              Keep Shoppin
            </button>
          </div>
        </div>
      )}

      <div className="w-full min-h-screen flex flex-col items-center">
        <div className="w-full text-center py-4 bg-edcPurple-80 bg-opacity-35">
          <h1 className="text-white text-2xl md:text-3xl font-bold drop-shadow-lg">
            Shop
          </h1>
          <p className="text-white/90 text-sm md:text-base drop-shadow">
            Handmade & vintage clothing — one-of-a-kind dresses, custom made
            clothing Charlotte NC
          </p>
        </div>

        {/* Filters */}
        <div className="w-full sticky top-0 z-40 bg-white/55 border-y-2 border-black px-3 py-2 flex flex-col gap-2">
          <div className="flex gap-2 overflow-x-auto items-center">
            {["all", ...categories].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`min-h-11 px-4 rounded-lg border-2 border-edcPurple-60 whitespace-nowrap ${
                  category === c
                    ? "bg-edcPurple-60 text-white"
                    : "bg-white text-edcPurple-80"
                }`}
              >
                {c === "all" ? "All" : categoryLabel(c)}
              </button>
            ))}
          </div>
          <div className="flex gap-2 w-full max-w-3xl mx-auto">
            <select
              aria-label="Filter by collection"
              className={selectClass}
              value={seriesFilter}
              onChange={(e) => setSeriesFilter(e.target.value)}
            >
              <option value="all">All collections</option>
              {seriesNames.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by size"
              className={selectClass}
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
            >
              <option value="all">All sizes</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s.toUpperCase()}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort products"
              className={selectClass}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="high">Price: high-low</option>
              <option value="low">Price: low-high</option>
            </select>
          </div>
          <div className="flex justify-between items-center text-sm px-1">
            <span>
              {visibleProducts.length}{" "}
              {visibleProducts.length === 1 ? "piece" : "pieces"}
            </span>
            {isFiltered && (
              <button
                onClick={clearFilters}
                className="bg-edcYellow-40 px-3 rounded-md text-black min-h-11"
              >
                Show ALL products
              </button>
            )}
          </div>
        </div>

        {showProductForm && (
          <NewProductForm onClose={() => setShowProductForm(false)} />
        )}
        {showEditProductForm && productToEdit && (
          <EditProductForm
            onClose={() => setShowEditProductForm(false)}
            product={productToEdit}
          />
        )}

        {visibleProducts.length === 0 ? (
          <p className="bg-white rounded-md border-2 border-black p-4 m-6 text-center">
            Nothing matches that filter yet.{" "}
            <button onClick={clearFilters} className="underline min-h-11 px-2">
              Show ALL products
            </button>
          </p>
        ) : (
          <div className="w-full max-w-7xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 p-3 pb-16">
            {user && (
              <AddProductCard addProduct={() => setShowProductForm(true)} />
            )}
            {visibleProducts.map((product) => (
              <Frame key={product.id} additionalClass="relative">
                <p
                  className="text-base text-edcPurple-80 w-full text-center truncate"
                  title={product.title}
                >
                  {product.title}
                </p>
                <div
                  className="relative w-full aspect-[3/4] rounded-md overflow-hidden border-2 border-black cursor-pointer"
                  onClick={() => handleShowProductDetails(product)}
                >
                  {product.photos[0] && (
                    <SpinningCard photo={product.photos[0]} />
                  )}
                  {product.hidden && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 z-10 flex justify-center items-center text-white text-xl pointer-events-none">
                      Hidden
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center w-full px-1">
                  <span>${product.price}</span>
                  {product.size && (
                    <span className="bg-gray-300 px-2 rounded-md text-sm">
                      {product.size.toUpperCase()}
                    </span>
                  )}
                </div>
                {user && (
                  <AdminButtons
                    hidden={product.hidden}
                    hideProduct={() => hideProduct(product)}
                    handleEdit={() => handleEdit(product)}
                    addPhotoToSeries={() => handleAddPhotoToSeries(product)}
                  />
                )}
              </Frame>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
