import { useLocation, useNavigate } from "react-router-dom";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { IProductInfo } from "../../Interfaces/IProduct";
import {
  KEEPING_IT_CLEAN,
  KEEPING_IT_CLEAN_DETAILS,
} from "../../util/constants";
import Carousel from "../Carousel/Carousel";
import { useEffect } from "react";
import { viewItem_GA, addToCart_GA } from "../../util/analytics";
import AppButton from "../Buttons/AppButton";

interface IProductDetails {
  product: IProductInfo;
  handleCloseProductDetails: () => void;
  handleAddToCart: (product: IProductInfo) => void;
}

export default function ProductDetails({
  product,
  handleCloseProductDetails,
  handleAddToCart,
}: IProductDetails) {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartProducts, setCartProducts } = useProductManagementContext();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    params.set("id", product.id);
    const newUrl = `${location.pathname}?${params.toString()}`;
    navigate(newUrl);
  }, [location.pathname, location.search, product.id, navigate]);

  useEffect(() => {
    viewItem_GA({ id: product.id, title: product.title, price: product.price });
  }, [product.id, product.title, product.price]);

  function handleAddToCartAndNavigate(product: IProductInfo) {
    setCartProducts([...cartProducts, product]);
    addToCart_GA({ id: product.id, title: product.title, price: product.price });
    handleAddToCart(product);
    navigate('/', { replace: true });
  }

  return (
    <div className="w-full m-auto pb-8">
      <div className="w-full p-2 gap-4 sticky top-0 bg-white z-40 flex justify-center items-center border-b-2 border-black">
        <AppButton className="w-32" onClick={handleCloseProductDetails}>
          Go Back
        </AppButton>
        {product.sold ? (
          <span className="p-2 bg-rose-600 rounded-md w-32 min-h-11 text-white flex justify-center items-center">
            Sold
          </span>
        ) : (
          <AppButton color="yellow" className="w-32" onClick={() => handleAddToCartAndNavigate(product)}>
            Add to Cart
          </AppButton>
        )}
      </div>

      <div className="flex flex-col justify-start items-center lg:flex-row lg:justify-evenly lg:items-start gap-4 px-4 mt-4">
        <div className="w-full sm:w-[80%] lg:w-1/2 max-w-[650px] relative overflow-hidden rounded-md">
          <Carousel product={product} priority />
          {product.sold && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 w-[150%] bg-edcPurple-10/95 text-black text-center py-2 text-2xl font-semibold tracking-[.3em] z-30 pointer-events-none shadow-lg">
              SOLD
            </div>
          )}
        </div>
        <div className="w-full lg:w-1/2 flex flex-col justify-between h-full border-2 border-black items-center rounded-md overflow-hidden bg-white">
          <h1 className="text-3xl p-2 w-full text-black text-center border-b-2 border-black font-semibold">
            "{product.title}"
          </h1>
          <p className="text-xl p-4 w-full text-center">
            ${product.price}
            <span className="text-xs">.00</span>
          </p>
          {product.category && (
            <span className="bg-edcPurple-60 text-white px-3 py-1 rounded-full text-sm mb-2">
              {product.category.toLowerCase().includes("vintage")
                ? "Upcycled"
                : product.category.toLowerCase().includes("handmade")
                  ? "Handmade"
                  : product.category}
            </span>
          )}
          <p className="text-lg p-6 w-full whitespace-pre-line max-h-[550px] overflow-y-auto text-center">
            {product.description}
          </p>
          {product.size && (
            <div className="text-lg px-2 my-2 w-full text-center">
              Size:
              <div className="bg-gray-300 px-2 rounded-md my-2 w-fit m-auto">
                {product.size.toUpperCase()}
              </div>
            </div>
          )}
          <div className="text-lg px-2 my-2 w-full text-center">
            Dimensions:
            <div className="bg-gray-300 px-2 rounded-md my-2 w-fit m-auto">
              {product.dimensions}
            </div>
          </div>
          <div className="mb-4 p-2 w-fit m-auto">
            <p className="text-lg p-2 w-full text-center">{KEEPING_IT_CLEAN}</p>
            <p className="text-lg w-full text-center bg-gray-300 p-2 rounded-md mb-2">
              {KEEPING_IT_CLEAN_DETAILS}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
